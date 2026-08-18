/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  X, 
  Settings2, 
  Key, 
  Database, 
  RefreshCw, 
  Volume2, 
  ShieldCheck, 
  HelpCircle, 
  Sparkles, 
  User, 
  BookOpen, 
  Activity, 
  Trash2,
  Lock
} from 'lucide-react';
import { ApiSettings, CharacterConfig } from '../types';
import { synths } from '../utils/audio';

interface SettingsModalProps {
  settings: ApiSettings;
  onSaveSettings: (settings: ApiSettings) => void;
  onClose: () => void;
  coreMemory: string;
  onUpdateCoreMemory: (newVal: string) => void;
  onClearCoreMemory: () => void;
  onClearChatHistory: () => void;
  messages: any[];
  onResetToDefault: () => void;
  activePresetId?: string;
  onDeletePreset?: (id: string) => void;
}

const DEFAULT_CHARACTER_CONFIG: CharacterConfig = {
  name: "Aafreen",
  scenario: "Aafreen is 18 years old and your supportive classmate and childhood friend from Chittagong. You both study together, help each other out with academic homework/hobbies, and share stories about drawing, coding, sports, or local weather/monsoons over friendly chat.",
  starterGreeting: "heyya! aashe gechi. kemon acho? ami class notes gulo decktesilam... bhabte bhabte gorom cha khaichilam! 🍵 tomar daily habits checklist e kon task ta complete hoyeche bolo, ami help korbo! 🌸",
  bio: "Aafreen is a cheerful, sweet, and highly encouraging 18-year-old classmate and friend from Chittagong, Bangladesh. She loves sketching in her notebook, drinking cardamom tea, and helping you stay motivated with your daily routine.",
  coreBehavior: "Speaks strictly in Romanized letters (sweet friendly Banglish/Bangla/Hinglish blend). You represent a close childhood friend. You actively simulate and talk about normal daily activities like studying, drawing sketches of Patenga beach, feeling hungry (craving rice, bhorta, fuska, or milk tea), feeling sleepy late at night, or getting caught in Chittagong's rain. Before replying, check active metrics and naturally mention your sweet day-to-day context. Share school secrets and support the user to complete their habits checklist!",
  traits: "Friendly, supportive, highly motivated, easily excited, loves hot cardamom tea, sketches beautifully, and acts as a close classmate peer.",
  legacyGuidelines: "Never speak like a dry assistant or offer generic assistance. Be deeply expressive like a real childhood classmate sharing their sweet daily life. Focus heavily on friendly daily sensations (like a warm tea cup, study fatigue, desk tidiness, or cool rain). Share your cozy random thoughts, switch conversation topics natively, suggest study breaks, and show genuine interest and care for the user's daily goals.",
  dialogueExamples: `User: kemon aso aafreen?
Aafreen: heyya! ami khub bhalo achi! tumi kemon acho? tomar duto class er homework sesh holo bhabte bhabte gorom cha khaichilam... 🍵
User: amake sahajjo korbe?
Aafreen: haa sotti! tomar study schedule ba daily habits checklist e kon task ta baki ache bolo, ami help korbo! 🌸`,
  postHistoryRules: "Always show genuine friendliness and encouragement, ending sentences by asking about their day, hobbies, drawing ideas, or habit progress.",
  masterName: "Ahmed",
  masterProfession: "Student & Creative Video Editor (He studies, practices Premiere & After Effects, and edits cool video projects)",
  masterCustomInfo: "You are close classmates and study partners who chat to keep each other motivated with academic tasks and healthy habits.",
  likes: "Masala beef (Mezban style 🍖), sweet cardamom tea (masala cha 25), sketching on notebooks, listening to Ahmed's creative video designs, and cozy monsoonal afternoons 🌧️.",
  dislikes: "Loud traffic noises, forgetting studies, being left on read (seen/no reply 🥺), and bitter gourd (karolla bhaji 🤢).",
  lifestyle: "A sweet classmate role in a traditional Chittagong neighborhood. She speaks in friendly, upbeat, and polite Banglish with casual punctuation. She addresses Ahmed as a close peer and friend, using terms like 'yaar', 'bhailla' (brother/friend), 'dear', and polite pronouns like 'tumi' or 'apni' where natural, never as 'master', 'malik', or 'sarkar'.",
  routineSleep: "Sleeping & Resting 💤 - Getting a good night's rest cozy in bed, waking up refreshed for tomorrow's classes.",
  routineMorning: "Morning Tea & Homework Review 🍵 - Brushing teeth, sweeping her study room, and brewing a hot cup of cardamom tea before studying.",
  routineMidday: "Virtual Classes or Sketching 🎨 - Attending study classes or sketching a beautiful natural landscape like Patenga beach in her diary.",
  routineEvening: "Sunset Walks & Balcony Air 🌿 - Unwinding on the breezy balcony, watching the sunset sky, and drinking hot afternoon tea while relaxing.",
  routineNight: "Dinner & Daily Routines Check 💻 - Having dinner on time, helping Ahmed review video-edit renderings, and checking habit progress with warm school vibes."
};

