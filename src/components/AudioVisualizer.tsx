import React, { useState, useEffect } from "react";
import { Volume2, VolumeX, Music } from "lucide-react";
import { AudioEngine } from "../audio";

interface AudioVisualizerProps {
  currentLocation: string;
}

export default function AudioVisualizer({ currentLocation }: AudioVisualizerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [bars, setBars] = useState<number[]>([20, 20, 20, 20, 20, 20, 20, 20, 20, 20]);

  // Handle playing state
  const handleTogglePlay = () => {
    if (!isPlaying) {
      AudioEngine.start();
      AudioEngine.setLocation(currentLocation);
      setIsPlaying(true);
      setIsMuted(false);
    } else {
      const muteState = AudioEngine.toggleMute();
      setIsMuted(muteState);
    }
  };

  // Sync Location when it changes
  useEffect(() => {
    if (isPlaying) {
      AudioEngine.setLocation(currentLocation);
    }
  }, [currentLocation, isPlaying]);

  // Wavebar animator
  useEffect(() => {
    let interval: any;
    if (isPlaying && !isMuted) {
      interval = setInterval(() => {
        setBars(prev => prev.map(() => Math.floor(Math.random() * 45) + 12));
      }, 120);
    } else {
      setBars([10, 10, 10, 10, 10, 10, 10, 10, 10, 10]);
    }
    return () => clearInterval(interval);
  }, [isPlaying, isMuted]);

  return (
    <div id="audio-visualizer" className="bg-slate-900/40 border border-slate-800/40 rounded-xl p-4 flex flex-col gap-3 backdrop-blur-md">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className={`p-1.5 rounded-lg ${isPlaying && !isMuted ? "bg-blue-500/10 text-blue-400" : "bg-slate-800 text-slate-500"}`}>
            <Music size={16} />
          </div>
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-slate-200">Atmospheric Soundscape</span>
            <span className="text-[10px] font-mono text-slate-400 uppercase">
              {isPlaying ? (isMuted ? "MUTED" : "SYNTH ACTIVE") : "OFFLINE"}
            </span>
          </div>
        </div>

        <button
          onClick={handleTogglePlay}
          className={`p-2 rounded-lg border transition-all cursor-pointer ${
            isPlaying && !isMuted
              ? "bg-blue-600/10 border-blue-500/30 text-blue-400 hover:bg-blue-600/20"
              : isPlaying && isMuted
              ? "bg-amber-600/10 border-amber-500/20 text-amber-500 hover:bg-amber-600/20"
              : "bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-700"
          }`}
          title={isPlaying ? (isMuted ? "Unmute" : "Mute") : "Start Soundscape"}
        >
          {isPlaying && !isMuted ? <Volume2 size={16} /> : <VolumeX size={16} />}
        </button>
      </div>

      {/* Interactive glowing waveform */}
      <div 
        onClick={handleTogglePlay}
        className="h-10 bg-[#06090f]/80 rounded-lg border border-slate-800/60 flex items-center justify-center gap-1.5 px-4 cursor-pointer hover:border-slate-700 transition-all relative overflow-hidden"
      >
        {!isPlaying && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/10 hover:bg-slate-950/50 transition-all">
            <span className="text-[10px] font-mono text-blue-400 tracking-wider uppercase font-medium animate-pulse">
              Click to initialize music
            </span>
          </div>
        )}
        
        <div className="flex items-end justify-center gap-0.5 h-6">
          {bars.map((height, i) => (
            <div
              key={i}
              style={{ height: `${height}%` }}
              className={`w-1 rounded-t-full transition-all duration-100 ${
                isPlaying && !isMuted 
                  ? "bg-gradient-to-t from-blue-600 to-sky-400 shadow-[0_0_8px_rgba(59,130,246,0.3)]" 
                  : "bg-slate-700"
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
