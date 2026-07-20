/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import CharacterCreator from "./components/CharacterCreator";
import StatusPanel from "./components/StatusPanel";
import AdventureConsole from "./components/AdventureConsole";
import { PlayerState, GameHistoryItem, Stats } from "./types";
import { AudioEngine } from "./audio";
import { Skull, RotateCcw, AlertTriangle, ShieldAlert } from "lucide-react";

const INITIAL_PLAYER_STATE: PlayerState = {
  name: "",
  archetype: "",
  hp: 100,
  energy: 100,
  inventory: [],
  stats: { str: 10, agi: 10, wit: 10, cha: 10 },
  location: "Misty Borderlands",
  activeQuest: "Discover the meaning of the symbol"
};

const STARTING_NARRATION = "You open your eyes to the sound of crashing waves against basalt rocks. A heavy silver fog clings to the waters of Dela, smelling of ozone and wet pine. Etched onto your left forearm is a glowing faint blue symbol—the sign of the Warden. Nearby, an old wooden rowboat lies splintered, and a narrow stone path leads upwards into the rocky highlands.";

const STARTING_ACTIONS = [
  "Examine the glowing blue symbol on your arm closely.",
  "Search the splintered ruins of the rowboat for salvage.",
  "Ascend the steep stone path toward the pine-capped highlands.",
  "Rest on the rocks to recover your breath and gather your senses."
];

