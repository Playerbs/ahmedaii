/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Message {
  id: string;
  sender: 'user' | 'sarah';
  text: string;
  timestamp: number; // UTC timestamp
  image?: string; // Optional image attached
  reactions?: string[]; // Emojis attached to message
  isPending?: boolean;
  document?: { name: string; size: string; url?: string };
  audioUrl?: string; // Optional audio voice message attached
  clothes?: string; // Optional realistic companion clothes tracker
  location?: string; // Optional realistic companion location tracker
  isCallRecord?: boolean; // Highlights call summary cards in the chat
  callConnected?: boolean; 
  callDuration?: number; 
}

export interface Habit {
  id: string;
  name: string;
  completed: boolean;
  createdAt: number;
  category?: 'Health' | 'Career' | 'Personal';
}

export interface CharacterConfig {
  name: string;
  scenario: string;
  starterGreeting: string;
  bio: string;
  coreBehavior: string;
  traits: string;
  legacyGuidelines: string;
  dialogueExamples: string;
  postHistoryRules: string;
  customImageLinkBase?: string;
  // USER DETAILS CUSTOMIZER (NEW)
  masterName?: string;
  masterProfession?: string;
  masterCustomInfo?: string;
  // CHARACTER SPECIFIC LIFESTYLE & ROUTINES (NEW)
  likes?: string;
  dislikes?: string;
  lifestyle?: string;
  routineSleep?: string;
  routineMorning?: string;
  routineMidday?: string;
  routineEvening?: string;
  routineNight?: string;
}

export interface ApiSettings {
  provider: 'gemini' | 'groq' | 'huggingface' | 'openrouter' | 'free_trial';
  geminiKey: string;
  geminiModel: string;
  groqKey: string;
  hfKey: string;
  orKey: string;
  groqModel: string;
  hfModel: string;
  orModel: string;
  useVoiceSynth: boolean;
  characterConfig?: CharacterConfig;
}

export interface MemoryProfile {
  lastUpdated: number;
  coreMemory: string;
  userTraits: string[];
  relationshipStatus: string;
}

export interface CharacterPreset {
  id: string;
  name: string;
  config: CharacterConfig;
  memory: string;
  messages: Message[];
  createdAt: number;
}
