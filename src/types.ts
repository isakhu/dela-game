export interface Stats {
  str: number;
  agi: number;
  wit: number;
  cha: number;
}

export interface PlayerState {
  name: string;
  archetype: string;
  hp: number;
  energy: number;
  inventory: string[];
  stats: Stats;
  location: string;
  activeQuest: string;
}

export interface GameHistoryItem {
  role: "user" | "model";
  text: string;
  location?: string;
  timestamp?: string;
}

export interface GameTurnResponse {
  narration: string;
  suggestedActions: string[];
  location: string;
  activeQuest: string;
  hpChange: number;
  energyChange: number;
  itemsAdded?: string[];
  itemsRemoved?: string[];
  statChanges?: Partial<Stats>;
  isOfflineMode?: boolean;
}