export default function App() {
  const [isSetupComplete, setIsSetupComplete] = useState(false);
  const [playerState, setPlayerState] = useState<PlayerState>(INITIAL_PLAYER_STATE);
  const [narration, setNarration] = useState(STARTING_NARRATION);
  const [suggestedActions, setSuggestedActions] = useState<string[]>(STARTING_ACTIONS);
  const [isLoading, setIsLoading] = useState(false);
  const [isOfflineMode, setIsOfflineMode] = useState(true);
  const [history, setHistory] = useState<GameHistoryItem[]>([]);
  const [activeNotifications, setActiveNotifications] = useState<string[]>([]);

  // Function to add dynamic floating game alerts
  const addNotification = (text: string) => {
    setActiveNotifications((prev) => [...prev, text]);
    setTimeout(() => {
      setActiveNotifications((prev) => prev.slice(1));
    }, 4000);
  };

  // Complete Character Creator setup
  const handleSetupComplete = (name: string, archetype: string, startingItem: string, initialStats: Stats) => {
    const freshState: PlayerState = {
      name,
      archetype,
      hp: 100,
      energy: 100,
      inventory: [startingItem],
      stats: initialStats,
      location: "Misty Borderlands",
      activeQuest: "Discover the meaning of the symbol"
    };

    setPlayerState(freshState);
    setNarration(STARTING_NARRATION);
    setSuggestedActions(STARTING_ACTIONS);
    
    // Seed initial history
    setHistory([
      {
        role: "model",
        text: STARTING_NARRATION,
        location: "Misty Borderlands"
      }
    ]);

    setIsSetupComplete(true);
    addNotification(`Welcome, ${name}!`);
    addNotification(`Added starting item: ${startingItem}`);
  };

  // Process game turn (Submit player action to Gemini backend)
  const handleSelectAction = async (actionText: string) => {
    if (isLoading || playerState.hp <= 0) return;

    setIsLoading(true);

    // 1. Add player action to local history ledger
    const newHistory: GameHistoryItem[] = [
      ...history,
      {
        role: "user",
        text: actionText,
        location: playerState.location
      }
    ];
    setHistory(newHistory);

    try {
      const response = await fetch("/api/game/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playerState,
          action: actionText,
          history: newHistory
        })
      });

      if (!response.ok) {
        throw new Error("Game server encountered an error parsing your action.");
      }

      const data = await response.json();

      // 2. Resolve narrative output
      setNarration(data.narration);
      setSuggestedActions(data.suggestedActions || []);
      setIsOfflineMode(!!data.isOfflineMode);

      // 3. Resolve status adjustments
      setPlayerState((prev) => {
        // Calculate new HP / Energy
        const finalHp = Math.max(0, Math.min(100, prev.hp + (data.hpChange || 0)));
        const finalEnergy = Math.max(0, Math.min(100, prev.energy + (data.energyChange || 0)));

        // Settle stats
        const finalStats = { ...prev.stats };
        if (data.statChanges) {
          Object.keys(data.statChanges).forEach((key) => {
            const k = key as keyof Stats;
            if (data.statChanges[k]) {
              finalStats[k] += data.statChanges[k];
              addNotification(`+1 ${k.toUpperCase()} attribute boost!`);
            }
          });
        }

        // Settle inventory
        let finalInventory = [...prev.inventory];
        if (data.itemsAdded && Array.isArray(data.itemsAdded)) {
          data.itemsAdded.forEach((item: string) => {
            if (item && !finalInventory.includes(item)) {
              finalInventory.push(item);
              addNotification(`Acquired: ${item}`);
            }
          });
          // Play pick item sound
          if (data.itemsAdded.length > 0) {
            AudioEngine.playItemFoundSFX();
          }
        }

        if (data.itemsRemoved && Array.isArray(data.itemsRemoved)) {
          finalInventory = finalInventory.filter(item => !data.itemsRemoved.includes(item));
          data.itemsRemoved.forEach((item: string) => {
            addNotification(`Lost / Used: ${item}`);
          });
        }

        // Trigger damage sounds/flashes
        if (data.hpChange && data.hpChange < 0) {
          addNotification(`Took ${Math.abs(data.hpChange)} Damage!`);
          AudioEngine.playDamageSFX();
        } else if (data.hpChange && data.hpChange > 0) {
          addNotification(`Healed +${data.hpChange} HP!`);
        }

        if (data.energyChange && data.energyChange < 0) {
          addNotification(`Stamina -${Math.abs(data.energyChange)}`);
        } else if (data.energyChange && data.energyChange > 0) {
          addNotification(`Restored +${data.energyChange} Stamina!`);
        }

        return {
          ...prev,
          hp: finalHp,
          energy: finalEnergy,
          stats: finalStats,
          inventory: finalInventory,
          location: data.location || prev.location,
          activeQuest: data.activeQuest || prev.activeQuest
        };
      });

      // 4. Update ledger history
      setHistory((prev) => [
        ...prev,
        {
          role: "model",
          text: data.narration,
          location: data.location || playerState.location
        }
      ]);

    } catch (error: any) {
      console.error(error);
      addNotification("Connection issue. Retrying move...");
      // Revert history last node to allow retry
      setHistory(history);
    } finally {
      setIsLoading(false);
    }
  };

  // Process Item Consumption directly in HUD
  const handleUseItem = (itemName: string) => {
    const lowerName = itemName.toLowerCase();
    let hpAdd = 0;
    let energyAdd = 0;
    let effectMessage = "";

    if (lowerName.includes("berry") || lowerName.includes("berries")) {
      energyAdd = 15;
      effectMessage = "Consumed dried highland berries. Stamina restored!";
    } else if (lowerName.includes("pouch") || lowerName.includes("herb")) {
      hpAdd = 20;
      effectMessage = "Applied bound highland healing herbs. Wounds treated!";
    } else if (lowerName.includes("elixir")) {
      hpAdd = 30;
      energyAdd = 30;
      effectMessage = "Drank glowing Luminous Elixir. Fully revitalized!";
    }

    if (hpAdd > 0 || energyAdd > 0) {
      setPlayerState((prev) => ({
        ...prev,
        hp: Math.min(100, prev.hp + hpAdd),
        energy: Math.min(100, prev.energy + energyAdd),
        inventory: prev.inventory.filter((item) => item !== itemName)
      }));

      addNotification(effectMessage);
      AudioEngine.playItemFoundSFX(); // chime
    }
  };

  // Restart the complete game adventure
  const handleResetGame = () => {
    setIsSetupComplete(false);
    setPlayerState(INITIAL_PLAYER_STATE);
    setNarration(STARTING_NARRATION);
    setSuggestedActions(STARTING_ACTIONS);
    setHistory([]);
    setActiveNotifications([]);
  };

  return (
    <div id="game-container" className="min-h-screen flex flex-col relative overflow-hidden bg-[#0a0d0c] selection:bg-[#d4af37]/20">
      
      {/* Dynamic background aesthetics (ambient wind particles/fogs) */}
      <div className="absolute inset-0 bg-cover bg-center mix-blend-overlay opacity-[0.03] pointer-events-none z-0" style={{ backgroundImage: "url('https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?q=80&w=1600')" }} />
      <div className="absolute top-0 inset-x-0 h-[600px] bg-gradient-to-b from-[#1c2e2c]/20 via-transparent to-transparent pointer-events-none z-0" />
      <div className="absolute inset-0 z-0 bg-repeat bg-center opacity-[0.005] pointer-events-none" style={{ backgroundImage: "url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2240%22 height=%2240%22 viewBox=%220 0 40 40%22%3E%3Cpath d=%22M0 0h20v20H0zm20 20h20v20H20z%22 fill=%22%23fff%22 fill-opacity=%22.1%22/%3E%3C/svg%3E')" }} />

      {!isSetupComplete ? (
        <CharacterCreator onComplete={handleSetupComplete} />
      ) : playerState.hp <= 0 ? (
        
        /* Solemn Game Over Tombstone screen */
        <div id="game-over-screen" className="min-h-screen flex flex-col items-center justify-center p-6 bg-[#040504] text-slate-100 relative z-40 selection:bg-red-950/40">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-stone-900/40 via-black to-black z-0" />
          
          <div className="max-w-md w-full bg-[#0d1110]/95 border border-[#d4af37]/30 rounded-2xl p-8 text-center space-y-6 shadow-[0_0_50px_rgba(212,175,55,0.05)] relative z-10">
            <div className="mx-auto w-16 h-16 rounded-full bg-[#d4af37]/5 border border-[#d4af37]/30 flex items-center justify-center text-[#d4af37] animate-pulse">
              <Skull size={32} />
            </div>

            <div className="space-y-1">
              <span className="text-xs font-mono text-[#d4af37] uppercase tracking-[0.3em] font-semibold">The Chronicle Ends</span>
              <h2 className="text-3xl font-serif font-bold text-white/90 tracking-wide uppercase mt-1">Fate of the Warden</h2>
            </div>

            {/* Custom Tombstone panel */}
            <div className="p-5 bg-black/40 border border-white/5 rounded-xl space-y-3 font-mono text-xs text-white/60 relative">
              <div className="absolute top-2 left-1/2 -translate-x-1/2 text-[#d4af37]/50 text-[10px] tracking-widest font-serif font-bold italic">R. I. P.</div>
              <p className="font-bold text-[#d4af37] text-base font-serif pt-2">Here Lies {playerState.name}</p>
              <p className="font-serif italic text-white/80">Class: {playerState.archetype}</p>
              <p className="font-serif">Fell at: {playerState.location}</p>
              <div className="h-[1px] bg-white/5 my-2" />
              <p className="font-serif leading-relaxed italic">Quest: {playerState.activeQuest}</p>
              {playerState.inventory.length > 0 && (
                <p className="font-serif truncate">Carrying: {playerState.inventory.join(", ")}</p>
              )}
            </div>

            <button
              onClick={handleResetGame}
              className="w-full py-3.5 bg-gradient-to-r from-[#d4af37] to-[#aa831c] text-black font-serif font-bold rounded-xl flex items-center justify-center gap-2 transition-all hover:brightness-110 cursor-pointer shadow-lg shadow-black/50"
            >
              <RotateCcw size={16} />
              <span>Resurrect New Adventurer</span>
            </button>
          </div>
        </div>
      ) : (
        
        /* Main RPG Gameplay Dashboard HUD */
        <div className="flex-1 w-full max-w-7xl mx-auto p-4 md:p-6 lg:p-8 flex flex-col lg:flex-row gap-6 relative z-10 min-h-0">
          
          {/* Attributes & Inventory Sidebar Panel */}
          <StatusPanel 
            playerState={playerState} 
            onUseItem={handleUseItem} 
          />

          {/* Active Adventure Interaction Console */}
          <AdventureConsole
            playerState={playerState}
            narration={narration}
            suggestedActions={suggestedActions}
            isLoading={isLoading}
            isOfflineMode={isOfflineMode}
            history={history}
            onSelectAction={handleSelectAction}
            onResetGame={handleResetGame}
            activeNotifications={activeNotifications}
            onClearNotifications={() => setActiveNotifications([])}
          />

        </div>
      )}
    </div>
  );
}
