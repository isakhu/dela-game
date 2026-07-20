import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Compass, Shield, Scroll, Sparkles, User, ChevronRight, HelpCircle } from "lucide-react";
import { Stats } from "../types";

interface CharacterCreatorProps {
  onComplete: (name: string, archetype: string, startingItem: string, initialStats: Stats) => void;
}

const ARCHETYPES = [
  {
    id: "Tracker",
    name: "Tracker / Ranger",
    description: "Expert survivalist of the highlands. Masters tracking footprints, navigating wilderness, and predicting mountain weather.",
    icon: Compass,
    color: "from-[#101412] to-[#0a0d0c] border-emerald-900/30",
    glowColor: "shadow-emerald-950/50",
    stats: { str: 10, agi: 14, wit: 11, cha: 10 },
    perk: "High Reflexes & Navigation"
  },
  {
    id: "Mystic",
    name: "Mystic / Scholar",
    description: "Attuned to the raw magical streams of Dela. Deciphers ancient stone carvings and commands powerful spiritual resonance.",
    icon: Sparkles,
    color: "from-[#141216] to-[#0d0c0f] border-purple-900/30",
    glowColor: "shadow-purple-950/50",
    stats: { str: 8, agi: 9, wit: 15, cha: 12 },
    perk: "Elder Rune Deciphering"
  },
  {
    id: "Mercenary",
    name: "Mercenary / Warrior",
    description: "A battle-tested heavy hitter. Intimidates threats with brute force, breaks heavy physical obstacles, and resists wounds.",
    icon: Shield,
    color: "from-[#161212] to-[#0f0d0d] border-red-900/30",
    glowColor: "shadow-rose-950/50",
    stats: { str: 15, agi: 10, wit: 8, cha: 9 },
    perk: "Brute Strength & Fortitude"
  },
  {
    id: "Rogue",
    name: "Rogue / Scout",
    description: "A shadow climber who blends into the heavy fog of Dela. Skilled in stealth, nimble escape, and opening secret chests.",
    icon: Scroll,
    color: "from-[#151410] to-[#0e0d0a] border-amber-900/30",
    glowColor: "shadow-amber-950/50",
    stats: { str: 9, agi: 15, wit: 10, cha: 11 },
    perk: "Stealth & Lockpicking"
  }
];

const STARTING_ITEMS = [
  {
    name: "Ancient Brass Compass",
    description: "Its needle spins wildly before locking onto elder energy fields. Helpful for pathfinding.",
    icon: Compass
  },
  {
    name: "Weathered Iron Dagger",
    description: "A rugged blade stained with river silt. Good for self-defense or cutting paths.",
    icon: Shield
  },
  {
    name: "Bound Herb Pouch",
    description: "A bundle of fragrant dry moss and blue petals. Can be brewed into a healing poultice.",
    icon: Scroll
  },
  {
    name: "Glowing Rune Stone",
    description: "A heavy basalt chunk etched with a silver rune. Warm to the touch, humming with energy.",
    icon: Sparkles
  }
];