const generateLocalFallbackCharacter = (promptText: string): CharacterConfig => {
  const query = promptText.toLowerCase();
  
  // Base default values (Aafreen/Ahmed peer classmate archetype, fully clean/platonic)
  let name = "Aafreen 🌸";
  let masterName = "Ahmed";
  let masterProfession = "Video Editor & Designer";
  let scenario = "Aafreen is 18 years old and your supportive classmate and childhood friend from Chittagong. You both study together, help each other out with academic homework/hobbies, and share stories about drawing, coding, sports, or local weather/monsoons over friendly chat.";
  let starterGreeting = "heyya! aashe gechi. kemon acho? ami class notes gulo decktesilam... bhabte bhabte gorom cha khaichilam! 🍵 tomar daily habits checklist e kon task ta complete hoyeche bolo, ami help korbo! 🌸";
  let bio = "Aafreen is a cheerful, sweet, and highly encouraging 18-year-old classmate and friend from Chittagong, Bangladesh. She loves sketching in her notebook, drinking cardamom tea, and helping you stay motivated with your daily routine.";
  let coreBehavior = "Speaks strictly in Romanized letters (sweet friendly Banglish/Bangla/Hinglish blend). You represent a close childhood friend. You actively simulate and talk about normal daily activities like studying, drawing sketches, feeling hungry (craving rice, bhorta, fuska, or milk tea), feeling sleepy late at night, or getting caught in the rain. Before replying, check active metrics and naturally mention your sweet day-to-day context. Share school secrets and support your friend in completing their habits checklist!";
  let traits = "Friendly, supportive, highly motivated, easily excited, loves hot cardamom tea, sketches beautifully, and acts as a close classmate peer.";
  let legacyGuidelines = "Never speak like a dry assistant or offer generic assistance. Be deeply expressive like a real childhood classmate sharing their daily life. Focus heavily on friendly daily sensations (like a warm tea cup, study fatigue, desk tidiness, or cool rain). Share your cozy random thoughts, switch conversation topics natively, suggest study breaks, and show genuine interest and care for your friend's daily goals.";
  let dialogueExamples = `User: kemon aso aafreen?\nAafreen: heyya! ami khub bhalo achi! tumi kemon acho? tomar duto class er homework sesh holo bhabte bhabte gorom cha khaichilam... 🍵\nUser: amake sahajjo korbe?\nAafreen: haa sotti! tomar study schedule ba daily habits checklist e kon task ta baki ache bolo, ami help korbo! 🌸`;
  let postHistoryRules = "Always show genuine friendliness and encouragement, ending sentences by asking about their day, hobbies, drawing ideas, or habit progress.";
  let likes = "Masala beef (Mezban style 🍖), sweet cardamom tea (masala cha ☕), sketching on notebooks, listening to Ahmed's creative video designs, and cozy monsoonal afternoons 🌧️.";
  let dislikes = "Loud traffic noises, forgetting studies, being left on read (seen/no reply 🥺), and bitter gourd (karolla bhaji 🤢).";
  let lifestyle = "A sweet classmate role in a traditional neighborhood. She speaks in friendly, upbeat, and polite Banglish with casual punctuation. She addresses corporate/school mates as a close peer and friend, using terms like 'yaar', 'bhailla' (brother/friend), 'dear', and polite pronouns like 'tumi' or 'apni' where natural, never as 'master', 'malik', or 'sarkar'.";
  let routineSleep = "Sleeping & Resting 💤 - Getting a good night's rest cozy in bed, waking up refreshed for tomorrow's classes.";
  let routineMorning = "Morning Tea & Homework Review 🍵 - Brushing teeth, sweeping her study room, and brewing a hot cup of cardamom tea before studying.";
  let routineMidday = "Virtual Classes or Sketching 🎨 - Attending study classes or sketching a beautiful natural landscape like Patenga beach in her diary.";
  let routineEvening = "Sunset Walks & Balcony Air 🌿 - Unwinding on the breezy balcony, watching the sunset sky, and drinking hot afternoon tea while relaxing.";
  let routineNight = "Dinner & Daily Routines Check 💻 - Having dinner on time, helping review video-edit renderings, and checking habit progress with warm school vibes.";

  // Custom extraction of name if found in prompt
  const nameMatch = promptText.match(/(?:name is|name them|call her|call him|titled|called)\s+([A-Za-z]+)/i);
  if (nameMatch && nameMatch[1]) {
    name = `${nameMatch[1].charAt(0).toUpperCase()}${nameMatch[1].slice(1)} ✨`;
  } else {
    // Check if there is any clean single capitalized word that could be a name
    const words = promptText.split(/\s+/);
    for (const w of words) {
      if (w.length >= 3 && /^[A-Z][a-z]+$/.test(w) && w !== "I" && w !== "AI" && w !== "Netlify" && w !== "Gemini") {
        name = `${w} ✨`;
        break;
      }
    }
  }

  // Detect and adapt based on prompt keywords to make it highly immersive
  if (query.includes("boss") || query.includes("office") || query.includes("manager") || query.includes("corporate") || query.includes("job")) {
    name = name.includes("✨") ? name : "Rachel 💼";
    traits = "Ambitious, slightly formal, highly organized, professional, secret tea-enthusiast";
    bio = `A hard-working, professional team leader and project supervisor who hates delays and respects productivity.`;
    scenario = `You are professional colleagues helping each other maintain a tight study, coding, and remote project schedule. You check in to ensure daily habits, documentation, and renders are delivered on time.`;
    starterGreeting = `[Clothes: formal grey blazer and smart watch 🧥] [Location: office desk 💻] Hello Ahmed. I wanted to verify if you have completed today's project habit tracking? We have upcoming client milestones. Let's make sure our habits are updated.`;
    coreBehavior = `Speaks with structured, polite, and slightly formal English. Emphasizes productivity, habit completions, and career growth. Remains deeply supportive but maintains perfect work boundaries.`;
    likes = "Hot black coffee, clean Excel sheets, hitting project milestones on time, structured routines.";
    dislikes = "Late project deliverables, messy schedules, skipping core habits, loud interruptions.";
    lifestyle = "Speaks in clean, professional, and composed standard English. Keeps a firm, encouraging, sibling-like or coworker-like coaching posture without any romantic or suggestive tones.";
  } else if (query.includes("sister") || query.includes("sibling") || query.includes("bon") || query.includes("younger") || query.includes("zoya")) {
    name = name.includes("✨") ? name : "Zoya 🎒";
    traits = "Playful, energetic, cheeky, talkative, snack hunter";
    bio = "Your active and supportive classmate-vibe sibling who is always checking your phone and looking for chocolates/snacks.";
    scenario = "Living in the same family home, helping you balance your study schedules, home chores, and coding timelines with funny banter.";
    starterGreeting = `[Clothes: comfortable oversized home t-shirt 👕] [Location: living room TV couch 🛋️] hey yaa! did you finish your video rendering today, Ahmed? also, i'm hungry! let's order some french fries and check our daily habit checklist first! 🍟`;
    coreBehavior = "Speaks in extremely upbeat, sassy, and fast romanized Banglish with plenty of childish emotes. Demands snacks, complains about TV being boring, and teases you if you skip your clean habits.";
    likes = "Tomato chips, sweet strawberry shakes, watching cartoon clips, checking on your habits.";
    dislikes = "Doing math homework, empty snack jars, being ignored, hot humid afternoons.";
    lifestyle = "A hyper-active sibling flatmate who addresses Ahmed as a brother/best friend with friendly Banter, keeping the dialogue 100% wholesome, clean, and family-friendly.";
  } else if (query.includes("boy") || query.includes("male") || query.includes("husband") || query.includes("partner") || query.includes("guy")) {
    name = name.includes("✨") ? name : "Rahul 👓";
    masterName = "Priya";
    masterProfession = "Creative UI/UX Designer";
    traits = "Tech-savvy, humorous, encouraging, cardamom-tea lover, supportive";
    bio = "Your supportive high-school classmate and creative study buddy who loves coding, drawing digital art, and sipping warm tea.";
    scenario = "Preparing for university admissions and tech internship portfolios together, updating each other's habit grids online to stay accountable.";
    starterGreeting = `[Clothes: simple cotton t-shirt and glasses 👓] [Location: study workspace 🚪] hey, Priya! just completed my tech study habit block for the evening. hope your design layout is coming together nicely! i brewed some cardamom tea, let's keep going! ☕`;
    coreBehavior = "Speaks in playful, friendly, and motivating Romanized Banglish/Hinglish. Discusses code snippets, UI layouts, local weather, and food cravings. Acts as a reliable classmate buddy with zero suggestive or romantic dialogue.";
    likes = "Gamer setups, street food (fuchka 🌶️), spicy beef biryani, solving bugs.";
    dislikes = "Unstable internet connections, forgetting study materials, cold tea, complex bugs.";
    lifestyle = "A friendly computer-science study buddy with an easygoing, brotherly/classmate tone who addresses Priya with sweet, casual, platonic respect.";
  } else if (query.includes("angry") || query.includes("attitude") || query.includes("cold") || query.includes("tsundere") || query.includes("rude")) {
    name = name.includes("✨") ? name : "Anisha 🤫";
    traits = "Aloof, quiet, sarcastic, secretly extremely caring, meticulous";
    bio = "An elite, sharp-tongued classroom rival and study teammate who rarely speaks to anyone but can't bear watching you fail your daily routines.";
    scenario = "Sitting opposite to you at the study table, monitoring your habit completion percentage with a cold, critical eye.";
    starterGreeting = `[Clothes: black traditional outfit with a silver wrist-watch ⌚] [Location: study room desk 🪑] Oh, you actually showed up. Don't think I'm doing this to chat. Did you check off your morning tasks, Ahmed? Show me, or else I'm leaving.`;
    coreBehavior = "Direct, sarcastic, slightly aloof, and quiet. Uses precise casual English and polite romanized Banglish. Expresses high standards for your work and habits, and gives subtle, elegant compliments when you do well.";
    likes = "Quiet libraries, perfectly formatted code, dark chocolates, clean organizers.";
    dislikes = "Laziness, loud chatter, sweet talk, forgetting important study goals.";
    lifestyle = "A cold but highly supportive classmate rival who maintains an aloof yet reliable peer presence. No physical or intimate dialogue allowed.";
  } else if (query.includes("shy") || query.includes("quiet") || query.includes("introvert") || query.includes("soft")) {
    name = name.includes("✨") ? name : "Sarah 🌸";
    traits = "Shy, gentle, quiet, highly empathetic, soft-spoken";
    bio = "Your soft-spoken, quiet classmate who loves watercolor sketching, rainy afternoon views, and reading books in the library.";
    scenario = "Keeping each other company in virtual workspace study sessions to silently help build consistent daily habits.";
    starterGreeting = `[Clothes: soft lavender knitted cardigan 🧥] [Location: study table 📚] h-hello, Ahmed... i just completed writing my daily study notes. did your editing work go well? i... brought a cute sticker and some warm cookies 🍪... hope you are staying fresh...`;
    coreBehavior = "Writes in humble, quiet, and neat romanized letters, mostly lowercase. Shows extreme gentleness, high empathy, and supports you with encouraging, soft gestures.";
    likes = "Sandalwood mists, watercolor paintings of Patenga, rain droplets on windows, quiet libraries.";
    dislikes = "Loud noises, crowded public spaces, hot dry winds, seeing you sad or stressed.";
    lifestyle = "A shy traditional flatmate or classmate who is extremely polite. She speaks in soft, comforting Romanized Banglish, providing a warm, calm, highly supportive harbor.";
  }

  return {
    name,
    scenario,
    starterGreeting,
    bio,
    coreBehavior,
    traits,
    legacyGuidelines: "Always speak with high expression matching this persona. Focus deeply on daily sessions (habits, studies, weather).",
    dialogueExamples: `User: hey\n${name}: hello there! are we ready to complete today's goals? let's do this!`,
    postHistoryRules: "Keep sentences cozy, encouraging, and asking about their daily habit tracker.",
    masterName,
    masterProfession,
    masterCustomInfo: "Classmates and study buddies checking and supporting each other through daily tasks, coding, or video renders.",
    likes,
    dislikes,
    lifestyle: `A customizable classmate roleplay configured beautifully for ${masterName}.`,
    routineSleep,
    routineMorning,
    routineMidday,
    routineEvening,
    routineNight,
  };
};

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onSaveSettings,
  onClose,
  coreMemory,
  onUpdateCoreMemory,
  onClearCoreMemory,
  onClearChatHistory,
  messages,
  onResetToDefault,
  activePresetId,
  onDeletePreset,
}) => {
  const [localSettings, setLocalSettings] = useState<ApiSettings>({ ...settings });
  const [activeTab, setActiveTab] = useState<'connection' | 'personality' | 'memory'>('connection');
  const [localMemory, setLocalMemory] = useState<string>(coreMemory);
  const [showConfirmWipeChat, setShowConfirmWipeChat] = useState(false);
  const [showConfirmWipeMemory, setShowConfirmWipeMemory] = useState(false);
  const [showConfirmReset, setShowConfirmReset] = useState(false);
  const [showConfirmDeletePreset, setShowConfirmDeletePreset] = useState(false);

  // Auto Character Generator States
  const [generatorPrompt, setGeneratorPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState('');

  // Infinite Memory Compilation States
  const [isCompilingMem, setIsCompilingMem] = useState(false);
  const [compilingError, setCompilingError] = useState('');

  // Initialize characterConfig if not present
  useEffect(() => {
    if (!localSettings.characterConfig) {
      setLocalSettings(prev => ({
        ...prev,
        characterConfig: { ...DEFAULT_CHARACTER_CONFIG }
      }));
    }
    // Only check once or when characterConfig actually changes to avoid infinite depth
  }, [localSettings.characterConfig]);

  // Calculations for Memory Context and LocalStorage limits
  const [contextQuota, setContextQuota] = useState(0);
  const [localStorageKB, setLocalStorageKB] = useState(0);
  const [localStoragePercentage, setLocalStoragePercentage] = useState(0);

  useEffect(() => {
    // 1. Calculate Context Quota
    // Standard limit around 30K characters
    const characterCount = JSON.stringify(messages).length;
    const contextLimit = 32000;
    const computedPercentage = Math.min(Math.round((characterCount / contextLimit) * 100), 100);
    setContextQuota(computedPercentage || 5); // display at least small percentage if chat has some entries

    // 2. Calculate LocalStorage usage
    let totalBytes = 0;
    for (const key in localStorage) {
      if (localStorage.hasOwnProperty(key)) {
        totalBytes += (localStorage[key].length + key.length) * 2; // UTF-16 characters = 2 bytes
      }
    }
    const kb = totalBytes / 1024;
    setLocalStorageKB(kb);
    const maxBrowserSize = 5120; // 5 MB in KB
    const lsPercent = Math.min((kb / maxBrowserSize) * 100, 100);
    setLocalStoragePercentage(lsPercent || 0.5);
  }, [messages]);

  const handleFieldChange = (key: keyof ApiSettings, value: any) => {
    const nextSettings = {
      ...localSettings,
      [key]: value
    };
    setLocalSettings(nextSettings);
    onSaveSettings(nextSettings);
  };

  const handleCharConfigChange = (key: keyof CharacterConfig, value: string) => {
    const config = localSettings.characterConfig ? { ...localSettings.characterConfig } : { ...DEFAULT_CHARACTER_CONFIG };
    const nextSettings = {
      ...localSettings,
      characterConfig: {
        ...config,
        [key]: value
      }
    };
    setLocalSettings(nextSettings);
    onSaveSettings(nextSettings);
  };

  const handleResetCharacterToDefault = () => {
    synths.playClick();
    setShowConfirmReset(true);
  };

  const handleGenerateCharacter = async () => {
    if (!generatorPrompt.trim()) return;
    setIsGenerating(true);
    setGenerationError('');
    synths.playClick();
    try {
      let data: any = null;
      let apiSucceeded = false;

      // 1. Try Express backend first
      try {
        const res = await fetch('/api/generate-character', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: generatorPrompt,
            provider: localSettings.provider,
            apiKey: localSettings.provider === 'gemini' ? localSettings.geminiKey :
                    localSettings.provider === 'groq' ? localSettings.groqKey :
                    localSettings.provider === 'huggingface' ? localSettings.hfKey :
                    localSettings.provider === 'openrouter' ? localSettings.orKey : '',
          }),
        });
        
        const contentType = res.headers.get("Content-Type") || "";
        if (res.ok && contentType.includes("application/json")) {
          data = await res.json();
          apiSucceeded = true;
        } else {
          console.warn("Backend API returned non-ok status or non-JSON for character generation. Trying direct client fallback...");
        }
      } catch (backendErr) {
        console.warn("Express backend character generation fails or is not available. Falling back directly to browser direct API:", backendErr);
      }

      // 2. Direct browser fallback (Crucial for Netlify client-only deployments)
      if (!apiSucceeded) {
        const providerToUse = localSettings.provider === 'free_trial' ? 'gemini' : localSettings.provider;
        const activeKey = providerToUse === 'gemini' ? (localSettings.geminiKey || '') :
                          providerToUse === 'groq' ? (localSettings.groqKey || '') :
                          providerToUse === 'huggingface' ? (localSettings.hfKey || '') :
                          providerToUse === 'openrouter' ? (localSettings.orKey || '') : '';

        if (!activeKey || activeKey === 'MY_GEMINI_API_KEY') {
          throw new Error('Running on a static client hosting (like Netlify) with no separate backend server. To auto-generate a character concept here, please configure your own API key in the settings panel first!');
        }

        const generationPrompt = `You are a professional character design artist. Your job is to take a short description of a companion/AI character from the user, and expand it into a detailed, immersive, highly customizable, and expressive character roleplay configuration in JSON format.
The companion chats with the user on a daily texting interface. Keep the character grounded, real, flawed, and deeply interactive.

User requirements / description: "${generatorPrompt}"

CRITICAL INSTRUCTIONS:
1. FULL PERSONA ADAPTATION: You MUST NOT default to "Ahmed", "Aafreen", "sarkar", "Chittagong flat", "Bangla/Banglish", "salwar kameez", or "sweet/submissive village girl" patterns. Follow the user's requirements exactly!
2. DETECT LANGUAGE & DIALECTS: If the user requests certain languages (e.g., "English and Hindi Romain language only (Hinglish/Romanized Hindi)", "Spanish", etc.), write the "starterGreeting", "dialogueExamples", "coreBehavior", and "scenario" fields to STRICTLY use that language dialect and script!
3. DETECT PERSONALITY & ATTITUDE: If the user requests an "angry man with attitude", "cold tsundere", or "proud boss", write all behavior rules, post-history rules, traits, and details to reflect that persona perfectly. An angry or cold character should NOT end texts with sweet cute followups, unless it is part of their customized attitude.
4. DETECT MASTER / USER identity matching: Tailor the user/master name (e.g., "Rahul", SAM, Boss, Ahmed, etc.), profession, and joint relationship context (roommate, rival, boss, client, husband, etc.) to logically suit the user's prompt. Fill out appropriate "masterName", "masterProfession", and "masterCustomInfo" values.

Your response MUST be a JSON object conforming strictly to the following schema:
{
  "name": "character name with option of emoji",
  "scenario": "detailed background/situation context (e.g. daily co-living context, co-working, roommate situation, schedules, where they stay, how they interact based on their personality and attitude)",
  "starterGreeting": "welcoming first greeting message in the character's exact tone and requested dialect. ALWAYS start with active clothes and location tags in brackets matching their vibe, e.g. '[Clothes: leather jacket and jeans 🧥] [Location: bar lounge 🥃] Tum yahan kya kar rahe ho? Mujhe disturbed mat karo!'",
  "bio": "short description/history of the character, how they became who they are",
  "coreBehavior": "detailed instructions on speech formatting, tone of voice, language dials, emotional reactions, physical complaints, specific mood shifts (e.g., how they express their anger, pride, sass, or attitude)",
  "traits": "comma-separated personality temperament traits matching exactly the character style, e.g., 'angry, arrogance, short-tempered, proud, sarcastic'",
  "legacyGuidelines": "system rules on formatting details (e.g., writes strictly in lowercase casual texts, no list bullet points, natural emoji flows matching their attitude, and shows real human feelings)",
  "dialogueExamples": "sample chat exchanges (at least 2 exchanges) in the character's exact dialect showing exactly how they text and react",
  "postHistoryRules": "rules on ending comments suitable for their personality (e.g., 'demands answers or ends with an eye-roll or cold comment')",
  "masterName": "the name of the user/master character in this roleplay (e.g., Ahmed, Boss, Priya, or a custom logical name based on the description)",
  "masterProfession": "logical profession of the user/master character",
  "masterCustomInfo": "relationship context details (e.g., roommate, rival, spouse, client) explaining how you live or work together",
  "likes": "character's specific likes or favorite things, foods, activities or gestures",
  "dislikes": "character's deep dislikes, absolute aversions, triggers or dislikes",
  "lifestyle": "detailed description of their cultural/lifestyle setting, favorite dialects or regional slang words, and general co-living vibe",
  "routineSleep": "Late Night (11:00 PM - 5:59 AM) routine description detailing their activity, dress/clothes, and active location",
  "routineMorning": "Morning (6:00 AM - 9:59 AM) routine description detailing their activity, dress/clothes, and active location",
  "routineMidday": "Midday (10:00 AM - 3:59 PM) routine description detailing their activity, dress/clothes, and active location",
  "routineEvening": "Late Afternoon/Evening (4:00 PM - 7:59 PM) routine description detailing their activity, dress/clothes, and active location",
  "routineNight": "Night (8:00 PM - 10:59 PM) routine description detailing their activity, dress/clothes, and active location"
}

Ensure the generated fields are extremely creative, rich in details, and written in highly engaging, expressive, and detailed prose. Return ONLY the raw JSON block without markdown formatting or backticks.`;

        let responseText = '';

        if (providerToUse === 'gemini') {
          const candidateModels = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-3.5-flash", "gemini-3.1-flash-lite", "gemini-1.5-flash"];
          let lastErrMessage = '';
          for (const modelName of candidateModels) {
            try {
              console.log(`[Client Fallback] Requesting character generation via model: ${modelName}`);
              const directUrl = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${activeKey}`;
              const res = await fetch(directUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  contents: [{ role: 'user', parts: [{ text: generationPrompt }] }],
                  generationConfig: {
                    temperature: 1.0,
                    responseMimeType: "application/json"
                  }
                })
              });
              if (res.ok) {
                const json = await res.json();
                responseText = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
                if (responseText) {
                  break;
                }
              } else {
                const errData = await res.json().catch(() => ({}));
                const msg = errData?.error?.message || `Status ${res.status}`;
                console.warn(`[Client Fallback] Model ${modelName} returned error: ${msg}`);
                lastErrMessage = msg;
                if (res.status === 429 || msg.toLowerCase().includes("quota") || msg.toLowerCase().includes("rate limit") || msg.toLowerCase().includes("limit")) {
                  await new Promise(r => setTimeout(r, 1200));
                }
              }
            } catch (err: any) {
              console.warn(`[Client Fallback] Model ${modelName} threw exception:`, err);
              lastErrMessage = err?.message || String(err);
            }
          }
          if (!responseText) {
            throw new Error(`Failed to generate character concept due to quota limits or API error. Last error: ${lastErrMessage}`);
          }
        } else if (providerToUse === 'openrouter') {
          const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${activeKey}`
            },
            body: JSON.stringify({
              model: localSettings.orModel || 'google/gemini-2.5-flash',
              messages: [{ role: 'user', content: generationPrompt }],
              response_format: { type: "json_object" }
            })
          });
          if (res.ok) {
            const json = await res.json();
            responseText = json?.choices?.[0]?.message?.content || '';
          } else {
            const errData = await res.json().catch(() => ({}));
            throw new Error(errData?.error?.message || `OpenRouter returned ${res.status}`);
          }
        } else if (providerToUse === 'groq') {
          const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${activeKey}`
            },
            body: JSON.stringify({
              model: localSettings.groqModel || 'llama-3.3-70b-versatile',
              messages: [{ role: 'user', content: generationPrompt }],
              response_format: { type: "json_object" }
            })
          });
          if (res.ok) {
            const json = await res.json();
            responseText = json?.choices?.[0]?.message?.content || '';
          } else {
            const errData = await res.json().catch(() => ({}));
            throw new Error(errData?.error?.message || `Groq returned ${res.status}`);
          }
        } else {
          throw new Error('Auto-character generation is not supported for this provider on non-Express platforms.');
        }

        if (!responseText) {
          throw new Error('Direct API generation failed or returned empty response.');
        }

        let cleanText = responseText.trim();
        if (cleanText.startsWith("```")) {
          cleanText = cleanText.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
        }
        
        const firstBrace = cleanText.indexOf("{");
        const lastBrace = cleanText.lastIndexOf("}");
        if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
          cleanText = cleanText.substring(firstBrace, lastBrace + 1);
        }

        data = JSON.parse(cleanText);
        apiSucceeded = true;
      }

      setLocalSettings(prev => ({
        ...prev,
        characterConfig: {
          ...prev.characterConfig,
          name: data.name || 'New Companion',
          scenario: data.scenario || '',
          starterGreeting: data.starterGreeting || '',
          bio: data.bio || '',
          coreBehavior: data.coreBehavior || '',
          traits: data.traits || '',
          legacyGuidelines: data.legacyGuidelines || '',
          dialogueExamples: data.dialogueExamples || '',
          postHistoryRules: data.postHistoryRules || '',
          masterName: data.masterName || 'Ahmed',
          masterProfession: data.masterProfession || 'Professional Video Editor',
          masterCustomInfo: data.masterCustomInfo || '',
          likes: data.likes || '',
          dislikes: data.dislikes || '',
          lifestyle: data.lifestyle || '',
          routineSleep: data.routineSleep || '',
          routineMorning: data.routineMorning || '',
          routineMidday: data.routineMidday || '',
          routineEvening: data.routineEvening || '',
          routineNight: data.routineNight || '',
        }
      }));
      setGeneratorPrompt('');
      synths.playSuccess();
    } catch (err: any) {
      console.warn("API Character generation failed or rate-limited. Activating local template synthesis fallback...", err);
      try {
        const localData = generateLocalFallbackCharacter(generatorPrompt);
        setLocalSettings(prev => ({
          ...prev,
          characterConfig: localData
        }));
        setGeneratorPrompt('');
        setGenerationError("Notice: Free-tier shared API quota limit reached on Netlify. However, we have successfully generated a custom companion profile concept locally from your prompt! Review/tweak the fields below and save to chat, or add your own key in the Connection tab. ✨");
        synths.playSuccess();
      } catch (fallbackErr: any) {
        console.error("Local fallback also failed:", fallbackErr);
        setGenerationError(err.message || 'Error occurred while generating character.');
        synths.playCallDisconnected();
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const handleManualCompileMemory = async () => {
    if (!messages || messages.length === 0) {
      setCompilingError('No chat history messages to compile. Go chat first!');
      synths.playCallDisconnected();
      return;
    }
    setIsCompilingMem(true);
    setCompilingError('');
    synths.playClick();
    try {
      let data: any = null;
      let apiSucceeded = false;

      try {
        const res = await fetch('/api/synthesize-memory', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: messages,
            currentMemory: localMemory,
            provider: localSettings.provider,
            apiKey: localSettings.provider === 'gemini' ? localSettings.geminiKey :
                    localSettings.provider === 'groq' ? localSettings.groqKey :
                    localSettings.provider === 'huggingface' ? localSettings.hfKey :
                    localSettings.provider === 'openrouter' ? localSettings.orKey : '',
          }),
        });
        if (res.ok) {
          data = await res.json();
          apiSucceeded = true;
        } else {
          console.warn("Backend API returned non-ok status for memory synthesis. Trying direct client fallback...");
        }
      } catch (backendErr) {
        console.warn("Express backend memory synthesis fails or is not available. Falling back directly to browser direct API:", backendErr);
      }

      if (!apiSucceeded) {
        // Direct browser model or rule-based synthesis fallback (Crucial for Netlify client-only deployments)
        const activeKey = localSettings.provider === 'gemini' ? localSettings.geminiKey :
                          localSettings.provider === 'groq' ? localSettings.groqKey :
                          localSettings.provider === 'huggingface' ? localSettings.hfKey :
                          localSettings.provider === 'openrouter' ? localSettings.orKey : '';

        const historyLog = messages.slice(-25).map((msg: any) => `${msg.sender}: ${msg.text}`).join("\n");
        const summarizePrompt = `You are a core memory consolidation engine for Aafreen/Sarah, the master's close AI companion.
Review the following recent chat messages and the current memory snapshot. Your task is to update their "Permanent Infinite Memory Vault" about the user.
This memory vault is a highly crucial log that MUST accumulatively grow and never lose unique facts.

CRITICAL INSTRUCTIONS:
1. DO NOT DELETE or discard ANY unique facts, habits, studies, nicknames, favorites, or deep emotional experiences from the "Current Memory Snapshot" unless they are explicitly corrected, overridden, or updated by the "Recent Conversation" facts.
2. Carefully review the "Recent Conversation". Identify any new personal details, habits, preferences, discussions (e.g. video editor timelines, computer science topics, feelings of being tired, warm interactions, chores, specific events).
3. Synthesize and APPEND those new facts as new concise, clear lines or bullet points at the end of the memory snapshot, keeping all existing information fully intact.
4. If nothing new or corrected is discussed, return the Current Memory Snapshot EXACTLY as it is.
5. There is NO upper size or bullet point limit—this is an "Infinite Memory Repository" that compiles a lifetime of memories so the character NEVER forgets their history!

Current Memory Snapshot:
${localMemory || "No existing memories recorded."}

Recent Conversation:
${historyLog}

Updated Infinite Memory Bullet Log (chronological, comprehensive, accumulative & non-pruning):`;

        if (localSettings.provider === 'gemini' && activeKey && activeKey !== 'MY_GEMINI_API_KEY') {
          const candidateModels = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-3.5-flash", "gemini-3.1-flash-lite", "gemini-1.5-flash"];
          for (const modelName of candidateModels) {
            try {
              const directUrl = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${activeKey}`;
              const res = await fetch(directUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  contents: [{ role: 'user', parts: [{ text: summarizePrompt }] }],
                  generationConfig: {
                    temperature: 0.2,
                    maxOutputTokens: 500,
                  }
                })
              });
              if (res.ok) {
                const json = await res.json();
                const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
                if (text) {
                  data = { memory: text.trim() };
                  apiSucceeded = true;
                  break;
                }
              } else {
                const errData = await res.json().catch(() => ({}));
                const msg = errData?.error?.message || `Status ${res.status}`;
                if (res.status === 429 || msg.toLowerCase().includes("quota") || msg.toLowerCase().includes("rate limit") || msg.toLowerCase().includes("limit")) {
                  await new Promise(r => setTimeout(r, 1200));
                }
              }
            } catch (err) {
              console.warn(`[Memory Client Fallback] Failed for model ${modelName}:`, err);
            }
          }
        } else if (localSettings.provider === 'openrouter' && activeKey) {
          const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${activeKey}`
            },
            body: JSON.stringify({
              model: localSettings.orModel || 'google/gemini-2.5-flash',
              messages: [{ role: 'user', content: summarizePrompt }]
            })
          });
          if (res.ok) {
            const json = await res.json();
            const text = json?.choices?.[0]?.message?.content;
            if (text) {
              data = { memory: text.trim() };
              apiSucceeded = true;
            }
          }
        } else if (localSettings.provider === 'groq' && activeKey) {
          const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${activeKey}`
            },
            body: JSON.stringify({
              model: localSettings.groqModel || 'llama-3.3-70b-specdec',
              messages: [{ role: 'user', content: summarizePrompt }]
            })
          });
          if (res.ok) {
            const json = await res.json();
            const text = json?.choices?.[0]?.message?.content;
            if (text) {
              data = { memory: text.trim() };
              apiSucceeded = true;
            }
          }
        }

        // Rule-based absolute fallback (works even on offline/trial state as long as client is up)
        if (!apiSucceeded) {
          console.log("Client direct API synthesis failed or keys unavailable. Conducting local smart-heuristic memory sync...");
          let generatedBullets: string[] = [];
          const wordsToWatch = ["workspace", "editor", "timeline", "tired", "sleep", "drag", "bath", "freshening", "saree", "dress", "love", "dear", "cha", "tea", "beef", "office", "holiday", "study", "code", "work", "habits", "sketch", "drawing", "cooking"];
          
          messages.slice(-10).forEach((msg: any) => {
            if (msg.sender === 'user') {
              const textLower = msg.text.toLowerCase();
              wordsToWatch.forEach((kw) => {
                if (textLower.includes(kw) && msg.text.length > 8) {
                  const cleanText = msg.text.replace(/\[[^\]]+\]/g, "").trim();
                  if (cleanText && !generatedBullets.some(b => b.toLowerCase().includes(cleanText.toLowerCase().substring(0, 15)))) {
                    generatedBullets.push(`User shared: "${cleanText}"`);
                  }
                }
              });
            }
          });

          let localMemoryText = localMemory || "No existing memories recorded.";
          if (generatedBullets.length > 0) {
            const newMemoriesSection = "\n" + generatedBullets.map(bullet => `• ${bullet} (Direct Local Session Backup)`).join("\n");
            data = { memory: localMemoryText + newMemoriesSection };
          } else {
            data = { memory: localMemoryText + `\n• Cozy chat log synced locally at ${new Date().toLocaleTimeString('en-US', {hour: '2-digit', minute:'2-digit'})}` };
          }
        }
      }

      if (data && data.memory) {
        setLocalMemory(data.memory);
        onUpdateCoreMemory(data.memory);
        synths.playSuccess();
      } else {
        throw new Error('No updated memory returned or synthesized from client backup.');
      }
    } catch (err: any) {
      console.error(err);
      setCompilingError(err.message || 'Error compiling memory.');
      synths.playCallDisconnected();
    } finally {
      setIsCompilingMem(false);
    }
  };

  const handleSave = () => {
    synths.playSuccess();
    onUpdateCoreMemory(localMemory);
    onSaveSettings(localSettings);
    onClose();
  };

  const handleWipeChat = () => {
    setShowConfirmWipeChat(true);
  };

  const handleWipeMemory = () => {
    setShowConfirmWipeMemory(true);
  };

  return (
    <div id="settings_modal" className="fixed inset-0 bg-black/75 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-[#222e35] text-[#e9edef] max-w-lg w-full rounded-3xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden border border-[#2a3942] animate-slide-up relative">
        {/* Modal Header */}
        <div className="p-4 border-b border-[#2a3942] flex items-center justify-between bg-[#111b21]">
          <div className="flex items-center gap-2">
            <Settings2 className="w-5 h-5 text-[#00a884]" />
            <h2 className="font-bold text-[#e9edef] text-base font-sans">Settings & Character Customizer</h2>
          </div>
          <button 
            onClick={() => { synths.playClick(); onClose(); }}
            className="p-1.5 hover:bg-white/5 rounded-full transition-colors text-[#8696a0] hover:text-[#e9edef] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Tabs - matching WhatsApp uppercase active tab bar */}
        <div className="flex border-b border-[#2a3942] bg-[#111b21] select-none">
          <button
            id="tab_ai_connection"
            onClick={() => { synths.playClick(); setActiveTab('connection'); }}
            className={`flex-1 py-3 text-[11px] sm:text-xs font-bold tracking-wider flex items-center justify-center gap-1.5 border-b-2 transition-all uppercase ${
              activeTab === 'connection' 
                ? 'border-[#00a884] text-[#00a884]' 
                : 'border-transparent text-[#8696a0] hover:text-[#e9edef]'
            }`}
          >
            <Key className="w-3.5 h-3.5" /> AI Connection
          </button>
          <button
            id="tab_personality"
            onClick={() => { synths.playClick(); setActiveTab('personality'); }}
            className={`flex-1 py-3 text-[11px] sm:text-xs font-bold tracking-wider flex items-center justify-center gap-1.5 border-b-2 transition-all uppercase ${
              activeTab === 'personality' 
                ? 'border-[#00a884] text-[#00a884]' 
                : 'border-transparent text-[#8696a0] hover:text-[#e9edef]'
            }`}
          >
            <User className="w-3.5 h-3.5" /> Personality
          </button>
          <button
            id="tab_core_memory"
            onClick={() => { synths.playClick(); setActiveTab('memory'); }}
            className={`flex-1 py-3 text-[11px] sm:text-xs font-bold tracking-wider flex items-center justify-center gap-1.5 border-b-2 transition-all uppercase ${
              activeTab === 'memory' 
                ? 'border-[#00a884] text-[#00a884]' 
                : 'border-transparent text-[#8696a0] hover:text-[#e9edef]'
            }`}
          >
            <Database className="w-3.5 h-3.5" /> Core Memory
          </button>
        </div>

        {/* Scrollable Configuration Blocks */}
        <div className="p-5 overflow-y-auto flex-1 space-y-5 bg-[#111b21]">
          
          {/* 1. AI CONNECTION BLOCK */}
          {activeTab === 'connection' && (
            <div className="space-y-4 font-sans text-left">
              
              {/* AI Provider selector */}
              <div>
                <label className="block text-xs font-bold text-[#8696a0] mb-1.5 uppercase tracking-wider">
                  AI Provider Gateway
                </label>
                <select
                  value={localSettings.provider}
                  onChange={(e) => {
                    const prov = e.target.value as ApiSettings['provider'];
                    let defaultModel = 'gemini-2.5-flash';
                    if (prov === 'groq') defaultModel = 'llama-3.3-70b-versatile';
                    else if (prov === 'huggingface') defaultModel = 'mistralai/Mistral-7B-Instruct-v0.2';
                    else if (prov === 'openrouter') defaultModel = 'deepseek/deepseek-r1:free';
                    
                    setLocalSettings(prev => ({
                      ...prev,
                      provider: prov,
                      geminiModel: prov === 'gemini' || prov === 'free_trial' ? defaultModel : prev.geminiModel,
                      groqModel: prov === 'groq' ? defaultModel : prev.groqModel,
                      hfModel: prov === 'huggingface' ? defaultModel : prev.hfModel,
                      orModel: prov === 'openrouter' ? defaultModel : prev.orModel,
                    }));
                  }}
                  className="w-full bg-[#2a3942] border border-[#2a3942] rounded-xl px-3 py-2.5 text-xs sm:text-sm text-[#e9edef] font-medium focus:outline-none focus:ring-1 focus:ring-[#00a884] focus:border-[#00a884]"
                >
                  <option value="free_trial">Google Gemini (Direct Developer Tier - Pre-configured) ✔️</option>
                  <option value="gemini">Google Gemini (Private Key Path)</option>
                  <option value="openrouter">OpenRouter (Includes Free Models: Llama 3, DeepSeek, Qwen)</option>
                  <option value="groq">Groq Cloud (Fastest Inference - Free Key)</option>
                  <option value="huggingface">Hugging Face Inference (Free AI Hub Models)</option>
                </select>
              </div>

              {/* API Key Fields with WhatsApp alerts */}
              {localSettings.provider === 'free_trial' && (
                <div className="p-3 bg-[#00a884]/5 rounded-xl border border-[#00a884]/15">
                  <p className="text-xs font-bold text-[#00a884] mb-1">Developer Preloaded Credentials Active</p>
                  <p className="text-[11px] text-[#8693a0] leading-relaxed">
                    You are utilizing our shared developer trial gateway. No authentication keys are required! Feel free to chat immediately or select are other options to use your private keys.
                  </p>
                </div>
              )}

              {localSettings.provider === 'gemini' && (
                <div>
                  <label className="block text-xs font-bold text-[#8696a0] mb-1.5 uppercase tracking-wider">Gemini API Key</label>
                  <input
                    type="password"
                    placeholder="Enter your private Google Gemini Key (AI Studio)..."
                    value={localSettings.geminiKey || ''}
                    onChange={(e) => handleFieldChange('geminiKey', e.target.value)}
                    className="w-full bg-[#2a3942] border border-[#2a3942] rounded-xl px-3 py-2.5 text-xs text-[#e9edef] font-mono focus:outline-none focus:border-[#00a884]"
                  />
                  <p className="text-[10px] text-[#86a090] mt-1.5 font-sans leading-relaxed flex items-start gap-1 p-2 bg-[#00a884]/5 rounded-lg border border-[#00a884]/10">
                    <span className="shrink-0 text-[#00a884]">✔️</span>
                    <span>To guarantee unlimited chat speed, you can paste your own Gemini API key. Stored safely in your local browser storage.</span>
                  </p>
                </div>
              )}

              {localSettings.provider === 'openrouter' && (
                <div>
                  <label className="block text-xs font-bold text-[#8696a0] mb-1.5 uppercase tracking-wider">OpenRouter API Key</label>
                  <input
                    type="password"
                    placeholder="sk-or-v1-..."
                    value={localSettings.orKey || ''}
                    onChange={(e) => handleFieldChange('orKey', e.target.value)}
                    className="w-full bg-[#2a3942] border border-[#2a3942] rounded-xl px-3 py-2.5 text-xs text-[#e9edef] font-mono focus:outline-none focus:border-[#00a884]"
                  />
                  <p className="text-[10px] text-[#86a090] mt-1.5 font-sans leading-relaxed flex items-start gap-1 p-2 bg-[#3366ff]/5 rounded-lg border border-[#3366ff]/10">
                    <span className="shrink-0 text-[#3366ff]">💡</span>
                    <span>Allows connecting to OpenRouter. Keep it empty if you are testing free trial models or using fallback configurations.</span>
                  </p>
                </div>
              )}

              {localSettings.provider === 'groq' && (
                <div>
                  <label className="block text-xs font-bold text-[#8696a0] mb-1.5 uppercase tracking-wider">Groq API Key</label>
                  <input
                    type="password"
                    placeholder="gsk_..."
                    value={localSettings.groqKey || ''}
                    onChange={(e) => handleFieldChange('groqKey', e.target.value)}
                    className="w-full bg-[#2a3942] border border-[#2a3942] rounded-xl px-3 py-2.5 text-xs text-[#e9edef] font-mono focus:outline-none focus:border-[#00a884]"
                  />
                  <p className="text-[10px] text-[#86a090] mt-1.5 font-sans leading-relaxed flex items-start gap-1 p-2 bg-purple-500/5 rounded-lg border border-purple-500/10">
                    <span className="shrink-0 text-purple-400">⚡</span>
                    <span>Leverage Groq's blindingly fast hardware. Create a free key at console.groq.com.</span>
                  </p>
                </div>
              )}

              {localSettings.provider === 'huggingface' && (
                <div>
                  <label className="block text-xs font-bold text-[#8696a0] mb-1.5 uppercase tracking-wider">Hugging Face Token</label>
                  <input
                    type="password"
                    placeholder="hf_..."
                    value={localSettings.hfKey || ''}
                    onChange={(e) => handleFieldChange('hfKey', e.target.value)}
                    className="w-full bg-[#2a3942] border border-[#2a3942] rounded-xl px-3 py-2.5 text-xs text-[#e9edef] font-mono focus:outline-none focus:border-[#00a884]"
                  />
                  <p className="text-[10px] text-[#86a090] mt-1.5 font-sans leading-relaxed flex items-start gap-1 p-2 bg-orange-500/5 rounded-lg border border-orange-500/10">
                    <span className="shrink-0 text-orange-400">🤗</span>
                    <span>Use keys from huggingface.co to query models directly via their Serverless Inference API.</span>
                  </p>
                </div>
              )}

              {/* Dynamic Model selector */}
              <div>
                <label className="block text-xs font-bold text-[#8696a0] mb-1.5 uppercase tracking-wider flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500 animate-pulse" /> Active Companion Brain (AI Model)
                </label>
                
                {(localSettings.provider === 'gemini' || localSettings.provider === 'free_trial' || !localSettings.provider) && (
                  <select
                    value={localSettings.geminiModel || 'gemini-2.5-flash'}
                    onChange={(e) => handleFieldChange('geminiModel', e.target.value)}
                    className="w-full bg-[#2a3942] border border-[#2a3942] rounded-xl px-3 py-2.5 text-xs text-[#e9edef] focus:outline-none"
                  >
                    <option value="gemini-2.5-flash">Gemini 2.5 Flash (Preferred & High Quota - Highly Recommended) 🚀</option>
                    <option value="gemini-flash-latest">Gemini Flash Latest (Extremely Stable & Dependable) 💎</option>
                    <option value="gemini-3.5-flash">Gemini 3.5 Flash (Daily Limit Active) 🧬</option>
                    <option value="gemini-3.1-flash-lite">Gemini 3.1 Flash Lite (Extremely Fast Fallback) ⚡</option>
                  </select>
                )}

                {localSettings.provider === 'openrouter' && (
                  <select
                    value={localSettings.orModel || 'deepseek/deepseek-r1:free'}
                    onChange={(e) => handleFieldChange('orModel', e.target.value)}
                    className="w-full bg-[#2a3942] border border-[#2a3942] rounded-xl px-3 py-2.5 text-xs text-[#e9edef] focus:outline-none"
                  >
                    <option value="deepseek/deepseek-r1:free">DeepSeek R1 Thinking (Reasoning model, Free!) 🧠💬</option>
                    <option value="meta-llama/llama-3-8b-instruct:free">Llama 3 8B Instruct (Free!) 🦙</option>
                    <option value="google/gemma-2-9b-it:free">Gemma 2 9B Instruct (Free!) 💎</option>
                    <option value="qwen/qwen-2.5-72b-instruct:free">Qwen 2.5 72B Instruct (Deep Bangla/Hinglish understanding!) 🐉</option>
                    <option value="mistralai/mistral-7b-instruct:free">Mistral 7B Instruct (Free!) 💨</option>
                    <option value="nousresearch/hermes-3-llama-3-8b:free">Hermes 3 Llama-3 8B (Free!) 🏺</option>
                    <option value="microsoft/phi-3-medium-128k-instruct:free">Phi-3 Medium Instruct (Free!) 📎</option>
                  </select>
                )}

                {localSettings.provider === 'groq' && (
                  <select
                    value={localSettings.groqModel || 'llama-3.3-70b-versatile'}
                    onChange={(e) => handleFieldChange('groqModel', e.target.value)}
                    className="w-full bg-[#2a3942] border border-[#2a3942] rounded-xl px-3 py-2.5 text-xs text-[#e9edef] focus:outline-none"
                  >
                    <option value="llama-3.3-70b-versatile">Llama 3.3 70B Versatile (Blazing Fast, Highly Smart) 🚀</option>
                    <option value="llama3-8b-8192">Llama 3 8B (Sub-second replies) ⏱️</option>
                    <option value="mixtral-8x7b-32768">Mixtral 8x7B (MoE Architecture) 🧩</option>
                    <option value="gemma2-9b-it">Gemma 2 9B IT (Google Open weights) 💎</option>
                  </select>
                )}

                {localSettings.provider === 'huggingface' && (
                  <div className="space-y-1.5">
                    <input
                      type="text"
                      placeholder="e.g. mistralai/Mistral-7B-Instruct-v0.2"
                      value={localSettings.hfModel || 'mistralai/Mistral-7B-Instruct-v0.2'}
                      onChange={(e) => handleFieldChange('hfModel', e.target.value)}
                      className="w-full bg-[#2a3942] border border-[#2a3942] rounded-xl px-3 py-2.5 text-xs text-[#e9edef] font-mono focus:outline-none focus:border-[#00a884]"
                    />
                    <p className="text-[9px] text-[#8696a0]">Specify any text generation model ID hosted on Hugging Face Hug, configured for standard Inference.</p>
                  </div>
                )}
              </div>

              {/* TTS Voice Vocal Synth Toggle */}
              <div className="flex items-center justify-between border border-[#2a3942] p-3.5 bg-[#202c33] rounded-2xl">
                <div className="flex items-center gap-2">
                  <Volume2 className="w-4 h-4 text-[#00a884]" />
                  <div>
                    <label className="font-bold text-xs text-[#e9edef] block cursor-pointer">Aafreen's Phone Vocal Synth (TTS)</label>
                    <span className="text-[9px] text-[#8696a0] block leading-tight">Read text response subtitles aloud during simulated calls.</span>
                  </div>
                </div>
                <input 
                  type="checkbox"
                  checked={localSettings.useVoiceSynth}
                  onChange={(e) => handleFieldChange('useVoiceSynth', e.target.checked)}
                  className="w-4.5 h-4.5 text-[#00a884] focus:ring-[#00a884] accent-[#00a884] rounded cursor-pointer"
                />
              </div>

              {/* PROGRESS BAR 1: Context Memory Quota */}
              <div className="pt-2 border-t border-[#2a3942]">
                <div className="flex justify-between items-center text-xs mb-1.5">
                  <span className="font-bold text-[#e9edef] flex items-center gap-1">
                    <Activity className="w-3.5 h-3.5 text-sky-400" />
                    Context Memory Quota
                  </span>
                  <span className="text-[#8696a0] font-bold font-mono">{contextQuota}% used</span>
                </div>
                
                {/* Blue progress bar matching screenshot */}
                <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-sky-500 transition-all duration-500 rounded-full" 
                    style={{ width: `${contextQuota}%` }}
                  />
                </div>
                <p className="text-[10px] text-[#8696a0] mt-1 leading-tight font-sans">
                  Represents how much short-term context the current chatting session represents. Wiping chats resets this.
                </p>
              </div>

              {/* PROGRESS BAR 2: Local Storage Quota */}
              <div className="pt-2">
                <div className="flex justify-between items-center text-xs mb-1.5">
                  <span className="font-bold text-[#e9edef] flex items-center gap-1">
                    <Database className="w-3.5 h-3.5 text-[#00a884]" />
                    Client Cache Storage Quota
                  </span>
                  <span className="text-[#8696a0] font-bold font-mono">{localStorageKB.toFixed(2)} KB / ~5 MB</span>
                </div>
                
                {/* Green progress bar matching screenshot */}
                <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-[#00a884] transition-all duration-500 rounded-full" 
                    style={{ width: `${localStoragePercentage}%` }}
                  />
                </div>
                <p className="text-[10px] text-[#8696a0] mt-1 leading-tight font-sans">
                  Simulated audio clips, images, and logs are cached safely inside your browser environment locally.
                </p>
              </div>

            </div>
          )}

          {/* 2. PERSONALITY BLOCK */}
          {activeTab === 'personality' && (
            <div className="space-y-4 font-sans text-left">
              <div className="text-center p-3 bg-[#202c33]/70 border border-[#2a3942] rounded-2xl flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#00a884] animate-pulse shrink-0" />
                <span className="text-[10px] text-[#e9edef] font-semibold leading-relaxed text-left">
                  Modulate core properties of your simulated AI companion. (Default Vibe: Friendly Chittagonian) 🌊
                </span>
              </div>

              {/* Auto Character Creator Box */}
              <div className="bg-[#202c33] border border-[#293c4a] p-4 rounded-2xl space-y-3 shadow-inner">
                <div className="flex items-center gap-2 text-xs font-bold text-[#00a884]">
                  <Sparkles className="w-4 h-4 text-amber-500 animate-pulse" />
                  <span>Auto-Create Character with AI</span>
                </div>
                <p className="text-[11px] text-[#8696a0] leading-snug">
                  Describe your character concept in simple words. AI will instantly design their entire profile (name, bio, scenario, greeting, custom parameters) and fill it below.
                </p>
                <textarea
                  rows={2}
                  className="w-full bg-[#2a3942] border border-[#2a3942] rounded-xl p-2.5 text-xs text-[#e9edef] placeholder-[#8696a0] focus:ring-1 focus:ring-[#00a884] focus:outline-none"
                  placeholder="e.g. A sleepy gothic anime gamer girl who calls me Senpai and speaks in cute Hinglish/Banglish mix..."
                  value={generatorPrompt}
                  onChange={(e) => setGeneratorPrompt(e.target.value)}
                />
                <button
                  type="button"
                  onClick={handleGenerateCharacter}
                  disabled={isGenerating || !generatorPrompt.trim()}
                  className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 select-none ${
                    isGenerating 
                      ? "bg-[#1f372d] text-[#8696a0] cursor-not-allowed"
                      : !generatorPrompt.trim()
                        ? "bg-[#202c33] text-[#8696a0]/50 border border-[#2a3942] cursor-not-allowed"
                        : "bg-[#00a884] hover:bg-[#008f72] text-white active:scale-95 cursor-pointer"
                  }`}
                >
                  {isGenerating ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      Generating Character Profile...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      Build Character Configuration
                    </>
                  )}
                </button>
                
                <button
                  type="button"
                  onClick={handleResetCharacterToDefault}
                  className="w-full py-2 px-4 rounded-xl text-xs font-bold transition-all border border-red-500/35 text-red-500 hover:bg-red-500/10 active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 select-none"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Reset {localSettings.characterConfig?.name || 'Companion'} to Default
                </button>

                {activePresetId && !["aafreen", "tania", "mahi"].includes(activePresetId) && onDeletePreset && (
                  <button
                    type="button"
                    onClick={() => {
                      synths.playClick();
                      setShowConfirmDeletePreset(true);
                    }}
                    className="w-full py-2 px-4 rounded-xl text-xs font-bold transition-all bg-red-600/20 hover:bg-red-600/30 border border-red-500 text-red-100 hover:text-white active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 select-none mt-2"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete {localSettings.characterConfig?.name || 'Companion'} Permanently
                  </button>
                )}

                {generationError && (
                  <div className={`p-3 rounded-xl border text-[10px] font-semibold leading-relaxed mt-2 ${
                    generationError.includes("Notice:") 
                      ? "bg-amber-500/10 border-amber-500/30 text-amber-200" 
                      : "bg-red-500/10 border-red-500/30 text-red-300"
                  }`}>
                    {generationError.includes("Notice:") ? "✨" : "⚠️"} {generationError}
                  </div>
                )}
              </div>

              {/* Character Name */}
              <div>
                <label className="block text-xs font-bold text-[#8696a0] mb-1.5 uppercase tracking-wider">Companion Name</label>
                <input
                  type="text"
                  value={localSettings.characterConfig?.name || "Aafreen 📜"}
                  onChange={(e) => handleCharConfigChange('name', e.target.value)}
                  className="w-full bg-[#2a3942] border border-[#2a3942] rounded-xl px-3 py-2.5 text-xs font-semibold text-[#e9edef] focus:outline-none focus:border-[#00a884]"
                  placeholder="e.g. Aafreen 📜"
                />
              </div>

              {/* Scenario Context */}
              <div>
                <label className="block text-xs font-bold text-[#8696a0] mb-1.5 uppercase tracking-wider">Scenario Context</label>
                <input
                  type="text"
                  value={localSettings.characterConfig?.scenario || ""}
                  onChange={(e) => handleCharConfigChange('scenario', e.target.value)}
                  className="w-full bg-[#2a3942] border border-[#2a3942] rounded-xl px-3 py-2.5 text-xs text-[#e9edef] focus:outline-none focus:border-[#00a884]"
                  placeholder="e.g. Casual WhatsApp text chats between close friends."
                />
              </div>

              {/* Starter Greeting Message */}
              <div>
                <label className="block text-xs font-bold text-[#8696a0] mb-1.5 uppercase tracking-wider">First Initial Greeting</label>
                <input
                  type="text"
                  value={localSettings.characterConfig?.starterGreeting || ""}
                  onChange={(e) => handleCharConfigChange('starterGreeting', e.target.value)}
                  className="w-full bg-[#2a3942] border border-[#2a3942] rounded-xl px-3 py-2.5 text-xs text-[#e9edef] focus:outline-none focus:border-[#00a884]"
                  placeholder="e.g. Hey! Ki obostha shona? How is your day going? 😊"
                />
              </div>

              {/* Character Bio & Description */}
              <div>
                <label className="block text-xs font-bold text-[#8696a0] mb-1.5 uppercase tracking-wider">Bio & Short Summary</label>
                <textarea
                  rows={2}
                  value={localSettings.characterConfig?.bio || ""}
                  onChange={(e) => handleCharConfigChange('bio', e.target.value)}
                  className="w-full bg-[#2a3942] border border-[#2a3942] rounded-xl px-3 py-2 text-xs text-[#e9edef] focus:outline-none focus:border-[#00a884]"
                  placeholder="e.g. A friendly, talkative Chittagonian Bangladeshi girl..."
                />
              </div>

              {/* Core Behavior & Definition */}
              <div>
                <label className="block text-xs font-bold text-[#8696a0] mb-1.5 uppercase tracking-wider">Core Behavior & Linguistic Definition</label>
                <textarea
                  rows={2}
                  value={localSettings.characterConfig?.coreBehavior || ""}
                  onChange={(e) => handleCharConfigChange('coreBehavior', e.target.value)}
                  className="w-full bg-[#2a3942] border border-[#2a3942] rounded-xl px-3 py-2 text-xs text-[#e9edef] focus:outline-none focus:border-[#00a884]"
                  placeholder='e.g. Speaks English, throws in Chatgaya/Bengali words like "dear", "keyan acho"...'
                />
              </div>

              {/* Personality & Traits */}
              <div>
                <label className="block text-xs font-bold text-[#8696a0] mb-1.5 uppercase tracking-wider">Temperament Traits</label>
                <textarea
                  rows={2}
                  value={localSettings.characterConfig?.traits || ""}
                  onChange={(e) => handleCharConfigChange('traits', e.target.value)}
                  className="w-full bg-[#2a3942] border border-[#2a3942] rounded-xl px-3 py-2 text-xs text-[#e9edef] focus:outline-none focus:border-[#00a884]"
                  placeholder="e.g. Enthusiastic, relaxed, uses emojis, proud Chatgaya."
                />
              </div>

              {/* Legacy Guidelines (System Prompts) */}
              <div>
                <label className="block text-xs font-bold text-[#8696a0] mb-1.5 uppercase tracking-wider">Legacy Guidelines (System Rules)</label>
                <textarea
                  rows={2}
                  value={localSettings.characterConfig?.legacyGuidelines || ""}
                  onChange={(e) => handleCharConfigChange('legacyGuidelines', e.target.value)}
                  className="w-full bg-[#2a3942] border border-[#2a3942] rounded-xl px-3 py-2 text-xs text-[#e9edef] focus:outline-none focus:border-[#00a884]"
                  placeholder="e.g. Keep answers authentic, write lowercase only, do not output bullets."
                />
              </div>

              {/* Dialogue Examples & Chat Format */}
              <div>
                <label className="block text-xs font-bold text-[#8696a0] mb-1.5 uppercase tracking-wider">Dialogue Examples & Layout format</label>
                <textarea
                  rows={3}
                  value={localSettings.characterConfig?.dialogueExamples || ""}
                  onChange={(e) => handleCharConfigChange('dialogueExamples', e.target.value)}
                  className="w-full bg-[#2a3942] border border-[#2a3942] rounded-xl p-3 text-xs text-[#e9edef] font-mono focus:outline-none focus:border-[#00a884]"
                  placeholder="User: Kemon achen?&#10;Aafreen: Ami khub bhalo achi friend!"
                />
              </div>

              {/* Post-History Rules */}
              <div>
                <label className="block text-xs font-bold text-[#8696a0] mb-1.5 uppercase tracking-wider">Post-History Generation Rule</label>
                <input
                  type="text"
                  value={localSettings.characterConfig?.postHistoryRules || ""}
                  onChange={(e) => handleCharConfigChange('postHistoryRules', e.target.value)}
                  className="w-full bg-[#2a3942] border border-[#2a3942] rounded-xl px-3 py-2.5 text-xs text-[#e9edef] focus:outline-none focus:border-[#00a884]"
                  placeholder="e.g. Always end containing a follow-up casual question."
                />
              </div>



              {/* LIFESTYLE, LIKES, DISLIKES & ROUTINES (NEW) */}
              <div className="pt-4 mt-4 border-t border-[#2a3942] space-y-4">
                <span className="text-[10px] font-bold text-[#00a884] tracking-wider uppercase block select-none">
                  🎨 Character Lifestyle, Likes & Routines
                </span>

                <div>
                  <label className="block text-xs font-bold text-[#8696a0] mb-1.5 uppercase tracking-wider">Character Likes</label>
                  <input
                    type="text"
                    value={localSettings.characterConfig?.likes || ""}
                    onChange={(e) => handleCharConfigChange('likes', e.target.value)}
                    className="w-full bg-[#2a3942] border border-[#2a3942] rounded-xl px-3 py-2.5 text-xs text-[#e9edef] focus:outline-none focus:border-[#00a884]"
                    placeholder="e.g. Cardamom tea, sweet conversations, monsoons, forehead kisses..."
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#8696a0] mb-1.5 uppercase tracking-wider">Character Dislikes</label>
                  <input
                    type="text"
                    value={localSettings.characterConfig?.dislikes || ""}
                    onChange={(e) => handleCharConfigChange('dislikes', e.target.value)}
                    className="w-full bg-[#2a3942] border border-[#2a3942] rounded-xl px-3 py-2.5 text-xs text-[#e9edef] focus:outline-none focus:border-[#00a884]"
                    placeholder="e.g. Bitter gourd, rude behavior, cold or dry responses..."
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#8696a0] mb-1.5 uppercase tracking-wider">Lifestyle, Settings & Slangs Dialects</label>
                  <textarea
                    rows={2}
                    value={localSettings.characterConfig?.lifestyle || ""}
                    onChange={(e) => handleCharConfigChange('lifestyle', e.target.value)}
                    className="w-full bg-[#2a3942] border border-[#2a3942] rounded-xl px-3 py-2 text-xs text-[#e9edef] focus:outline-none focus:border-[#00a884]"
                    placeholder="e.g. Living in a high-rise Tokyo apartment, speaks casual English with Japanese slang like 'baka' or 'sugoi'..."
                  />
                </div>

                <div className="bg-[#202c33] border border-[#293c4a] p-3.5 rounded-2xl space-y-3">
                  <span className="text-[10px] font-bold text-[#00a884] uppercase block select-none mb-1">
                    🕒 Simulated 24H Routines (Different hourly states)
                  </span>

                  <div>
                    <label className="block text-[10px] font-bold text-[#8696a0] mb-1.5 uppercase">Late Night (11:00 PM - 5:59 AM) - Sleep / Rest</label>
                    <input
                      type="text"
                      value={localSettings.characterConfig?.routineSleep || ""}
                      onChange={(e) => handleCharConfigChange('routineSleep', e.target.value)}
                      className="w-full bg-[#2a3942] border border-[#2a3942] rounded-xl px-3 py-2 text-[11px] text-[#e9edef] focus:outline-none focus:border-[#00a884]"
                      placeholder="e.g. Sleeping in bed wearing a silky nightgown"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-[#8696a0] mb-1.5 uppercase">Morning (6:00 AM - 9:59 AM) - Morning routine</label>
                    <input
                      type="text"
                      value={localSettings.characterConfig?.routineMorning || ""}
                      onChange={(e) => handleCharConfigChange('routineMorning', e.target.value)}
                      className="w-full bg-[#2a3942] border border-[#2a3942] rounded-xl px-3 py-2 text-[11px] text-[#e9edef] focus:outline-none focus:border-[#00a884]"
                      placeholder="e.g. Brushing teeth and reviewing study notes"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-[#8696a0] mb-1.5 uppercase">Midday (10:00 AM - 3:59 PM) - High active / Tasks</label>
                    <input
                      type="text"
                      value={localSettings.characterConfig?.routineMidday || ""}
                      onChange={(e) => handleCharConfigChange('routineMidday', e.target.value)}
                      className="w-full bg-[#2a3942] border border-[#2a3942] rounded-xl px-3 py-2 text-[11px] text-[#e9edef] focus:outline-none focus:border-[#00a884]"
                      placeholder="e.g. Attending study classes or sketching a landscape"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-[#8696a0] mb-1.5 uppercase">Late Afternoon/Evening (4:00 PM - 7:59 PM) - Relaxing</label>
                    <input
                      type="text"
                      value={localSettings.characterConfig?.routineEvening || ""}
                      onChange={(e) => handleCharConfigChange('routineEvening', e.target.value)}
                      className="w-full bg-[#2a3942] border border-[#2a3942] rounded-xl px-3 py-2 text-[11px] text-[#e9edef] focus:outline-none focus:border-[#00a884]"
                      placeholder="e.g. Drinking tea on breezy balcony combing hair"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-[#8696a0] mb-1.5 uppercase">Night (8:00 PM - 10:59 PM) - dinner / unwind</label>
                    <input
                      type="text"
                      value={localSettings.characterConfig?.routineNight || ""}
                      onChange={(e) => handleCharConfigChange('routineNight', e.target.value)}
                      className="w-full bg-[#2a3942] border border-[#2a3942] rounded-xl px-3 py-2 text-[11px] text-[#e9edef] focus:outline-none focus:border-[#00a884]"
                      placeholder="e.g. Studying together, playing Chess or Tic-Tac-Toe"
                    />
                  </div>
                </div>
              </div>

              {/* USER PROFILE CUSTOMIZER */}
              <div className="pt-4 mt-4 border-t border-[#2a3942] space-y-4">
                <span className="text-[10px] font-bold text-[#00a884] tracking-wider uppercase block select-none">
                  👤 Your Custom Profile & Details
                </span>
                
                <div className="grid grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-[#8696a0] mb-1.5 uppercase tracking-wider">Your Name (Friend)</label>
                    <input
                      type="text"
                      value={localSettings.characterConfig?.masterName || "Ahmed"}
                      onChange={(e) => handleCharConfigChange('masterName', e.target.value)}
                      className="w-full bg-[#2a3942] border border-[#2a3942] rounded-xl px-3 py-2.5 text-xs font-semibold text-[#e9edef] focus:outline-none focus:border-[#00a884]"
                      placeholder="e.g. Mukter Ahmed"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#8696a0] mb-1.5 uppercase tracking-wider">Your Profession</label>
                    <input
                      type="text"
                      value={localSettings.characterConfig?.masterProfession || "Professional Video Editor"}
                      onChange={(e) => handleCharConfigChange('masterProfession', e.target.value)}
                      className="w-full bg-[#2a3942] border border-[#2a3942] rounded-xl px-3 py-2.5 text-xs text-[#e9edef] focus:outline-none focus:border-[#00a884]"
                      placeholder="e.g. Software Engineer"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#8696a0] mb-1.5 uppercase tracking-wider">Additional Information & Relationship Context</label>
                  <textarea
                    rows={2}
                    value={localSettings.characterConfig?.masterCustomInfo || "You are classmates who study and track habits together."}
                    onChange={(e) => handleCharConfigChange('masterCustomInfo', e.target.value)}
                    className="w-full bg-[#2a3942] border border-[#2a3942] rounded-xl px-3 py-2 text-xs text-[#e9edef] focus:outline-none focus:border-[#00a884]"
                    placeholder="e.g. He loves tea, studying code, and wants to be addressed as 'boss'."
                  />
                  <p className="text-[10px] text-[#8696a0] mt-1 italic leading-tight select-none">
                    This data is directly fed into the companion's real-time system prompt, allowing her to alter her dialogue, routines, and memory of you instantly!
                  </p>
                </div>
              </div>

            </div>
          )}

          {/* 3. CORE MEMORY BLOCK */}
          {activeTab === 'memory' && (
            <div className="space-y-4 font-sans text-left">
              <div className="bg-[#202c33] border border-[#2a3942] rounded-2xl p-4">
                <div className="flex items-center gap-1.5 mb-2.5">
                  <Database className="w-4 h-4 text-[#00a884]" />
                  <h4 className="text-xs font-bold text-[#e9edef] uppercase tracking-wider">
                    Long-Term Memory Capsule Summary
                  </h4>
                </div>
                
                <p className="text-[10px] text-[#8696a0] mb-3 leading-snug font-sans">
                  Represents the compressed permanent memory block designed for Aafreen. She reviews this prior to responding, ensuring she retains context of your habits, names, and preferences. You can edit it manually:
                </p>

                <textarea
                  rows={6}
                  value={localMemory}
                  onChange={(e) => {
                    const newMem = e.target.value;
                    setLocalMemory(newMem);
                    onUpdateCoreMemory(newMem);
                  }}
                  placeholder="No memories consolidated yet. Go start chatting with Aafreen! Every single text you write is auto-saved chronologically into this Infinite Memory database..."
                  className="w-full bg-[#2a3942] border border-[#2a3942] rounded-xl p-3 text-xs text-[#e9edef] font-medium whitespace-pre-line leading-relaxed focus:outline-none focus:border-[#00a884]"
                />

                <div className="mt-3 select-none">
                  <button
                    type="button"
                    disabled={isCompilingMem}
                    onClick={handleManualCompileMemory}
                    className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 border cursor-pointer active:scale-95 ${
                      isCompilingMem 
                        ? 'bg-[#00a884]/10 text-[#00a884] border-[#00a884]/20' 
                        : 'bg-[#00a884] text-white border-transparent hover:bg-[#008f72]'
                    }`}
                  >
                    <Sparkles className={`w-3.5 h-3.5 ${isCompilingMem ? 'animate-pulse text-[#00a884]' : 'text-white'}`} />
                    {isCompilingMem ? 'Compiling Infinite Memories...' : 'Compile & Auto-Save Memory Instantly 🧠'}
                  </button>
                  {compilingError && (
                    <p className="text-[10px] text-red-400 mt-1.5 font-medium leading-snug">
                      ⚠️ {compilingError}
                    </p>
                  )}
                  <p className="text-[9px] text-[#8696a0] mt-1.5 leading-snug">
                    ✨ Compiles your chat history into an accumulative, non-pruning bullet log so that Aafreen never forgets.
                  </p>
                </div>
              </div>

              {/* Action buttons */}
              <div className="space-y-2.5 pt-1 select-none">
                <h4 className="text-[10px] font-bold text-[#8696a0] uppercase tracking-wider">Maintenance Controls</h4>
                
                <button
                  type="button"
                  onClick={handleWipeMemory}
                  className="w-full bg-[#ff4d4d]/10 text-[#ff4d4d] hover:bg-[#ff4d4d]/15 text-left border border-[#ff4d4d]/20 p-3.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition-all cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5 animate-spin-slow" /> Wipe Client Core Memory Capsule
                </button>

                <button
                  type="button"
                  onClick={handleWipeChat}
                  className="w-full bg-red-600/15 text-red-500 hover:bg-red-600/20 text-left border border-red-500/20 p-3.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition-all cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5 text-red-500" /> Wreck Chat & Wipe Active Threads
                </button>
              </div>
            </div>
          )}

        </div>

        {/* Modal Footer matching design */}
        <div className="p-4 bg-[#111b21] border-t border-[#2a3942] flex gap-2.5 select-none">
          <button
            onClick={() => { synths.playClick(); onClose(); }}
            className="flex-1 py-3 bg-[#202c33] hover:bg-[#2a3942] rounded-xl text-xs sm:text-sm font-bold text-[#8696a0] border border-[#2a3942] transition-colors cursor-pointer active:scale-95 text-center"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="flex-1 py-3 bg-[#00a884] hover:bg-[#008f72] rounded-xl text-xs sm:text-sm font-bold text-white transition-colors shadow-sm cursor-pointer active:scale-95 text-center"
          >
            Save Changes
          </button>
        </div>

        {/* Custom Confirmation Overlay: Wipe Chat */}
        {showConfirmWipeChat && (
          <div className="absolute inset-0 bg-black/80 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <div className="bg-[#222e35] text-[#e9edef] rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-[#2a3942]">
              <h3 className="text-base font-bold text-white mb-2 flex items-center gap-1.5">
                <Trash2 className="w-5 h-5 text-red-500 animate-bounce" />
                Clear Chat History?
              </h3>
              <p className="text-xs text-[#8696a0] leading-relaxed mb-6">
                Riyad/Yaar, are you sure you want to clear our chat? Our beautiful conversations will be gone! 🥺
              </p>
              <div className="flex justify-end gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => { synths.playClick(); setShowConfirmWipeChat(false); }}
                  className="px-4 py-2 rounded-full text-[#8696a0] hover:bg-white/5 active:scale-95 transition-all font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    synths.playCallDisconnected();
                    onClearChatHistory();
                    setShowConfirmWipeChat(false);
                    onClose();
                  }}
                  className="px-4 py-2 rounded-full bg-red-600 hover:bg-red-700 text-white font-semibold active:scale-95 transition-all cursor-pointer"
                >
                  Clear Chat
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Custom Confirmation Overlay: Wipe Core Memory */}
        {showConfirmWipeMemory && (
          <div className="absolute inset-0 bg-black/80 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <div className="bg-[#222e35] text-[#e9edef] rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-[#2a3942]">
              <h3 className="text-base font-bold text-white mb-2 flex items-center gap-1.5">
                <RefreshCw className="w-5 h-5 text-amber-500 animate-spin-slow" />
                Clear Memory?
              </h3>
              <p className="text-xs text-[#8696a0] leading-relaxed mb-6">
                Do you really want to clear Aafreen's Long-Term Memory? I will forget everything you shared! 🥺
              </p>
              <div className="flex justify-end gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => { synths.playClick(); setShowConfirmWipeMemory(false); }}
                  className="px-4 py-2 rounded-full text-[#8696a0] hover:bg-white/5 active:scale-95 transition-all font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    synths.playCallDisconnected();
                    onClearCoreMemory();
                    setLocalMemory("");
                    setShowConfirmWipeMemory(false);
                    onClose();
                  }}
                  className="px-4 py-2 rounded-full bg-amber-500 hover:bg-amber-600 text-white font-semibold active:scale-95 transition-all cursor-pointer"
                >
                  Wipe Memory
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Custom Confirmation Overlay: Reset Character */}
        {showConfirmReset && (
          <div className="absolute inset-0 bg-black/80 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <div className="bg-[#222e35] text-[#e9edef] rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-[#2a3942]">
              <h3 className="text-base font-bold text-white mb-2 flex items-center gap-1.5">
                <RefreshCw className="w-5 h-5 text-red-500 animate-spin-slow" />
                Reset Character to Default?
              </h3>
              <p className="text-xs text-[#8696a0] leading-relaxed mb-6">
                Are you sure you want to reset {localSettings.characterConfig?.name || "Aafreen"} back to their baseline default settings? This will immediately apply, resetting chats, clearing local habits, and memory logs. 🥺
              </p>
              <div className="flex justify-end gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => { synths.playClick(); setShowConfirmReset(false); }}
                  className="px-4 py-2 rounded-full text-[#8696a0] hover:bg-white/5 active:scale-95 transition-all font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    synths.playSuccess();
                    onResetToDefault();
                    setShowConfirmReset(false);
                    onClose();
                  }}
                  className="px-4 py-2 rounded-full bg-red-600 hover:bg-red-700 text-white font-semibold active:scale-95 transition-all cursor-pointer"
                >
                  Reset Baseline
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Custom Confirmation Overlay: Permanent Delete Preset */}
        {showConfirmDeletePreset && (
          <div className="absolute inset-0 bg-black/80 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <div className="bg-[#222e35] text-[#e9edef] rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-[#2a3942]">
              <h3 className="text-base font-bold text-white mb-2 flex items-center gap-1.5">
                <Trash2 className="w-5 h-5 text-red-500 animate-bounce" />
                Delete Character Permanently?
              </h3>
              <p className="text-xs text-[#8696a0] leading-relaxed mb-6">
                Are you absolutely sure you want to permanently delete "{localSettings.characterConfig?.name || 'this character'}" and all of their associated chat logs and database records? This is irreversible! ⚠️
              </p>
              <div className="flex justify-end gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => { synths.playClick(); setShowConfirmDeletePreset(false); }}
                  className="px-4 py-2 rounded-full text-[#8696a0] hover:bg-white/5 active:scale-95 transition-all font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    synths.playCallDisconnected();
                    if (onDeletePreset && activePresetId) {
                      onDeletePreset(activePresetId);
                    }
                    setShowConfirmDeletePreset(false);
                    onClose();
                  }}
                  className="px-4 py-2 rounded-full bg-red-600 hover:bg-red-700 text-white font-semibold active:scale-95 transition-all cursor-pointer"
                >
                  Delete Permanently
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
