import React, { useState } from "react";
import { Heart, Zap, Shield, Swords, Sparkles, BrainCircuit, MessageSquare, Briefcase, Award } from "lucide-react";
import { PlayerState } from "../types";
import AudioVisualizer from "./AudioVisualizer";

interface StatusPanelProps {
  playerState: PlayerState;
  onUseItem: (itemName: string) => void;
}

export default function StatusPanel({ playerState, onUseItem }: StatusPanelProps) {
  const [selectedItem, setSelectedItem] = useState<string | null>(null);

  // Check if an item is consumable
  const isConsumable = (item: string) => {
    const lower = item.toLowerCase();
    return lower.includes("berry") || lower.includes("berries") || lower.includes("elixir") || lower.includes("herb") || lower.includes("pouch") || lower.includes("potion");
  };

  const getItemDescription = (item: string) => {
    const lower = item.toLowerCase();
    if (lower.includes("compass")) return "A green-tinted brass navigator. Its needle points toward ancient hidden energy fields.";
    if (lower.includes("dagger")) return "A rugged iron blade stained with river silt. Helpful for cutting thick brush or self-defense.";
    if (lower.includes("berry") || lower.includes("berries")) return "Sweet, dried mountain berries. Consuming them restores +15 Energy.";
    if (lower.includes("pouch") || lower.includes("herb")) return "A bundle of fragrant dry moss and blue petals. Restores +20 HP when applied.";
    if (lower.includes("elixir")) return "A glowing, sparkling fluid in a heavy silver flask. Restores +30 HP and +30 Energy.";
    if (lower.includes("stone") || lower.includes("rune")) return "A heavy basalt chunk etched with a silver rune. Warm to the touch, humming with power.";
    if (lower.includes("emblem")) return "The heavy silver seal of the Ancient Wardens of Dela. Proves your lineage.";
    return "A rare artifact discovered during your exploration of the Dela highlands.";
  };

  const handleUseItem = (item: string) => {
    onUseItem(item);
    setSelectedItem(null);
  };

  return (
    <aside id="status-panel" className="w-full lg:w-80 shrink-0 bg-[#0d1110] border border-white/5 rounded-2xl p-5 flex flex-col gap-6 backdrop-blur-md shadow-xl select-none relative z-10">
      
      {/* 1. Player Identity Block */}
      <div className="flex items-start justify-between border-b border-white/5 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-[10px] font-mono font-semibold text-[#d4af37] uppercase tracking-[0.2em]">
            <Award size={10} />
            <span>{playerState.archetype}</span>
          </div>
          <h2 className="text-xl font-serif font-bold text-white/90 tracking-wide truncate max-w-[180px]">{playerState.name}</h2>
        </div>
        <div className="bg-gradient-to-br from-[#1a2523] to-black text-[#d4af37] rounded-lg px-3 py-1.5 font-mono text-xs border border-[#d4af37]/30 flex items-center justify-center">
          LVL 1
        </div>
      </div>

      {/* 2. Quest Tracker */}
      <div className="bg-[#d4af37]/5 border border-[#d4af37]/20 rounded-xl p-3.5 space-y-1">
        <span className="text-[9px] font-mono font-bold text-[#d4af37] uppercase tracking-widest">Active Quest</span>
        <p className="text-sm font-serif italic text-white/90 leading-tight">{playerState.activeQuest || "Explore Dela"}</p>
      </div>

      {/* 3. HP and Stamina Meters */}
      <div className="space-y-4">
        {/* HP */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-semibold">
            <div className="flex items-center gap-1 text-rose-400">
              <Heart size={14} className={playerState.hp < 30 ? "animate-pulse" : ""} />
              <span>Integrity (HP)</span>
            </div>
            <span className="font-mono text-[#d4af37]">{playerState.hp}/100</span>
          </div>
          <div className="h-2 bg-white/5 rounded-full overflow-hidden border border-white/5 relative">
            <div 
              style={{ width: `${Math.max(0, Math.min(100, playerState.hp))}%` }}
              className="h-full bg-gradient-to-r from-red-900 to-[#d4af37] transition-all duration-500 rounded-full"
            />
            {playerState.hp < 30 && (
              <div className="absolute inset-0 bg-red-500/10 animate-pulse pointer-events-none" />
            )}
          </div>
        </div>

        {/* Energy */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-semibold">
            <div className="flex items-center gap-1 text-sky-400">
              <Zap size={14} />
              <span>Essence (Stamina)</span>
            </div>
            <span className="font-mono text-[#d4af37]">{playerState.energy}/100</span>
          </div>
          <div className="h-2 bg-white/5 rounded-full overflow-hidden border border-white/5">
            <div 
              style={{ width: `${Math.max(0, Math.min(100, playerState.energy))}%` }}
              className="h-full bg-gradient-to-r from-cyan-900 to-[#d4af37]/40 transition-all duration-500 rounded-full"
            />
          </div>
        </div>
      </div>

      {/* 4. Core Attributes Bento Grid */}
      <div className="space-y-2.5">
        <h3 className="text-[10px] font-mono font-bold text-white/40 uppercase tracking-widest">Attributes</h3>
        <div className="grid grid-cols-2 gap-2">
          {/* STR */}
          <div className="bg-white/5 border border-white/5 rounded-xl p-3 flex flex-col gap-1">
            <div className="flex items-center justify-between text-white/30">
              <span className="text-[10px] font-mono font-semibold uppercase">Strength</span>
              <Swords size={12} className="text-[#d4af37]/70" />
            </div>
            <span className="text-lg font-serif font-bold text-white/90">{playerState.stats.str}</span>
          </div>

          {/* AGI */}
          <div className="bg-white/5 border border-white/5 rounded-xl p-3 flex flex-col gap-1">
            <div className="flex items-center justify-between text-white/30">
              <span className="text-[10px] font-mono font-semibold uppercase">Agility</span>
              <Shield size={12} className="text-[#d4af37]/70" />
            </div>
            <span className="text-lg font-serif font-bold text-white/90">{playerState.stats.agi}</span>
          </div>

          {/* WIT */}
          <div className="bg-white/5 border border-white/5 rounded-xl p-3 flex flex-col gap-1">
            <div className="flex items-center justify-between text-white/30">
              <span className="text-[10px] font-mono font-semibold uppercase">Wit</span>
              <BrainCircuit size={12} className="text-[#d4af37]/70" />
            </div>
            <span className="text-lg font-serif font-bold text-white/90">{playerState.stats.wit}</span>
          </div>

          {/* CHA */}
          <div className="bg-white/5 border border-white/5 rounded-xl p-3 flex flex-col gap-1">
            <div className="flex items-center justify-between text-white/30">
              <span className="text-[10px] font-mono font-semibold uppercase">Charisma</span>
              <MessageSquare size={12} className="text-[#d4af37]/70" />
            </div>
            <span className="text-lg font-serif font-bold text-white/90">{playerState.stats.cha}</span>
          </div>
        </div>
      </div>

      {/* 5. Inventory & Item Inspection */}
      <div className="space-y-2.5 flex-1 flex flex-col min-h-0">
        <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-white/40 uppercase tracking-widest">
          <Briefcase size={11} />
          <span>Inventory ({playerState.inventory.length})</span>
        </div>

        {playerState.inventory.length === 0 ? (
          <div className="flex-1 min-h-[80px] bg-black/20 border border-dashed border-white/10 rounded-xl flex items-center justify-center p-4">
            <span className="text-xs text-white/30 font-mono">Pockets are empty...</span>
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-1.5 max-h-[140px] overflow-y-auto pr-1">
            {playerState.inventory.map((item, index) => {
              const consumable = isConsumable(item);
              const isSelected = selectedItem === item;
              return (
                <button
                  key={`${item}-${index}`}
                  onClick={() => setSelectedItem(isSelected ? null : item)}
                  className={`aspect-square rounded-xl border flex flex-col items-center justify-center relative cursor-pointer group transition-all p-1 ${
                    isSelected
                      ? "border-[#d4af37] bg-[#d4af37]/10 text-[#d4af37]"
                      : consumable
                      ? "border-[#d4af37]/20 bg-[#d4af37]/5 text-[#d4af37]/80 hover:border-[#d4af37]/50"
                      : "border-white/5 bg-black/20 text-white/60 hover:border-white/20 hover:text-white"
                  }`}
                  title={item}
                >
                  <span className="text-lg font-mono">🎒</span>
                  <span className="text-[8px] text-center font-semibold truncate w-full px-0.5 select-none text-white/70">
                    {item.split(" ").pop()}
                  </span>
                  {consumable && (
                    <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-[#d4af37] rounded-full" />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Item inspection panel */}
        {selectedItem && (
          <div className="p-3 bg-black/40 border border-white/10 rounded-xl space-y-2.5 animate-fadeIn">
            <div className="flex items-center justify-between">
              <span className="text-xs font-serif font-bold text-[#d4af37]">{selectedItem}</span>
              {isConsumable(selectedItem) && (
                <span className="text-[9px] font-mono bg-[#d4af37]/10 text-[#d4af37] border border-[#d4af37]/20 px-1.5 py-0.5 rounded-full font-semibold">
                  Consumable
                </span>
              )}
            </div>
            <p className="text-xs text-white/70 leading-relaxed">{getItemDescription(selectedItem)}</p>
            {isConsumable(selectedItem) && (
              <button
                onClick={() => handleUseItem(selectedItem)}
                className="w-full py-1.5 bg-gradient-to-r from-[#d4af37] to-[#aa831c] text-black font-serif font-semibold text-xs rounded-lg hover:brightness-110 transition-all cursor-pointer"
              >
                Use / Consume
              </button>
            )}
          </div>
        )}
      </div>

      {/* 6. Audio controller */}
      <AudioVisualizer currentLocation={playerState.location} />

    </aside>
  );
}
