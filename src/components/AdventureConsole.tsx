import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { MapPin, Send, History, Scroll, Sparkles, Loader2, RefreshCw, X, CircleAlert, HelpCircle } from "lucide-react";
import { GameHistoryItem, PlayerState } from "../types";

interface AdventureConsoleProps {
  playerState: PlayerState;
  narration: string;
  suggestedActions: string[];
  isLoading: boolean;
  isOfflineMode: boolean;
  history: GameHistoryItem[];
  onSelectAction: (actionText: string) => void;
  onResetGame: () => void;
  activeNotifications: string[];
  onClearNotifications: () => void;
}

export default function AdventureConsole({
  playerState,
  narration,
  suggestedActions,
  isLoading,
  isOfflineMode,
  history,
  onSelectAction,
  onResetGame,
  activeNotifications,
  onClearNotifications
}: AdventureConsoleProps) {
  const [customAction, setCustomAction] = useState("");
  const [showHistory, setShowHistory] = useState(false);
  const consoleEndRef = useRef<HTMLDivElement>(null);

  // Auto scroll to bottom of the narration console when loading or text updates
  useEffect(() => {
    consoleEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [narration, isLoading]);

  const handleSubmitCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customAction.trim() || isLoading) return;
    onSelectAction(customAction.trim());
    setCustomAction("");
  };

  const getActionBadge = (index: number) => {
    return ["A", "B", "C", "D", "E"][index] || "?";
  };

  return (
    <div id="adventure-console" className="flex-1 bg-black/20 border border-white/5 rounded-2xl flex flex-col overflow-hidden backdrop-blur-md shadow-xl relative z-10">
      
      {/* 1. Header with Location and History toggle */}
      <header className="px-5 py-4 bg-[#0d1110]/95 border-b border-white/10 flex items-center justify-between select-none">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-[#d4af37]/10 text-[#d4af37] border border-[#d4af37]/30 rounded-lg animate-pulse">
            <MapPin size={16} />
          </div>
          <div className="flex flex-col">
            <span className="text-[9px] font-mono font-bold text-white/40 uppercase tracking-widest">Current Coordinates</span>
            <span className="text-sm md:text-base font-serif italic text-[#d4af37]">{playerState.location}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* History Ledger Toggle */}
          <button
            onClick={() => setShowHistory(true)}
            className="p-2 rounded-lg border border-white/10 bg-white/5 text-white/70 hover:bg-white/10 hover:text-white transition-all flex items-center gap-1.5 text-xs font-serif italic cursor-pointer"
            title="View History Log"
          >
            <History size={15} className="text-[#d4af37]" />
            <span className="hidden sm:inline">Chronicle Log</span>
          </button>
        </div>
      </header>

      {/* 2. Notification Overlay Portal */}
      <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 pointer-events-none flex flex-col gap-2">
        <AnimatePresence>
          {activeNotifications.map((notif, i) => (
            <motion.div
              key={`${notif}-${i}`}
              initial={{ opacity: 0, y: -20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.3 }}
              className={`px-4 py-2 rounded-xl text-xs font-mono font-bold shadow-lg border backdrop-blur-md ${
                notif.includes("+") || notif.includes("Received") || notif.includes("Healed") || notif.includes("Acquired")
                  ? "bg-emerald-950/90 border-emerald-500/30 text-[#d4af37]"
                  : notif.includes("-") || notif.includes("Damage") || notif.includes("Lost")
                  ? "bg-rose-950/90 border-rose-500/30 text-rose-300"
                  : "bg-black/90 border-[#d4af37]/30 text-[#d4af37]"
              }`}
            >
              {notif}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* 3. Main Narrative Output Feed */}
      <main className="flex-1 p-5 md:p-6 overflow-y-auto space-y-5 relative selection:bg-[#d4af37]/20">
        
        {/* Intro Atmosphere graphics */}
        <div className="absolute inset-0 bg-cover bg-center opacity-[0.02] mix-blend-color-dodge pointer-events-none" style={{ backgroundImage: "url('https://images.unsplash.com/photo-1518156677180-95a2893f3e9f?q=80&w=1200')" }} />

        {/* Dynamic backdrop shadows */}
        <div className="absolute top-0 left-0 w-full h-16 bg-gradient-to-b from-[#0a0d0c] via-transparent to-transparent pointer-events-none z-10" />
        <div className="absolute bottom-0 left-0 w-full h-16 bg-gradient-to-t from-[#0a0d0c] via-transparent to-transparent pointer-events-none z-10" />

        <div className="space-y-4 pb-4 relative z-0">
          <AnimatePresence mode="wait">
            {isLoading ? (
              <motion.div 
                key="loading-spinner"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full flex flex-col items-center justify-center py-20 space-y-4 select-none"
              >
                <Loader2 size={36} className="text-[#d4af37] animate-spin" />
                <div className="text-center space-y-1">
                  <p className="text-sm font-serif italic text-white/80">The Game Master is weaving the next thread...</p>
                  <p className="text-[10px] font-mono text-white/40 uppercase tracking-widest animate-pulse">Calculating consequences & essence</p>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="narrative-content"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="space-y-5 leading-relaxed font-serif text-[#e0d8d0]/90 text-base md:text-lg md:leading-loose"
              >
                {narration.split("\n\n").map((para, i) => (
                  <p key={i} className="first-letter:text-3xl first-letter:font-bold first-letter:text-[#d4af37] first-letter:mr-1 first-letter:float-left">
                    {para}
                  </p>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div ref={consoleEndRef} />
      </main>

      {/* 4. Suggested Action Panel / Text Input Terminal */}
      <footer className="px-5 py-5 bg-black/40 border-t border-white/10 space-y-4 select-none relative z-20">
        
        {/* Suggested Quick Actions */}
        <div className="space-y-2">
          <span className="text-[9px] font-mono font-bold text-white/40 uppercase tracking-widest block">Choose your next move</span>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {suggestedActions.map((act, idx) => (
              <button
                key={idx}
                disabled={isLoading}
                onClick={() => onSelectAction(act)}
                className="text-left px-4 py-3 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 hover:border-white/20 hover:scale-[1.005] active:scale-[0.995] transition-all flex items-center gap-3.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed group text-xs md:text-sm font-serif text-white/80 hover:text-white"
              >
                <div className="w-6 h-6 rounded-md bg-[#d4af37]/10 border border-[#d4af37]/30 text-[10px] font-mono font-bold flex items-center justify-center text-[#d4af37] group-hover:bg-[#d4af37] group-hover:text-black transition-colors">
                  {getActionBadge(idx)}
                </div>
                <span className="truncate flex-1">{act}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Custom Text input [E] */}
        <form onSubmit={handleSubmitCustom} className="space-y-2 pt-2 border-t border-white/5">
          <div className="flex items-center justify-between text-white/40 text-[9px] font-mono font-bold uppercase tracking-widest">
            <span>[E] Custom Action Terminal</span>
            <span className="text-[#d4af37]">Write any reaction to prompt the GM</span>
          </div>

          <div className="flex items-center gap-2 relative">
            <input
              type="text"
              disabled={isLoading}
              value={customAction}
              onChange={(e) => setCustomAction(e.target.value)}
              placeholder="e.g. Inspect the strange glyph on the back of the altar, or Shout into the forest..."
              className="flex-1 bg-black/40 border border-white/10 focus:border-[#d4af37] rounded-xl px-4 py-3 text-xs md:text-sm text-white placeholder-white/20 focus:outline-none focus:ring-1 focus:ring-[#d4af37] transition-all disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!customAction.trim() || isLoading}
              className={`p-3 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#aa831c] text-black font-serif font-semibold flex items-center justify-center transition-all shadow-md ${
                !customAction.trim() || isLoading 
                  ? "opacity-40 cursor-not-allowed" 
                  : "hover:brightness-110 cursor-pointer shadow-[#d4af37]/10"
              }`}
            >
              <Send size={15} />
            </button>
          </div>
        </form>

        {/* Connection status footer banner */}
        <div className="flex items-center justify-between pt-2 border-t border-white/5 text-[10px] font-mono text-white/30 select-none">
          <div className="flex items-center gap-1.5">
            <div className={`w-1.5 h-1.5 rounded-full ${isOfflineMode ? "bg-amber-500 animate-pulse" : "bg-[#d4af37] shadow-[0_0_6px_rgba(212,175,55,0.5)]"}`} />
            <span>
              {isOfflineMode 
                ? "Offline Highlands Engine (API key is not loaded)" 
                : "Gemini Flash AI GM — Infinite Possibilities"}
            </span>
          </div>
          <button 
            onClick={onResetGame}
            className="flex items-center gap-1 hover:text-white transition-colors cursor-pointer"
            title="Restart adventure"
          >
            <RefreshCw size={10} />
            <span>Restart RPG</span>
          </button>
        </div>
      </footer>

      {/* 5. Slidable History Drawer Overlay */}
      <AnimatePresence>
        {showHistory && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowHistory(false)}
              className="absolute inset-0 bg-black z-40 cursor-pointer"
            />

            {/* Slide out drawer */}
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "tween", duration: 0.3 }}
              className="absolute top-0 right-0 h-full w-full sm:w-[460px] bg-[#0d1110] border-l border-white/10 z-50 flex flex-col shadow-2xl"
            >
              <div className="p-4 bg-[#0a0d0c] border-b border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-2 text-white/95 font-serif font-semibold">
                  <Scroll size={16} className="text-[#d4af37]" />
                  <span>Chronicle Ledger (History Log)</span>
                </div>
                <button
                  onClick={() => setShowHistory(false)}
                  className="p-1.5 rounded-lg hover:bg-white/5 text-white/40 hover:text-white transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Log ledger */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-black/10">
                {history.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-white/30 font-mono text-xs">
                    Your journey has just begun. No records found.
                  </div>
                ) : (
                  history.map((h, i) => (
                    <div 
                      key={i} 
                      className={`p-3.5 rounded-xl border ${
                        h.role === "user" 
                          ? "bg-[#d4af37]/5 border-[#d4af37]/20 text-[#d4af37] ml-6" 
                          : "bg-white/5 border-white/5 text-white/80 mr-6"
                      }`}
                    >
                      <div className="flex justify-between items-center text-[10px] font-mono text-white/30 mb-1.5 pb-1 border-b border-white/5">
                        <span className="font-bold text-white/50 uppercase">
                          {h.role === "user" ? `${playerState.name}'s Choice` : "Game Master narration"}
                        </span>
                        {h.location && <span>{h.location}</span>}
                      </div>
                      <p className="text-xs leading-relaxed font-serif whitespace-pre-wrap">{h.text}</p>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

    </div>
  );
}