export default function CharacterCreator({ onComplete }: CharacterCreatorProps) {
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [selectedArch, setSelectedArch] = useState(ARCHETYPES[0]);
  const [selectedItem, setSelectedItem] = useState(STARTING_ITEMS[0]);

  const handleNextStep = () => {
    if (step === 1 && !name.trim()) return;
    if (step < 3) {
      setStep(step + 1);
    } else {
      onComplete(name.trim(), selectedArch.name, selectedItem.name, selectedArch.stats);
    }
  };

  const handlePrevStep = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  return (
    <div id="character-creator" className="min-h-screen bg-[#0a0d0c] text-[#e0d8d0] flex flex-col items-center justify-center p-4 relative overflow-hidden selection:bg-[#d4af37]/30">
      
      {/* Decorative background mist & ambient glow */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-[#1a2523] blur-[120px] opacity-40"></div>
        <div className="absolute bottom-[0%] right-[-5%] w-[40%] h-[60%] rounded-full bg-[#2c2018] blur-[100px] opacity-30"></div>
      </div>

      {/* Intro branding */}
      <div className="text-center mb-8 z-10">
        <motion.p 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1 }}
          className="text-xs uppercase tracking-[0.6em] text-white/40 mb-1"
        >
          Chronicle of the Highlands
        </motion.p>
        <motion.h1 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.2, delay: 0.1 }}
          className="text-4xl font-serif italic tracking-tight text-[#d4af37] mt-2"
        >
          Welcome to DELA
        </motion.h1>
        <div className="h-[1px] w-48 bg-gradient-to-r from-transparent via-[#d4af37]/30 to-transparent mx-auto mt-4" />
      </div>

      {/* Main wizard card */}
      <motion.div 
        layout
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-2xl bg-black/20 border border-white/5 rounded-2xl p-6 md:p-8 backdrop-blur-md shadow-2xl relative z-10"
      >
        
        {/* Step indicator header */}
        <div className="flex items-center justify-between mb-8 pb-4 border-b border-white/10">
          <span className="text-xs uppercase tracking-widest text-white/40">
            Character Initiation — Step {step} of 3
          </span>
          <div className="flex gap-1.5">
            {[1, 2, 3].map((s) => (
              <div 
                key={s} 
                className={`h-1 rounded-full transition-all duration-300 ${
                  s === step ? "w-8 bg-[#d4af37]" : s < step ? "w-3 bg-[#d4af37]/40" : "w-1.5 bg-white/10"
                }`}
              />
            ))}
          </div>
        </div>

        {/* Wizard Steps Content */}
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step-1"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.3 }}
              className="space-y-6"
            >
              <div className="space-y-2">
                <h2 className="text-2xl font-serif text-[#d4af37] italic">What is your adventurer's name?</h2>
                <p className="text-sm text-white/70">Every legend starts with a single name. How shall the chronicle recall you?</p>
              </div>

              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-white/30 group-focus-within:text-[#d4af37] transition-colors">
                  <User size={18} />
                </div>
                <input
                  type="text"
                  maxLength={24}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && name.trim() && handleNextStep()}
                  placeholder="Enter your name..."
                  className="w-full pl-11 pr-4 py-4 bg-black/40 border border-white/10 focus:border-[#d4af37] rounded-xl text-white placeholder-white/20 focus:outline-none focus:ring-1 focus:ring-[#d4af37] font-medium tracking-wide transition-all"
                  autoFocus
                />
              </div>

              <div className="bg-[#d4af37]/5 border border-[#d4af37]/20 rounded-xl p-4 flex items-start gap-3">
                <HelpCircle className="text-[#d4af37] shrink-0 mt-0.5" size={18} />
                <p className="text-xs leading-relaxed text-white/70">
                  You are about to wake on the misty borders of <strong className="text-[#d4af37] font-semibold">Dela</strong>. Your name, your archetype, and your items will dictate how you survive and unlock the ancient secrets hidden inside this mystical highland.
                </p>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step-2"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.3 }}
              className="space-y-5"
            >
              <div className="space-y-1">
                <h2 className="text-2xl font-serif text-[#d4af37] italic">Choose your Archetype</h2>
                <p className="text-sm text-white/70">Your class determines your specialized talent and baseline traits.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {ARCHETYPES.map((arch) => {
                  const IconComponent = arch.icon;
                  const isSelected = selectedArch.id === arch.id;
                  return (
                    <button
                      key={arch.id}
                      onClick={() => setSelectedArch(arch)}
                      className={`text-left p-4 rounded-xl border bg-gradient-to-b transition-all duration-300 relative group cursor-pointer ${
                        isSelected 
                          ? "border-[#d4af37] ring-1 ring-[#d4af37]/30 bg-white/5" 
                          : "border-white/5 hover:border-white/20 bg-black/20"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`p-2.5 rounded-lg ${isSelected ? "bg-[#d4af37]/20 text-[#d4af37]" : "bg-white/5 text-white/40"} transition-colors`}>
                          <IconComponent size={20} />
                        </div>
                        <div className="space-y-1">
                          <h3 className={`font-serif font-semibold transition-colors ${isSelected ? "text-[#d4af37]" : "text-white/90 group-hover:text-white"}`}>{arch.name}</h3>
                          <p className="text-xs text-white/60 leading-relaxed line-clamp-2">{arch.description}</p>
                        </div>
                      </div>

                      {/* Attribute distribution snippet */}
                      <div className="mt-4 flex gap-3 text-[10px] font-mono text-white/30 border-t border-white/5 pt-3">
                        <span>STR <strong className="text-white/70">{arch.stats.str}</strong></span>
                        <span>AGI <strong className="text-white/70">{arch.stats.agi}</strong></span>
                        <span>WIT <strong className="text-white/70">{arch.stats.wit}</strong></span>
                        <span>CHA <strong className="text-white/70">{arch.stats.cha}</strong></span>
                        <span className="ml-auto text-[#d4af37] font-semibold">{arch.perk}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step-3"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.3 }}
              className="space-y-5"
            >
              <div className="space-y-1">
                <h2 className="text-2xl font-serif text-[#d4af37] italic">Select a Starting Item</h2>
                <p className="text-sm text-white/70">Choose one unique artifact found in your pockets upon waking.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {STARTING_ITEMS.map((item) => {
                  const IconComponent = item.icon;
                  const isSelected = selectedItem.name === item.name;
                  return (
                    <button
                      key={item.name}
                      onClick={() => setSelectedItem(item)}
                      className={`text-left p-4 rounded-xl border transition-all duration-300 cursor-pointer ${
                        isSelected 
                          ? "border-[#d4af37] ring-1 ring-[#d4af37]/30 bg-white/5" 
                          : "border-white/5 hover:border-white/20 bg-black/20"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`p-2.5 rounded-lg ${isSelected ? "bg-[#d4af37]/20 text-[#d4af37]" : "bg-white/5 text-white/40"}`}>
                          <IconComponent size={20} />
                        </div>
                        <div className="space-y-0.5">
                          <h3 className={`font-serif font-semibold ${isSelected ? "text-[#d4af37]" : "text-white/90"}`}>{item.name}</h3>
                          <p className="text-xs text-white/60 leading-normal">{item.description}</p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Wizard footer buttons */}
        <div className="flex items-center justify-between mt-8 pt-6 border-t border-white/10">
          {step > 1 ? (
            <button
              onClick={handlePrevStep}
              className="px-5 py-2.5 rounded-xl border border-white/10 text-white/60 hover:text-white hover:border-white/20 transition-all font-medium text-sm cursor-pointer"
            >
              Back
            </button>
          ) : (
            <div />
          )}

          <button
            onClick={handleNextStep}
            disabled={step === 1 && !name.trim()}
            className={`px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#aa831c] text-black font-serif font-semibold text-sm flex items-center gap-1.5 transition-all shadow-lg ${
              step === 1 && !name.trim() 
                ? "opacity-40 cursor-not-allowed" 
                : "hover:brightness-110 cursor-pointer shadow-[#d4af37]/10"
            }`}
          >
            {step === 3 ? "Begin Journey" : "Continue"}
            <ChevronRight size={16} />
          </button>
        </div>

      </motion.div>
    </div>
  );
}
