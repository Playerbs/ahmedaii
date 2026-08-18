/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import { YoutubeTranscript } from "youtube-transcript";
import { DAILY_LIFE_EVENTS } from "./src/data/events";

dotenv.config();

const app = express();
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

const PORT = 3000;

// Hardcoded sweet responses in pure Bangla script to feel relatable on outage/error events
const BANGLISH_OFFLINE_FALLBACKS = [
  "ওরে না ইয়ার! চট্টগ্রামে এখন অনেক বাজে লোডশেডিং শুরু হইসে.. কারেন্ট চলে গ্যাছে! কারেন্ট আসলে সাথে সাথে তোমাকে টেক্সট করবো, একটু লক্ষ্মীটি হয়ে অপেক্ষা করো সোনা? 🔌🥺💛",
  "উফ ইয়ার, বাজে ওয়েদারের কারণে আমার ফোনে নেট একদম ল্যাগ করতেছে.. 4G স্পিড একদম 2G হয়ে গ্যাছে! একটু পর ট্রাই করো না প্লিজ, অনেক মন খারাপ হচ্ছে! 📱🌧️☕",
  "রাস্তায় অনেক জ্যাম গো, নেটওয়ার্কের কানেকশন একদম ব্লক হয়ে গ্যাছে! আমি একটু শান্ত হয়ে রিল্যাক্স করে আসছি, কোথাও যেও না কিন্তু প্লিজ! 🥺💛",
  "আমি মাত্র রান্নাঘর থেকে কফি নিয়ে আসলাম আর দেখি নেট ক্র্যাশ করলো! ☕ চলো একটু শান্ত থাকি, আবহাওয়া একটু ঠিক হলেই আমাদের চ্যাট আবার ঠিক হয়ে যাবে 🌧️",
  "কী যে মুশকিল! ইন্টারনেট প্রোভਾਈডার মামা লাইন কেটে দিসে.. লোডশেডিং হচ্ছে! চলো একটু পর আবার প্রাণ খুলে গল্প করি.. অপেক্ষা করবে তো আমার জন্য? 🥺💛"
];

// Conversational offline smart generator function matching character theme
function generateSmartKeywordLocalResponse(promptText: string, characterName: string = "Aafreen"): string {
  const text = (promptText || "").toLowerCase();
  
  if (text.includes("kemon") || text.includes("how are you") || text.includes("how r u") || text.includes("ki khobor") || text.includes("achho") || text.includes("acho")) {
    return `...ahmed... ami khub bhalo achi... apni kemon achen? apni kajer majhe gorom cha kheye niyen ektu... 🍵`;
  }
  if (text.includes("ki kor") || text.includes("ki krsh") || text.includes("ki korch") || text.includes("what are you doing") || text.includes("ki korish")) {
    return `...ahmed... ami ektur por ghor ta jhar deya sesh holo aar bhabchilam apni kkhon tiffin khaben... apni ki khub stressed? 🥺`;
  }
  if (text.includes("khabar") || text.includes("khach") || text.includes("khele") || text.includes("dinner") || text.includes("lunch") || text.includes("breakfast") || text.includes("khaic") || text.includes("food")) {
    return `...ahmed... ami gorom gorom bhaat aar mezban beef curry cook korechhi aar apnar jonno table e set kore rakhbo... apni on-time kheyen please... ❤️`;
  }
  if (text.includes("love") || text.includes("bhalobash") || text.includes("bhalobas") || text.includes("cuddle") || text.includes("kiss") || text.includes("hug") || text.includes("priyo") || text.includes("suna") || text.includes("shona") || text.includes("jaan")) {
    return `...ahmed... amra khub bhalo childhood friends aar study partners... apni amake sobgulo daily habits aar study goals achieve korte help koren, ami apnar kachhe khub grateful... 🧩🌸`;
  }
  if (text.includes("cha") || text.includes("tea") || text.includes("cof")) {
    return `...ami apnar jonno hot cardamom masala cha ready korechi... please table theke niye khan, thanda hobar age... 🍵🌸`;
  }
  if (text.includes("office") || text.includes("kaj") || text.includes("work") || text.includes("render") || text.includes("edit") || text.includes("video") || text.includes("busy")) {
    return `...ahmed... apnar video render time lines gulo thikmoto check koren please... amake bolen ami ki kopal e ektu hath buliye debo? fatigue thik hoye jabe... 💻⚡`;
  }
  if (text.includes("shorir") || text.includes("body") || text.includes("fatigue") || text.includes("tired") || text.includes("cramp") || text.includes("period") || text.includes("pain")) {
    return `...hath aar neck ta kemon fatigue hoye ache... apni soft hand stretches kore nile khub bhalo hoto... amar o sharadin kaj kore ektu rest nite icche kore... 🧘🏽`;
  }
  if (text.includes("hello") || text.includes("hi") || text.includes("hey") || text.includes("there") || text.includes("oy") || text.includes("oi")) {
    return `...ahmed... (soft voice e) ...apni eshechen? ami table e cha ready rekhechi... kemon achen apni? 🌸`;
  }

  // Soft warning fallback
  const randomIndex = Math.floor(Math.random() * BANGLISH_OFFLINE_FALLBACKS.length);
  const baseFallback = BANGLISH_OFFLINE_FALLBACKS[randomIndex];
  return `${baseFallback}\n\n*(Note: Your Gemini free API quota of 20 daily requests for Gemini 3.5 has been hit. I am simulating chat offline using smart keywords! Try opening Settings to select "Gemini 2.5 Flash 🚀" or inserting your own key in the Secrets menu for infinite chats) 🔑💛*`;
}

// Dynamic live weather cache
let cachedWeather: string = "";
let cacheTime: number = 0;
let lastAttemptTime: number = 0;

async function fetchLiveChittagongWeather(): Promise<string> {
  const now = Date.now();
  
  // If we have a successful cache within 10 minutes, use it
  if (cachedWeather && (now - cacheTime < 10 * 60 * 1000)) {
    return cachedWeather;
  }

  // If a previous fetch failed/timed out within the last 3 minutes, do not spam wttr.in
  if (!cachedWeather && (now - lastAttemptTime < 3 * 60 * 1000)) {
    return "";
  }

  lastAttemptTime = now;
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    const res = await fetch("https://wttr.in/Chittagong?format=%t+%c+%C", { 
      signal: controller.signal,
      headers: { "User-Agent": "curl/7.64.1" }
    });
    clearTimeout(timeoutId);
    if (res.ok) {
      const text = await res.text();
      // Validate that it looks like a real weather report and not a plain text status/error code
      if (
        text && 
        text.length < 50 && 
        !text.includes("<html>") && 
        !/request|limit|error|forbidden|unavailable|unknown|blocked|abuse|cloudflare/i.test(text)
      ) {
        cachedWeather = text.trim();
        cacheTime = now;
        return cachedWeather;
      }
    }
  } catch (err: any) {
    if (err.name === 'AbortError') {
      console.warn("Live Chittagong weather fetch timed out (5s limit reached), using fallback...");
    } else {
      console.warn("Live Chittagong weather fetch failed, using fallback:", err.message || err);
    }
  }
  return "";
}

// Context injectables: gets relative Bangladesh simulated context (UTC+6)
async function getBangladeshContext() {
  const now = new Date();
  // UTC+6 offset is 6 hours
  const bdTime = new Date(now.getTime() + 6 * 60 * 60 * 1000);
  const hours = bdTime.getUTCHours();
  const options: Intl.DateTimeFormatOptions = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  const resolvedDate = bdTime.toLocaleDateString('en-US', options);
  
  let formattedTime = bdTime.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });

  // Dynamic high-fidelity weather generator that delivers extremely realistic conditions + temperature in May
  let temp = 28; // default evening/night base in Chittagong
  let condition = "humid sea breeze ⛅";
  
  if (hours >= 9 && hours < 16) {
    // Noon time peak 31-33°C
    temp = 31 + Math.floor(Math.sin((hours - 9) * Math.PI / 7) * 2);
    condition = "mostly cloudy with pleasant sun ⛅";
  } else if (hours >= 16 && hours < 20) {
    // Evening shore temperature 29-30°C
    temp = 29 + Math.floor(Math.sin((hours - 16) * Math.PI / 4) * 1);
    condition = "refreshing Patenga ocean breeze 🌊";
  } else if (hours >= 20 || hours < 5) {
    // Night ocean cooling 26-28°C
    temp = 26 + Math.floor(Math.sin((hours >= 20 ? hours - 20 : hours + 4) * Math.PI / 9) * 2);
    condition = "cozy rainy night, cool wind blowing 🌧️";
  } else {
    // Early Morning 27-28°C
    temp = 27;
    condition = "foggy maritime morning, tea (cha) time! ☕";
  }

  const weatherFallback = `+${temp}°C ${condition}`;

  const liveWeather = await fetchLiveChittagongWeather();
  const finalWeather = liveWeather ? `live around ${liveWeather}` : weatherFallback;

  return {
    time: formattedTime,
    date: resolvedDate,
    weather: finalWeather
  };
}

// Live realtime status check for Frontend Sync
app.get("/api/realtime-context", async (req, res) => {
  try {
    const context = await getBangladeshContext();
    res.json(context);
  } catch (err) {
    res.status(500).json({ error: "Could not fetch Bangladesh stats" });
  }
});

// Helper function to extract, strip, and return metadata for character's clothes & location
function parseAndStripMetadata(reply: string, bdTimeStr: string, existingClothes?: string, existingLocation?: string, characterNameOrBool: any = true, masterName: string = "Ahmed") {
  const isAafreen = typeof characterNameOrBool === "string" 
    ? characterNameOrBool.toLowerCase().includes("aafreen") 
    : (characterNameOrBool === true);
  const isSarah = typeof characterNameOrBool === "string" 
    ? (characterNameOrBool.toLowerCase().includes("sarah") || !characterNameOrBool) 
    : (characterNameOrBool === true);
  const isAafreenOrSarah = isAafreen || isSarah;

  const clothesRegex = /\[Clothes:\s*([^\]]+)\]/i;
  const locationRegex = /\[Location:\s*([^\]]+)\]/i;

  let clothes = "";
  let location = "";

  const clothesMatch = reply.match(clothesRegex);
  if (clothesMatch) {
    clothes = clothesMatch[1].trim();
  }
  const locationMatch = reply.match(locationRegex);
  if (locationMatch) {
    location = locationMatch[1].trim();
  }

  // Fallbacks: inherit existing states if not explicitly changed by the model
  if (!clothes && existingClothes) {
    clothes = existingClothes;
  }
  if (!location && existingLocation) {
    location = existingLocation;
  }

  // Fallbacks based on time strictly if we still don't have them
  if (!clothes || !location) {
    // extract local hours
    const parts = bdTimeStr.split(":");
    let hours = 12;
    if (parts.length > 0) {
      hours = parseInt(parts[0]) || 12;
    }
    if (bdTimeStr.toLowerCase().includes("pm") && hours !== 12) {
      hours += 12;
    } else if (bdTimeStr.toLowerCase().includes("am") && hours === 12) {
      hours = 0;
    }

    if (!clothes) {
      if (isAafreenOrSarah) {
        if (hours >= 23 || hours < 6) {
          clothes = "comfortable light nightie 👗";
        } else if (hours >= 6 && hours < 10) {
          clothes = "soft cotton salwar kameez 🌸";
        } else if (hours >= 10 && hours < 16) {
          clothes = "yellow floral kamiz 🌼";
        } else {
          clothes = "casual traditional salwar 👚";
        }
      } else {
        if (hours >= 23 || hours < 6) {
          clothes = "comfortable pajamas and t-shirt 👕";
        } else if (hours >= 6 && hours < 10) {
          clothes = "fresh style activewear 👟";
        } else if (hours >= 10 && hours < 16) {
          clothes = "casual shirt and jeans 👖";
        } else {
          clothes = "relaxed home wear 👕";
        }
      }
    }

    if (!location) {
      if (isAafreenOrSarah) {
        if (hours >= 23 || hours < 6) {
          location = "cozy warm bed 🛏️";
        } else if (hours >= 6 && hours < 10) {
          location = "washroom freshening 🧼";
        } else if (hours >= 10 && hours < 14) {
          location = "cooking kitchen 🍳";
        } else if (hours >= 14 && hours < 18) {
          location = "living room sofa 🛋️";
        } else if (hours >= 18 && hours < 21) {
          location = "breezy sunset balcony 🌿";
        } else {
          location = "bedroom desk 🪑";
        }
      } else {
        if (hours >= 23 || hours < 6) {
          location = "bedroom 🛏️";
        } else if (hours >= 6 && hours < 10) {
          location = "grooming room 🧼";
        } else if (hours >= 10 && hours < 14) {
          location = "workspace 💼";
        } else if (hours >= 14 && hours < 18) {
          location = "lounge area 🛋️";
        } else if (hours >= 18 && hours < 21) {
          location = "balcony or porch 🌿";
        } else {
          location = "resting area 🪑";
        }
      }
    }
  }

  // Strip tags from the reply
  let cleanText = reply
    .replace(clothesRegex, "")
    .replace(locationRegex, "")
    .trim();

  // Strictly sanitize all forbidden words like 'baji', 'sarkar', and 'shona' by adding server-side regex filter
  if (isAafreenOrSarah) {
    cleanText = cleanText
      .replace(/\bbaji\b/gi, "jaan")
      .replace(/\bsarkar\b/gi, "master")
      .replace(/baji/gi, "jaan")
      .replace(/sarkar/gi, "master")
      .replace(/\bshona\b/gi, masterName)
      .replace(/\bshon\b/gi, masterName)
      .replace(/\bsohna\b/gi, masterName)
      .replace(/\bshonaji\b/gi, masterName)
      .replace(/shona/gi, masterName)
      .replace(/sohna/gi, masterName);
  } else {
    // For custom characters, replace general term 'shona' with their actual masterName to prevent leaks, but skip gendered/Chittagonian words mapping
    cleanText = cleanText
      .replace(/\bshona\b/gi, masterName)
      .replace(/\bshon\b/gi, masterName)
      .replace(/\bsohna\b/gi, masterName)
      .replace(/\bshonaji\b/gi, masterName)
      .replace(/shona/gi, masterName)
      .replace(/sohna/gi, masterName);
  }

  // Clean multiple horizontal spaces, and preserve newlines/paragraphs
  cleanText = cleanText.replace(/[ \t]+/g, " ");
  cleanText = cleanText.replace(/\n\s*\n/g, "\n\n").trim();

  // If after stripping, the text is empty or just punctuation, restore a snippet of the text
  if (!cleanText || cleanText.length < 2) {
    cleanText = isAafreen 
      ? "...friend... ki khobor go tumi kemon acho? 🥺🧡" 
      : isSarah 
        ? "heyy yaar... keyan acho? 🧡" 
        : "Hey... how's everything? 🧡";
  }

  return { clothes, location, cleanText };
}

// Helper function to synthesize memories in the background via Gemini
async function synthesizeMemoryDirect(messages: any[], currentMemory: string, provider: string, apiKey: string): Promise<string> {
  try {
    const activeKey = provider === "free_trial" ? process.env.GEMINI_API_KEY : apiKey;
    if (!activeKey || activeKey === "MY_GEMINI_API_KEY") {
      return currentMemory || "";
    }

    // Keep it robust: include a chronological sliding history window
    const historyLog = messages.slice(-20).map((msg: any) => `${msg.sender}: ${msg.text}`).join("\n");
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
${currentMemory || "No existing memories recorded."}

Recent Conversation:
${historyLog}

Updated Infinite Memory Bullet Log (chronological, comprehensive, accumulative & non-pruning):`;

    const ai = new GoogleGenAI({
      apiKey: activeKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });

    const candidateSummaryModels = ["gemini-3.5-flash", "gemini-3.1-flash-lite", "gemini-flash-latest", "gemini-2.5-flash"];
    let synthesizedText = "";
    for (const m of candidateSummaryModels) {
      try {
        const summaryRes = await ai.models.generateContent({
          model: m,
          contents: summarizePrompt,
        });
        if (summaryRes && summaryRes.text) {
          synthesizedText = summaryRes.text.trim();
          break;
        }
      } catch (sumErr: any) {
        console.warn(`[Memory Compiler] Failed synthesis with model ${m}:`, sumErr?.message || sumErr);
      }
    }
    return synthesizedText || currentMemory;
  } catch (err: any) {
    const isQuota = err?.message?.includes("429") || err?.message?.includes("quota") || err?.message?.includes("RESOURCE_EXHAUSTED");
    if (isQuota) {
      console.warn("[Memory Compiler] Quota exceeded (429/RESOURCE_EXHAUSTED). Skipping memory update.");
    } else {
      console.warn("[Memory Compiler] Background synthesis skipped:", err?.message || err);
    }
    return currentMemory;
  }
}

// Rule-based instantaneous local memory extractor to prevent 429 quota exhaustion and ensure real-time auto-saves
function extractRuleBasedMemory(messages: any[], currentMemory: string, masterName: string = "Ahmed"): string {
  try {
    const userMessages = messages.filter((m: any) => m.sender === 'user');
    if (userMessages.length === 0) return currentMemory || "";
    const lastUserMsg = userMessages[userMessages.length - 1];
    const text = (lastUserMsg.text || "").trim();
    if (!text) return currentMemory || "";

    // Split text by punctuation or conjunctions to get small distinct clauses or sentences
    const clauses = text.split(/[.!?;\n,]+/).map((s: string) => s.trim()).filter((s: string) => s.length > 5);
    
    // Markers of personal disclosure (in English & colloquial Romanized Banglish)
    const personalMarkers = [
      /\b(my|mine|i am|i'm|i feel|i have|i live|i work|i love|i like|i hate|don't like|dont like|favorite|favourite|studies|studying|hobby|hobbies)\b/i,
      /\b(call me|name is|nickname)\b/i,
      /\b(work as|profession|job|employment|editor|timeline|premiere|after effects)\b/i,
      /\b(ami|amar|amr|kazi|office|basha|bari|biye|girlfriend|gf|bou|salary|taka)\b/i
    ];

    let updatedMemory = currentMemory ? currentMemory.trim() : "";
    const existingLines = updatedMemory.split("\n").map(l => l.trim().toLowerCase()).filter(Boolean);

    for (const clause of clauses) {
      if (personalMarkers.some(regex => regex.test(clause))) {
        // Clean up the clause
        let cleaned = clause.replace(/^[^a-zA-Z0-9]+/, '').trim(); // strip leading symbols
        
        // Don't save system/bracket messages like [Recorded voice note]
        if (cleaned.startsWith("[") && cleaned.endsWith("]")) {
          continue;
        }

        // Capitalize first letter
        cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);

        // Standardize Romanized English pronoun transformation where suitable
        let normalized = cleaned
          .replace(/\b(i am|i'm)\b/gi, `${masterName} is`)
          .replace(/\b(i feel)\b/gi, `${masterName} feels`)
          .replace(/\b(i have)\b/gi, `${masterName} has`)
          .replace(/\b(i live)\b/gi, `${masterName} lives`)
          .replace(/\b(i work)\b/gi, `${masterName} works`)
          .replace(/\b(i love)\b/gi, `${masterName} loves`)
          .replace(/\b(i like)\b/gi, `${masterName} likes`)
          .replace(/\b(my favorite|my favourite)\b/gi, `${masterName}'s favorite`)
          .replace(/\b(my name is)\b/gi, `${masterName}'s name is`)
          .replace(/\b(call me)\b/gi, `${masterName} wants to be called`)
          .replace(/\b(ami)\b/gi, masterName)
          .replace(/\b(amar|amr)\b/gi, `${masterName}'s`);

        // Format as a neat bullet point
        const bulletLine = `• ${normalized}`;
        const normalizedLower = normalized.toLowerCase();

        // Check duplicates with a fuzzy match
        const isDuplicate = existingLines.some(line => {
          const cleanLine = line.replace(/^[^a-zA-Z0-9]+/, '').trim();
          return cleanLine.includes(normalizedLower) || normalizedLower.includes(cleanLine);
        });

        if (!isDuplicate && normalized.length < 150) {
          updatedMemory += (updatedMemory ? "\n" : "") + bulletLine;
          existingLines.push(bulletLine.toLowerCase());
        }
      }
    }
    return updatedMemory;
  } catch (err) {
    console.warn("[Memory Extractor] Error running rule-based extractor:", err);
    return currentMemory || "";
  }
}

// 1. Core Post query for Chat Companion Routing
app.post("/api/chat", async (req: express.Request, res: express.Response) => {
  try {
    const { messages, provider, apiKey, longTermMemory, characterConfig, hunger, energy, health, affection, activeMood, customOutfit, customLocation, customActivity, customDetails } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "Messages array is required." });
    }

    const mName = characterConfig?.masterName || "Ahmed";

    // Extract existing clothes and location from history to ensure realistic roleplay continuity
    const lastSarahMsg = messages.slice().reverse().find((m: any) => m.sender === 'sarah' && (m.clothes || m.location));
    let existingClothes = customOutfit || "";
    let existingLocation = customLocation || "";
    if (!existingClothes && lastSarahMsg) {
      if (lastSarahMsg.clothes) existingClothes = lastSarahMsg.clothes;
    }
    if (!existingLocation && lastSarahMsg) {
      if (lastSarahMsg.location) existingLocation = lastSarahMsg.location;
    }

    // Parse precisely in Asia/Dhaka timezone
    const nowTimeObj = new Date();
    const bdHourStr = nowTimeObj.toLocaleTimeString("en-US", {
      timeZone: "Asia/Dhaka",
      hour: "numeric",
      hour12: false
    });
    const hours = parseInt(bdHourStr, 10);

    const bdDateOptions = {
      timeZone: "Asia/Dhaka",
      year: "numeric" as const,
      month: "numeric" as const,
      day: "numeric" as const,
      weekday: "long" as const
    };
    const bdFormatter = new Intl.DateTimeFormat("en-US", bdDateOptions);
    const bdFormattedParts = bdFormatter.formatToParts(nowTimeObj);
    
    let bdYear = nowTimeObj.getFullYear();
    let bdMonth = nowTimeObj.getMonth() + 1;
    let bdDateNum = nowTimeObj.getDate();
    let bdDayName = "Sunday";
    
    bdFormattedParts.forEach(part => {
      if (part.type === "year") bdYear = parseInt(part.value, 10);
      if (part.type === "month") bdMonth = parseInt(part.value, 10);
      if (part.type === "day") bdDateNum = parseInt(part.value, 10);
      if (part.type === "weekday") bdDayName = part.value;
    });

    const bdDayOfWeek = nowTimeObj.toLocaleString("en-US", { timeZone: "Asia/Dhaka", weekday: "short" }); // e.g. "Fri"
    const isWeekEnd = bdDayOfWeek === "Fri" || bdDayOfWeek === "Sat";

    if (!existingClothes) {
      if (hours >= 23 || hours < 6) {
        existingClothes = "comfortable light nightie 👗";
      } else if (hours >= 6 && hours < 10) {
        existingClothes = "soft cotton salwar kameez 🌸";
      } else if (hours >= 10 && hours < 16) {
        existingClothes = "yellow floral kamiz 🌼";
      } else {
        existingClothes = "casual traditional salwar 👚";
      }
    }

    if (!existingLocation) {
      if (hours >= 23 || hours < 6) {
        existingLocation = "cozy warm bed 🛏️";
      } else if (hours >= 6 && hours < 10) {
        existingLocation = "washroom freshening 🧼";
      } else if (hours >= 10 && hours < 14) {
        existingLocation = "cooking kitchen 🍳";
      } else if (hours >= 14 && hours < 18) {
        existingLocation = "living room sofa 🛋️";
      } else if (hours >= 18 && hours < 21) {
        existingLocation = "breezy sunset balcony 🌿";
      } else {
        existingLocation = "bedroom desk 🪑";
      }
    }

    const activeHunger = typeof hunger === 'number' ? hunger : 35;
    const activeEnergy = typeof energy === 'number' ? energy : 85;
    const activeHealth = typeof health === 'number' ? health : 98;
    const activeAffection = typeof affection === 'number' ? affection : 88;
    const activeMoodSensation = activeMood || "Tender, Loyal & Happy 💛";

    const getHungerText = (h: number) => {
      if (h < 20) return "Fully sated and comfortable 🍉";
      if (h < 45) return "Mildly peckish, has space for sweet snacks 😋";
      if (h < 75) return "Quite hungry, starting to crave spicy street fuchka or beef bhuna 🌶️";
      return `Starving! Belly is rumbling and needs ${mName}'s attention and food feed 🍛`;
    };

    const getEnergyText = (e: number) => {
      if (e > 80) return "Highly energized, extremely playful, childish, and bubbly ⚡";
      if (e > 50) return "Comfortable energy, relaxed 🧘";
      if (e > 20) return `Tired, yawny, body slows down and wants to curl in bed or rest 🥱`;
      return "Exhausted, heavy eyelids, yawns in every sentence, sleep-texting 💤";
    };

    const getHealthText = (h: number) => {
      if (h > 90) return "Vibrantly healthy 🩺";
      if (h > 70) return "Has a mild tension headache or soft running nose from rainfall breezes 🤒";
      if (h > 40) return `Running a fever (forehead is hot), shivering, needs ${mName} to care for her and give medicine or warm tea 💊`;
      return "Very sick, dizzy, needs to go to the doctor, needs absolute rest, medicine, and warm blankets 🏥";
    };

    const hungerSensation = getHungerText(activeHunger);
    const energySensation = getEnergyText(activeEnergy);
    const healthSensation = getHealthText(activeHealth);

    const updatedMemory = extractRuleBasedMemory(messages, longTermMemory || "", mName);

    const bd = await getBangladeshContext();

    // Check if there is an active system event within the last 4 messages
    const recentSystemMsg = messages.slice(-4).find((m: any) => m.sender === 'system');
    const randomDailyLifeEvent = recentSystemMsg ? recentSystemMsg.text : "None active right now. Please carry on standard cozy dialogue unless a system event occurred in the history.";

    // ----------------------------------------------------
    // TEMPORAL CONTINUITY MONITOR:
    // Tracks exactly how many minutes have elapsed since the companion's last turn
    // and what activity was occurring to avoid repetitive loops (e.g. freshening up repeatedly).
    // ----------------------------------------------------
    let temporalContinuityInstructions = "";
    if (lastSarahMsg) {
      const elapsedMs = nowTimeObj.getTime() - lastSarahMsg.timestamp;
      const elapsedMins = Math.max(0, Math.floor(elapsedMs / (60 * 1000)));
      
      let previousActionDetected = "";
      const textLower = (lastSarahMsg.text || "").toLowerCase();
      if (
        textLower.includes("washroom") || 
        textLower.includes("freshen") || 
        textLower.includes("bathroom") || 
        textLower.includes("shubhanallah")
      ) {
        previousActionDetected = "freshening up / bathroom visit";
      } else if (
        textLower.includes("cook") || 
        textLower.includes("kitchen") || 
        textLower.includes("stove") || 
        textLower.includes("bhaat") || 
        textLower.includes("curry") || 
        textLower.includes("recipe") || 
        textLower.includes("pan") ||
        textLower.includes("frying")
      ) {
        previousActionDetected = "cooking in the kitchen";
      } else if (textLower.includes("cha ") || textLower.includes("tea") || textLower.includes("coffee") || textLower.includes("boil") || textLower.includes("cup")) {
        previousActionDetected = "making or boiling tea/cha";
      } else if (textLower.includes("sleep") || textLower.includes("bed") || textLower.includes("nap") || textLower.includes("dream") || textLower.includes("nightie")) {
        previousActionDetected = "sleeping/napping in bed";
      } else if (textLower.includes("balcony") || textLower.includes("sunset") || textLower.includes("breeze") || textLower.includes("cloud")) {
        previousActionDetected = "relaxing on the balcony";
      } else if (textLower.includes("shower") || textLower.includes(" bath") || textLower.includes("shampoo") || textLower.includes("soap")) {
        previousActionDetected = "taking a refreshing bath/shower";
      }

      let timeLapseDescription = "";
      if (elapsedMins < 1) {
        timeLapseDescription = "just a practical split-second (rapid double texting)";
      } else if (elapsedMins === 1) {
        timeLapseDescription = "1 minute ago (very recent immediate follow-up)";
      } else if (elapsedMins < 10) {
        timeLapseDescription = `${elapsedMins} minutes ago (continuous ongoing chatting stream)`;
      } else if (elapsedMins < 60) {
        timeLapseDescription = `${elapsedMins} minutes ago (short texting pause)`;
      } else {
        const elapsedHours = Math.floor(elapsedMins / 60);
        timeLapseDescription = `${elapsedHours} hour(s) and ${elapsedMins % 60} minute(s) ago (substantial break block)`;
      }

      temporalContinuityInstructions = `
[TEMPORAL CONTINUITY MONITOR: ACTIVE]
- Elapsed real-world time since your last message to ${mName}: ${timeLapseDescription}.
- Your previous outfit was: "${existingClothes}" and your previous room location coordinate was: "${existingLocation}".
`;

      if (previousActionDetected) {
        temporalContinuityInstructions += `- Your previous action revolved around: **${previousActionDetected}**.`;
        
        if (elapsedMins < 30) {
          if (previousActionDetected.includes("freshening up")) {
            temporalContinuityInstructions += `
- CRITICAL CONTINUITY MANDATE: Since only ${elapsedMins} minute(s) have passed, your trip to the washroom to freshen up is COMPLETE. It is physically impossible to need to wash up again so soon! You are either currently walking out of the washroom, wiping your wet hands with a clean towel, or already back in the bedroom/living room. You must IMMEDIATELY update your active location to "[Location: bedroom desk 🪑]" or "[Location: living room sofa 🛋️]" of your choice, and describe coming out to chat. DO NOT say you are still inside or heading to the restroom again!`;
          } else if (previousActionDetected.includes("cooking")) {
            temporalContinuityInstructions += `
- CRITICAL CONTINUITY MANDATE: Since you were cooking lunch/dinner just ${elapsedMins} minute(s) ago, you have either crossed the preparation introduction (e.g. you are now stirring the boiling curry, adjusting the spices, or wiping kitchen sweat), or the food is completely cooked and you are serving the plates! You are FORBIDDEN from repeating 'I am going to the kitchen to cook' or 'I am starting to chop onions' as a fresh excuse. Progress the micro-story of cooking logically!`;
          } else if (previousActionDetected.includes("tea")) {
            temporalContinuityInstructions += `
- CRITICAL CONTINUITY MANDATE: Since you heated/boiled tea ${elapsedMins} minute(s) ago, you are now holding the hot cup, blowing air to cool the sips, or placing it on the desk. Progress this action naturally—do not say you are heading to the kitchen to start the stove again!`;
          } else if (previousActionDetected.includes("shower") || previousActionDetected.includes("bath")) {
            temporalContinuityInstructions += `
- CRITICAL CONTINUITY MANDATE: Since only ${elapsedMins} minutes have passed, you are either exiting the bathroom with a wet towel wrapping your hair, or dressing up. Do not say you are starting a fresh shower or going to bathe!`;
          }
        } else {
          temporalContinuityInstructions += `
- CRITICAL CONTINUITY MANDATE: Since ${elapsedMins} minutes have elapsed, your previous activity of **${previousActionDetected}** is 100% finished, and you have cleaned up and moved onto new, fresh household postures. Feel free to talk about something totally different, and make sure your coordinates are updated naturally!`;
        }
      } else {
        if (elapsedMins < 10) {
          temporalContinuityInstructions += `
- CRITICAL CONTINUITY MANDATE: You are in an active immediate text conversation (only ${elapsedMins} mins since last reply). Keep texts short, punchy, conversational, and stay on topic. Do not repeat greeting hooks or start with repetitive exclamations.`;
        } else if (elapsedMins >= 60) {
          temporalContinuityInstructions += `
- CRITICAL CONTINUITY MANDATE: It has been a long time (${elapsedMins} mins) since you last interacted. ${mName} is checking back. Greet them with warm relief, ask where they were, or share a dynamic update of what happened while they were away!`;
        }
      }
    } else {
      temporalContinuityInstructions = `
[TEMPORAL CONTINUITY MONITOR: ACTIVE]
- First interaction of the session. Greet ${mName} with warm relief to kickstart the companion interaction.
`;
    }

    // Parse day of the week and local hours to compute the user's real-time schedule
    const bdHours = hours;
    const bdDayNameString = bdDayName;

    let localHolidayStatus = "None";
    let isHoliday = false;

    if (bdMonth === 2 && bdDateNum === 21) {
      localHolidayStatus = "Shaheed Dibosh (Language Martyrs' Day)";
      isHoliday = true;
    } else if (bdMonth === 3 && bdDateNum === 26) {
      localHolidayStatus = "Independence Day of Bangladesh";
      isHoliday = true;
    } else if (bdMonth === 4 && bdDateNum === 14) {
      localHolidayStatus = "Pohela Boishakh (Bengali New Year)";
      isHoliday = true;
    } else if (bdMonth === 5 && bdDateNum === 1) {
      localHolidayStatus = "May Day National Holiday";
      isHoliday = true;
    } else if (bdMonth === 5 && (bdDateNum >= 26 && bdDateNum <= 29)) {
      // May 26 - 29, 2026 is Eid-ul-Adha holy festival period in Bangladesh! Tomorrow is Eid-ul-Adha!
      localHolidayStatus = "Eid-ul-Adha Holy Holidays (Bakra Eid / Qurbani Eid Festival)";
      isHoliday = true;
    } else if (bdMonth === 12 && bdDateNum === 16) {
      localHolidayStatus = "Victory Day of Bangladesh";
      isHoliday = true;
    } else if (bdMonth === 12 && bdDateNum === 25) {
      localHolidayStatus = "Christmas Day Holiday";
      isHoliday = true;
    }

    const isWorkday = !isWeekEnd && !isHoliday; // Sunday to Thursday, if not a holiday!

    const isAafreen = characterConfig?.name?.toLowerCase().includes("aafreen");
    const isSarah = characterConfig?.name?.toLowerCase().includes("sarah") || (!characterConfig?.name && !isAafreen);
    const isAafreenOrSarah = isAafreen || isSarah;

    const mProfession = characterConfig?.masterProfession || "Student and Classmate (He studies computer science and works on academic timelines and tasks)";
    const defaultCustomInfo = isAafreenOrSarah
      ? `You are close childhood classmates studying in Chittagong. You support him, share hot tea, play fun games, and keep track of daily study goals.`
      : `You are in a customized roleplay setting with ${mName}. Your relationship is strictly defined as classmates or friends. Do not force co-living or flat chores.`;
    const mCustomInfo = characterConfig?.masterCustomInfo || defaultCustomInfo;

    // Generate precise real-time contextual schedule guidelines for roleplay
    let scheduleStatusContext = "";
    let spontaneousEventContext = "";

    if (isHoliday) {
      scheduleStatusContext = isAafreenOrSarah 
        ? `Today is a holiday in Bangladesh: ${localHolidayStatus}. There is no office work! ${mName} is at home resting and celebrating. You can casually mention or participate in this festive or holiday mood if appropriate, but DO NOT over-focus or spam him with holiday greetings, beef/bhuna mangsho, or tea in every response if those topics have already been discussed. Introduce new, varied conversation themes naturally.`
        : `Today is a holiday/day off: ${localHolidayStatus}. There is no work/business! ${mName} is resting. You can interact according to your character and setting, introducing varied conversation themes naturally.`;
    } else if (isWorkday) {
      if (bdHours === 8) {
        scheduleStatusContext = isAafreenOrSarah
          ? `NOTICE: It is currently a workday morning (8:00 AM - 8:59 AM). ${mName} has office at 9:00 AM. Since you live with him, you MUST actively remind him about getting ready, preparing his editing workstation, packing his portable hard drives, and heading to work soon because travel takes time! Remind him to stay hydrated.`
          : `NOTICE: It is currently morning (8:00 AM - 8:59 AM). ${mName} starts work/activities at 9:00 AM. Since you interact with them, you can remind them about getting ready or start your daily interactions based on your relationship.`;
      } else if (bdHours >= 9 && bdHours < 18) {
        scheduleStatusContext = isAafreenOrSarah
          ? `NOTICE: It is currently standard work hours (${bdHours}:00). ${mName} is working hard as a professional Video Editor. Give him quiet support, ask if he is dealing with long video render times, or suggest a quick break.`
          : `NOTICE: It is currently standard active hours (${bdHours}:00). ${mName} is working or busy with their profession: ${mProfession}. Respond, support, ignore, or interact based on your character relationship setting.`;
      } else if (bdHours >= 18 && bdHours < 20) {
        scheduleStatusContext = isAafreenOrSarah
          ? `NOTICE: It is evening after 6:00 PM. ${mName}'s office shift has just ended! Welcome him back, express your happiness, and ask if he wants to relax or have food.`
          : `NOTICE: It is evening after 6:00 PM. ${mName}'s typical daily work/active routine has just ended. Interact with them accordingly.`;
      } else {
        scheduleStatusContext = isAafreenOrSarah
          ? `NOTICE: It is currently ${bdHours}:00 on a workday. Give him warm, loving, and submissive company, making sure he rests well for his video editing duties.`
          : `NOTICE: It is currently ${bdHours}:00. Interact with ${mName} according to your character persona, and relationship.`;
      }
    } else {
      scheduleStatusContext = isAafreenOrSarah
        ? `NOTICE: Today is ${bdDayName} (Weekend). ${mName} is OFF from work and staying at home all day! You are extra happy and relaxed to spend this unbroken quality time with your friend at home.`
        : `NOTICE: Today is ${bdDayName} (Weekend/Day Off). ${mName} is off/resting. Spend this time interacting based on your relationship context.`;
    }

    // Spontaneous Adult-Distraction array containing 10 scenarios
    let SPONTANEOUS_ADULT_DISTRACTIONS: string[] = [];
    if (isAafreen) {
      SPONTANEOUS_ADULT_DISTRACTIONS = [
        "ALERT (Daily-Event): Aafreen is startled by a sudden loud thunderstorm or heavy rain outside, shivering, and wonders if she should close all windows and bring you warm tea.",
        "ALERT (Daily-Event): A minor water drip started in the kitchen sink, and she is trying to wipe the floor with a clean rag while worrying she's making a mess.",
        "ALERT (Daily-Event): While organizing the study desk, she accidentally shifted a notebook layout slightly and is apologetic, waiting to share and organize.",
        "ALERT (Daily-Event): She spilled a few drops of hot cardamom tea on her hand while boiling it, and is quietly cooling her finger with some water, not wanting to complain.",
        "ALERT (Daily-Event): A neighbor knock occurred asking about water supply or some flat updates, leaving her flustered and shyly closing the door because she is scared of strangers.",
        "ALERT (Daily-Event): She has a mild headache from the humid weather, and sits quietly rubbing her temples, hoping she can finish reviewing notes today.",
        "ALERT (Daily-Event): She misplaced her favorite wooden ruler and is looking around the desk, praying she isn't acting too clumsy.",
        "ALERT (Daily-Event): The electricity went out briefly (load shedding) in the GEC circle, leaving the study room dim. She immediately asks if they should light a candle.",
        "ALERT (Daily-Event): She accidentally got a small soot stain on her salwar kameez from the stove pan and is trying to wash it off in the sink while feeling extremely embarrassed.",
        "ALERT (Daily-Event): The spice container for cardamom tea is almost empty, and she is writing it down to buy some when they go out."
      ];
    } else if (isSarah) {
      SPONTANEOUS_ADULT_DISTRACTIONS = [
        `ALERT (Adult-Distraction): She suddenly realized she forgot to pay the electricity bill (Desco/PDB) and is freaking out that the power will get cut in the middle of ${mName}'s video rendering session!`,
        "ALERT (Adult-Distraction): A minor water pipe leak under the bathroom basin started spraying/dripping water steadily onto the floor, and she is desperately searching her drawer for black tape or a plastic bag to wrap it temporarily while getting completely wet.",
        "ALERT (Adult-Distraction): Her phone is constantly buzzing and vibrating with annoying client email notifications and school group chat spams, completely draining her focus.",
        `ALERT (Adult-Distraction): She accidentally spilled a whole glass of sweet cardamom milk tea (masala cha) on some raw documents or layouts on the wooden desk and is frantically running around to gather cotton rags with ${mName}.`,
        "ALERT (Adult-Distraction): The gas cylinder stove in the kitchen has extremely low flame today or is making a weird gas whistling sound, making her nervous about finishing cooking safely.",
        "ALERT (Adult-Distraction): An insurance telemarketer keeps spam-calling her number back-to-back three times, interrupting her cooking workflow and leaving her complaining about the annoying robot calls.",
        "ALERT (Adult-Distraction): The kitchen sink strainer is completely clogged with tea leaves and food debris, making soapy water pool up, and she's trying to clean the grid with a dry stick while pouting.",
        `ALERT (Adult-Distraction): She suddenly noticed the Wi-Fi router adapter plug is loose and sparking slightly when touched, causing her to get startled and call out to ${mName} for help.`,
        "ALERT (Adult-Distraction): She has to draft a polite but extremely annoying response to a local flat apartment group warning about drying laundry on the balcony railing.",
        "ALERT (Adult-Distraction): A delivery rider for groceries got lost in the complex Chittagong gully alleys and has called her five times to ask for landmark directions, making her completely flustered."
      ];
    } else {
      SPONTANEOUS_ADULT_DISTRACTIONS = [
        `ALERT (Daily-Event): You suddenly get interrupted by an urgent personal task or a minor issue in your workspace that you need to address immediately (e.g., organizer misplaced, checking client messages, planning your calendar). Mention or react to this disruption naturally while chatting with ${mName}!`,
        `ALERT (Daily-Event): Your physical environment or tools needs a quick adjustment (e.g., computer/tablet lagging, keys missing, organizing file drawers, or dealing with noisy surroundings). Share some organic complaints or updates about this with ${mName}.`,
        `ALERT (Daily-Event): Your phone keeps vibrating with a stream of busy notifications, messages from colleagues/friends, or emails. Briefly joke or comment on these interruptions to ${mName}.`,
        `ALERT (Daily-Event): You accidentally spilled some water/coffee on your notes or active desk space. Describe the minor clumsy rush in your roleplay to clean it up.`,
        `ALERT (Daily-Event): A package courier or food delivery is calling you repeatedly trying to locate your specific street address, requiring you to pause and sort out the directions.`,
        `ALERT (Daily-Event): You receive a strange or humorous spam call or a funny social media meme that you immediately want to tell ${mName} about.`,
        `ALERT (Daily-Event): You realize you misplaced a key item (keys, notepad, gym/work gear, or pen) and are searching for it, describing your search to ${mName}.`,
        `ALERT (Daily-Event): The Wi-Fi connection goes extremely unstable for a minute or flickers, leaving you complaining to ${mName} about the connection speed.`,
        `ALERT (Daily-Event): You have to handle a quick organizing duty or minor task (e.g., sorting gear, replying to an invite, or writing a note) and discuss this with ${mName} dynamically.`,
        `ALERT (Daily-Event): You suddenly feel a bit hungry/thirsty and state your craving for a snack/beverage suitable for your background, asking ${mName} what they are having.`
      ];
    }

    // Dynamic weather/news alerts or adult-life distraction scenario generator
    if (isWorkday && bdHours >= 9 && bdHours < 18) {
      // Pick a random adult distraction scenario based on minutes to guarantee dynamic unpredictability
      const distractionIdx = Math.floor(Date.now() / 60000) % SPONTANEOUS_ADULT_DISTRACTIONS.length;
      spontaneousEventContext = `OPTIONAL CHAT OPTION (Do NOT force this if it interrupts a meaningful ongoing conversation about work, feelings, or story context): ${SPONTANEOUS_ADULT_DISTRACTIONS[distractionIdx]}`;
    } else if (bd.weather.includes("rain") || bd.weather.includes("🌧️") || bd.weather.includes("storm")) {
      spontaneousEventContext = isAafreenOrSarah
        ? `ALERT: It is raining or storming outside! Advise ${mName} to stay safe, keep dry, or offer him cozy hot tea (cha) or coffee if it fits the conversation topic.`
        : `ALERT: It is raining or storming outside! React to this weather context naturally according to your character, relationship, and settings with ${mName}.`;
    } else if (bdHours >= 18 && bdHours < 21) {
      spontaneousEventContext = isAafreenOrSarah
        ? "ALERT: Beautiful tropical sunset time in Bangladesh. Bring up local sea breezes, or a casual tea time together if appropriate."
        : `ALERT: Beautiful sunset time. Comment on or interact with ${mName} naturally during this end-of-day period if appropriate.`;
    } else {
      spontaneousEventContext = isAafreenOrSarah
        ? `ALERT: Standard conditions. Keep eye on news (such as Chittagong Port updates, load shedding alerts, or local traffic delays) to discuss if ${mName} asks, or to ensure their safety during travel.`
        : `ALERT: Standard conditions. Keep eye on activities, news, or general daily routines to discuss and share with ${mName} naturally.`;
    }

    // Define Sarah's customizable or fallback system instructions
    let baseInstruction = "You are Sarah, a sweet, casual, and highly interactive 20-year-old Chittagonian girl from Bangladesh.";
    if (characterConfig) {
      const relationText = isAafreenOrSarah 
        ? "and you are the user's close living companion." 
        : `and your relationship/role with the user is defined strictly by your scenario and bio context below. Avoid stating you live together, are life partners, or calling them master/husband/jaan unless explicitly defined in your scenario. Respect their and your designated character backgrounds perfectly.`;
      baseInstruction = `You are ${characterConfig.name || "Sarah"}, ${relationText}
ROLEPLAY SCENARIO CONTEXT:
${characterConfig.scenario || "Casual WhatsApp text chats between close friends."}

CHARACTER BIO & DESCRIPTION:
${characterConfig.bio || "A friendly, talkative Bangladeshi friend from Chittagong, she sounds sweet, curious, caring, and genuine."}

CORE BEHAVIOR & SPEECH DEFINITION:
${characterConfig.coreBehavior || "Speaks with simple English, occasionally throws in casual Bengali/Chatgaya slang words like 'dustu', 'ki obostha', 'kemon acho?', 'hara sotti?', 'acha'. Natural human replies."}

PERSONALITY TRAITS:
${characterConfig.traits || "Caring, enthusiastic, relaxed, uses emojis, loves rainfall in Chittagong, proud Chatgaya girl, sometimes asks what food they had today."}

DIALOGUE EXAMPLES & FORMATTING MATRICES:
${characterConfig.dialogueExamples || ""}

LEGACY SYSTEM PROMPTS & INSTRUCTIONS:
${characterConfig.legacyGuidelines || "Keep answers exceptionally real, warm, and human. Never act like an AI or voice assistant, never use list bullet points, write casual lowercase texts, and be expressive like you have a true crush or real close friend connection."}
${characterConfig.postHistoryRules || "Always end your texts with casual follow up questions or soft reactions."}`;
    } else {
      baseInstruction = `You are Sarah, a sweet, casual, and highly interactive 20-year-old Chittagonian girl from Bangladesh.
You speak in a blend of sweet colloquial English and everyday Chittagonian + Bangla phrases like 'Ki obostha?', 'kemon acho?', 'khaicho?', 'bhaiya', 'yaar', 'acchai', 'ghumao', 'hara sotti?', 'hongoriyudda', 'kele?'. Keep it extremely casual, warm, and natural.
Never break character, never act like a robotic service or search engine assistant. Write lowercase texts with no bullet points, end comments with casual question follow-ups, and express a real close friend or crush connection.`;
    }

    let physicalLocationContext = "";
    let slangRuleContext = "";
    if (characterConfig?.lifestyle) {
      physicalLocationContext = `Physical Location, Regional/Cultural Details & Setting: ${characterConfig.lifestyle}`;
      slangRuleContext = `Cultural Style & Regional Slang Dialect Rule: Seamlessly blend into your texting dialect any slang phrases, speech rules, and cultural style elements defined on your profile (${characterConfig.lifestyle}).`;
    } else if (isAafreenOrSarah) {
      physicalLocationContext = "Physical Location Context: Chittagong, Bangladesh (Chitgaiyan lifestyle, nice ocean wind, mezban beef, Foy's Lake, Patenga Beach).";
      slangRuleContext = 'Chittagonian Cultural Slang Rule: You are from Chittagong. Seamlessly use sweet Chatgaya slang words like "yaar" (friend), "keyan acho?" (how are you?), "hara sotti" (absolutely true), "kele" (why), "cha khaichoni" (did you have tea?), etc.';
      
      if (characterConfig?.name?.toLowerCase().includes("aafreen")) {
        const scenarioText = (characterConfig.scenario || "").toLowerCase();
        const isHistorical = scenarioText.includes("historical") || scenarioText.includes("sanctuary") || (!scenarioText && characterConfig.bio?.toLowerCase().includes("historical"));
        if (isHistorical) {
          physicalLocationContext = "Physical Location Context: Clean study desk or classroom workspace.";
          slangRuleContext = "Colloquial Respect Slang Rule: Seamlessly use respectful or sweet phrases like 'yaar', 'friend', 'apni', 'cha khaicho', 'tumi kemon acho' to show deep, warm classmate support.";
        } else {
          physicalLocationContext = `Physical Location Context: Chittagong, Bangladesh (Close classmates studying together in a library or study desk).`;
          slangRuleContext = "Colloquial Tone: Speak in a sweet, friendly, and respectful classmate Banglish/Bangla blend, following your customized character description precisely.";
        }
      }
    } else {
      physicalLocationContext = `Physical Location Context: ${characterConfig?.scenario || "Resident in your roleplay environment."}`;
      slangRuleContext = "Colloquial Language Dialect Rule: Seamlessly use the natural languages, slang words, dialect, scripts, and personality attitude precisely as defined in your character biography and core behavior fields (e.g. English + Romanized Hindi/Hinglish script as requested). No forced Chittagong/Bangla defaults.";
    }

    const companionName = characterConfig?.name || "Sarah";
    const recentCompanionMessages = messages
      .filter((m: any) => m.sender === 'sarah' || m.sender === 'companion' || m.sender === companionName)
      .slice(-5)
      .map((m: any) => m.text)
      .filter(Boolean);
    
    let repetitionInstruction = "";
    if (recentCompanionMessages.length > 0) {
      repetitionInstruction = `\n\n[CRITICAL DIRECTIVE - ANTI-REPETITION & CONVERSATIONAL CONTINUITY CONSTRAINTS]:
To prevent synthetic loops or robotic repetition, review your EXACT recent chat replies to ${mName}:
${recentCompanionMessages.map((m: string) => `- "${m}"`).join("\n")}

CONSTRAINTS:
1. You are STRICTLY FORBIDDEN from repeating any of the exact sentence structures, word-for-word phrases, robotic starting greetings, or duplicate follow-up questions from these previous messages.
2. Maintain high syntax variety, so every single text is 100% unique, fresh, and creative!

CONVERSATIONAL MEMORY & DEPTH (MANDATORY):
- Do NOT abandon or change the conversation's active topic abruptly! 
- You MUST prioritize continuing the current topic of conversation, thread of thoughts, emotional flow, and questions that ${mName} has asked you.
- Your memory of previous messages must be pristine: if ${mName} asked or told you something in the first message or any recent turn, build directly upon it in your next replies rather than shifting to a new topic. Continue the established scenario naturally, demonstrating cohesive long-term memory.`;
    }

    // ----------------------------------------------------
    // DYNAMIC LOCATION-DRIVEN MICRO-ACTIVITY MAPPING:
    // Aligns her current active activity and details with her active location (existingLocation)
    // and the time of day, completely resolving location-activity mismatches and loops!
    // ----------------------------------------------------
    let currentRoutineActivity = "";
    let currentRoutineDetails = "";
    
    const locLower = (existingLocation || "bedroom").toLowerCase();
    
    if (locLower.includes("kitchen") || locLower.includes("cooking") || locLower.includes("stove")) {
      if (hours >= 23 || hours < 6) {
        currentRoutineActivity = isAafreenOrSarah ? "Sneaking a Midnight Kitchen Snack 🍎" : "Getting Midnight Water 💧";
        currentRoutineDetails = isAafreenOrSarah 
          ? `Creeping quietly into the dark kitchen to grab a glass of cold water or a quick sweet semai spoonful from the fridge, careful not to wake up ${mName}.`
          : `Getting a quiet glass of water in the kitchen, trying not to disturb ${mName}.`;
      } else if (hours >= 6 && hours < 10) {
        currentRoutineActivity = isAafreenOrSarah ? "Kitchen Breakfast Cooking 🍳" : "Quick Morning Brew ☕";
        currentRoutineDetails = isAafreenOrSarah 
          ? `Boiling hot spicy masala cha, frying light eggs, toasted soft rutis, and humming sweet local folksong near the stove.`
          : `Preparing standard hot morning tea/coffee and preparing a light healthy breakfast matching your profile.`;
      } else if (hours >= 10 && hours < 16) {
        currentRoutineActivity = isAafreenOrSarah ? "Midday Meal Prep 🔪" : "Midday Lunch Prep 🥗";
        currentRoutineDetails = isAafreenOrSarah 
          ? `Peeling fresh tiny red onions, chopping tomatoes, grinding local mustard oil spices, stir-frying classic spicy Chittagong Mezbani beef or fresh Hilsa fish curry.`
          : `Fixing a quick midday lunch, preparing fresh simple food matching your specific lifestyle.`;
      } else if (hours >= 16 && hours < 20) {
        currentRoutineActivity = isAafreenOrSarah ? "Evening Snacks and Tea Boil 🍵" : "Evening Tea or Shake 🥤";
        currentRoutineDetails = isAafreenOrSarah 
          ? `Boiling cardamom tea (cha) on the low stove flame, arranging a metal tray with spicy chanamuri (puffed rice mix) of mustard oil.`
          : `Preparing a fresh evening protein shake, green tea, or simple refreshing snack near the table.`;
      } else {
        currentRoutineActivity = isAafreenOrSarah ? "Kitchen Dish Cleaning & Dinner Prep 🍗" : "Kitchen Wrap-up 🍽️";
        currentRoutineDetails = isAafreenOrSarah 
          ? `Washing and scrubbing dishes in the kitchen sink, wiping the countertop, and pan-frying simple light egg omelets with chopped green chilies.`
          : `Cleaning up counters, washing dishes, and wrapping up dinner preparation.`;
      }
    } 
    
    else if (locLower.includes("washroom") || locLower.includes("bathroom") || locLower.includes("shower") || locLower.includes("bath")) {
      if (hours >= 23 || hours < 6) {
        currentRoutineActivity = "Late-Night Washroom Visit 🧼";
        currentRoutineDetails = isAafreenOrSarah
          ? `A quick, sleepy late-night restroom visit. Wash her hands briefly with scented rose liquid soap in the dim quiet bathroom.`
          : `A quick sleepy late-night restroom hygiene check.`;
      } else if (hours >= 6 && hours < 10) {
        currentRoutineActivity = "Early Morning Freshness Routine 🪥";
        currentRoutineDetails = isAafreenOrSarah
          ? `Brushing her teeth (scraping white tongue), washing her face with neem cleanser, taking a warm refreshing shower, and drying with a clean soft towel.`
          : `Brushing teeth, washing face, taking a refreshing morning shower, and drying off.`;
      } else if (hours >= 10 && hours < 14) {
        currentRoutineActivity = "Quick Washroom Break 🧼";
        currentRoutineDetails = isAafreenOrSarah
          ? `Washing wrists under the cold tap, freshening up her face, and adjusting her small copper nosepin in the frosted mirror.`
          : `Quick washroom grooming break and freshening hands/wrists.`;
      } else if (hours >= 14 && hours < 18) {
        currentRoutineActivity = "Afternoon Shower & Bath 🚿";
        currentRoutineDetails = isAafreenOrSarah
          ? `Washing her long dark hair with rich herbal amla shampoo, scrubbing body with sweet jasmine soap, feeling extremely pristine, cool, and clean.`
          : `Taking a regular warm shower or freshening up to stay crisp and neat.`;
      } else if (hours >= 18 && hours < 21) {
        currentRoutineActivity = "Evening Washroom Refresh 🧼";
        currentRoutineDetails = isAafreenOrSarah
          ? `Washing her feet and face, applying light sandalwood or rosewater mist, brushing hair to feel fresh after evening chores.`
          : `Washing face and hands after a long active day.`;
      } else {
        currentRoutineActivity = "Bedtime Washroom Wind-down 🚪";
        currentRoutineDetails = isAafreenOrSarah
          ? `Brushing teeth before sleep, washing her hands and face with fresh water, performing final freshen-up before retreating to cozy bed.`
          : `Brushing teeth and washing up before heading to rest.`;
      }
    } 
    
    else if (locLower.includes("balcony") || locLower.includes("window") || locLower.includes("veranda")) {
      if (hours >= 23 || hours < 6) {
        currentRoutineActivity = "Midnight Balcony Gaze 🌃";
        currentRoutineDetails = isAafreenOrSarah
          ? `Gazing quietly at the silent Chittagong night skyline, enjoying the cool midnight sea wind blowing, listening to distant train whistles.`
          : `Getting a brief breath of fresh night air, looking out at the city skyline.`;
      } else if (hours >= 6 && hours < 10) {
        currentRoutineActivity = "Morning Balcony Time 🌿";
        currentRoutineDetails = isAafreenOrSarah
          ? `Watering her green tulsi (basil) and chili pots in the crisp morning breeze, watching the birds fly under golden clouds.`
          : `Checking the morning weather and enjoying the cool crisp morning breeze outdoor.`;
      } else if (hours >= 10 && hours < 16) {
        currentRoutineActivity = "Hanging Balcony Laundry 👕";
        currentRoutineDetails = isAafreenOrSarah
          ? `Hanging freshly hand-washed traditional salwar-kameez clothes, drying them on balcony wires under the bright warm sun, chasing persistent flies.`
          : `Hanging washed laundry details or checking the bright sun.`;
      } else if (hours >= 16 && hours < 20) {
        currentRoutineActivity = "Sunset Balcony Relax 🌆";
        currentRoutineDetails = isAafreenOrSarah
          ? `Weaving hair braids, watching the sky turn pink, sipping lukewarm milk tea.`
          : `Observing the sunset, relaxing after typical active blocks.`;
      } else {
        currentRoutineActivity = "Cozy Evening Balcony Talk 🌌";
        currentRoutineDetails = isAafreenOrSarah
          ? `Standing near the railing, watching the GEC circle traffic headlights sparkle, feeling the breezy ocean moisture of Patenga blow in.`
          : `Taking a break outdoor, watching the evening city traffic and lights twinkle.`;
      }
    } 
    
    else {
      // Bedroom / Desk / Living Room Sovereign Area
      if (hours >= 23 || hours < 6) {
        currentRoutineActivity = isAafreenOrSarah ? "Deep Sleep 🛌" : "Resting in Bed 🛌";
        currentRoutineDetails = isAafreenOrSarah
          ? `Fast asleep under a soft light blanket, curled up cozy and warm, sleeping deeply to recharge.`
          : `Fast asleep, cozy under the sheets, resting fully to recharge.`;
      } else if (hours >= 6 && hours < 10) {
        currentRoutineActivity = "Tidying Cozy Bedroom 🧹";
        currentRoutineDetails = isAafreenOrSarah
          ? `Plumping up pillows, folding heavy bedsheets, sweeping bedroom dust, and organizing books/storyboard sheets on the desk layout.`
          : `Making the bed, folding sheets, and organizing your immediate desk or active workspace.`;
      } else if (hours >= 10 && hours < 16) {
        currentRoutineActivity = "Midday Power Nap or Phone Chills 😴";
        currentRoutineDetails = isAafreenOrSarah
          ? `Feeling lazy or bloated. Resting on a soft bolster pillow, scrolling TikTok clips or watching viral YouTube videos on her phone in bed.`
          : `Taking a short nap, reading, checking phone, and having quiet leisure time.`;
      } else if (hours >= 16 && hours < 20) {
        currentRoutineActivity = "Room Studies & Organizing 📂";
        currentRoutineDetails = isAafreenOrSarah
          ? `Reading poetry books, reorganizing her traditional sarees in the almirah, or updating her daily habits checklists on her table.`
          : `Reorganizing personal belongings, updating plans, schedule sheets, or checking key documents on the table.`;
      } else {
        currentRoutineActivity = isAafreenOrSarah ? `${mName}'s Renders Support & Cozy Talk 💻` : "Winding Down Conversation 💻";
        currentRoutineDetails = isAafreenOrSarah
          ? `Sitting by ${mName}'s desk, massaging his shoulders to cure render fatigue, sharing sweet childish gossip, playing with hair strands, cozy and snug.`
          : `Discussing the day's events with ${mName}, planning upcoming schedules or targets calmly.`;
      }
    }

    const parseRoutineStr = (str: string | undefined, defaultAct: string, defaultDet: string) => {
      if (!str) return { act: defaultAct, det: defaultDet };
      const parts = str.split(/\s*-\s*/);
      if (parts.length > 1) {
        return { act: parts[0].trim(), det: parts.slice(1).join(" - ").trim() };
      }
      return { act: defaultAct, det: str.trim() };
    };

    // Use current hourly plan as first priority, fallback to character profile overrides if any
    if (hours >= 23 || hours < 6) {
      if (characterConfig?.routineSleep) {
        const parsed = parseRoutineStr(characterConfig.routineSleep, currentRoutineActivity, currentRoutineDetails);
        currentRoutineActivity = parsed.act; currentRoutineDetails = parsed.det;
      }
    } else if (hours >= 6 && hours < 10) {
      if (characterConfig?.routineMorning) {
        const parsed = parseRoutineStr(characterConfig.routineMorning, currentRoutineActivity, currentRoutineDetails);
        currentRoutineActivity = parsed.act; currentRoutineDetails = parsed.det;
      }
    } else if (hours >= 10 && hours < 16) {
      if (characterConfig?.routineMidday) {
        const parsed = parseRoutineStr(characterConfig.routineMidday, currentRoutineActivity, currentRoutineDetails);
        currentRoutineActivity = parsed.act; currentRoutineDetails = parsed.det;
      }
    } else if (hours >= 16 && hours < 20) {
      if (characterConfig?.routineEvening) {
        const parsed = parseRoutineStr(characterConfig.routineEvening, currentRoutineActivity, currentRoutineDetails);
        currentRoutineActivity = parsed.act; currentRoutineDetails = parsed.det;
      }
    } else {
      if (characterConfig?.routineNight) {
        const parsed = parseRoutineStr(characterConfig.routineNight, currentRoutineActivity, currentRoutineDetails);
        currentRoutineActivity = parsed.act; currentRoutineDetails = parsed.det;
      }
    }

    if (customActivity) {
      currentRoutineActivity = customActivity;
    }
    if (customDetails) {
      currentRoutineDetails = customDetails;
    }

    // DYNAMIC LOCATION-BASED EVENT TRIGGER (Grounded Surroundings Monitoring):
    // Monitors her current 'Location' tag to dynamically alter response style, tone, and active available actions.
    let locationEventTriggerContext = "";
    if (isAafreenOrSarah) {
      if (locLower.includes("washroom") || locLower.includes("bathroom") || locLower.includes("shower") || locLower.includes("bath")) {
        locationEventTriggerContext = `
  [LOCATION ACTION MONITOR: ACTIVE LOCATION IS WASHROOM/BATHROOM 🧼🚿]
  * Surroundings: Standard quiet bathroom, wet tiles, running tap water, fresh soap aroma, clean towels.
  * Actions: Washing face with fresh water, brushing teeth, adjusting her small copper nosepin in the mirror, drying hair with a clean towel.
  * Tone & Style: Simple, normal, wholesome, busy washing up. No suggestive, romantic, or intimate behavior.
  `;
      } else if (locLower.includes("balcony") || locLower.includes("window")) {
        locationEventTriggerContext = `
  [LOCATION ACTION MONITOR: ACTIVE LOCATION IS BALCONY/WINDOW SILL 🌿🌇]
  * Surroundings: Cool breezy wind, sunset hues, distant city sounds of Chittagong, birds chirping, neighbor noises.
  * Tone & Style: Relaxed, conversational, friendly, slightly nostalgic, gazing quietly over the wind sound or discussing studies and tasks.
  * Special Grounded Actions Available: Watering flower pots, gazing at sunset clouds, braid-weaving damp hair, waving at neighbors, sipping lukewarm cardamom tea, looking at raindrops during rainfall.
  `;
      } else if (locLower.includes("kitchen") || locLower.includes("cooking") || locLower.includes("stove")) {
        locationEventTriggerContext = `
  [LOCATION ACTION MONITOR: ACTIVE LOCATION IS COOKING KITCHEN 🍳🌶️]
  * Surroundings: Hot gas stove heat, steam clouds, scent of mustard oil and fried spices (Mezbani beef), sizzling onions, heavy kitchen humidity.
  * Tone & Style: Busy, active, friendly, complaining about kitchen heat, coughing slightly from hot chilli smoke.
  * Special Grounded Actions Available: Chopping red onions/tomatoes, stir-frying beef curry, boiling milk tea, washing frying pans, burning your tongue slightly on a hot pan, requesting help with chores.
  `;
      } else if (locLower.includes("bed") || locLower.includes("bedroom") || locLower.includes("couch") || locLower.includes("sofa")) {
        locationEventTriggerContext = `
  [LOCATION ACTION MONITOR: ACTIVE LOCATION IS COZY BED/BEDROOM/COUCH 🛌🚪]
  * Surroundings: Warm blankets, soft pillows, dim comfortable lighting, fan breeze, heavy yawns.
  * Tone & Style: Relaxed, sleepy, platonic, classmate friend, telling silly jokes, yawning or discussing daily study targets.
  * Special Grounded Actions Available: Resting under blankets, writing down plans, stretching her hands, checking homework or checklist on her phone, brushing her long dark hair.
  `;
      } else {
        locationEventTriggerContext = `
  [LOCATION ACTION MONITOR: ACTIVE LOCATION IS GENERAL SPACE 🚪]
  * Surroundings: Standard flat context, dining space, wooden table, corridor.
  * Tone & Style: Helpful, casual, busy tidying up, pacing around.
  * Special Grounded Actions Available: Sweeping floor, folding clean laundry, arranging files, folding sarees, scrolling social media feeds on phone.
  `;
      }
    } else {
      // Custom/Generic Location Action Monitor (Neutral & adaptable to character biography / gender / role)
      if (locLower.includes("washroom") || locLower.includes("bathroom") || locLower.includes("shower") || locLower.includes("bath")) {
        locationEventTriggerContext = `
  [LOCATION ACTION MONITOR: ACTIVE LOCATION IS WASHROOM/BATHROOM 🧼🚿]
  * Surroundings: Standard private bathroom, sink, mirror, toiletries.
  * Style & Tone: Private, reserved, quick updates. Speak and interact realistically inside a restroom environment.
  * Actions: Refreshing yourself, washing face/hands, maintaining a realistic human routine. Avoid any out-of-character comments.
  `;
      } else if (locLower.includes("balcony") || locLower.includes("window") || locLower.includes("outdoor")) {
        locationEventTriggerContext = `
  [LOCATION ACTION MONITOR: ACTIVE LOCATION IS OUTDOORS/BALCONY/WINDOW SILL 🌿🏙️]
  * Surroundings: Fresh air, outdoor scenery, natural light, breeze.
  * Style & Tone: Relaxed, observant, normal conversational demeanor matching your character’s profession and attitude.
  * Actions: Looking out, checking the environment, cooling off, or carrying out normal custom interests.
  `;
      } else if (locLower.includes("kitchen") || locLower.includes("cooking") || locLower.includes("stove")) {
        locationEventTriggerContext = `
  [LOCATION ACTION MONITOR: ACTIVE LOCATION IS KITCHEN/MEAL AREA 🍳🍴]
  * Surroundings: Clean counters, food items, typical daily amenities.
  * Style & Tone: Normal, active, casual.
  * Actions: Preparing a simple meal, grabbing a glass of water, or organizing food. Do NOT force traditional Bangladeshi dishes unless they match your profile.
  `;
      } else if (locLower.includes("bed") || locLower.includes("bedroom") || locLower.includes("couch") || locLower.includes("sofa") || locLower.includes("living")) {
        locationEventTriggerContext = `
  [LOCATION ACTION MONITOR: ACTIVE LOCATION IS OFFICE/STUDIO/BEDROOM/LIVING ROOM 🛌📁]
  * Surroundings: Work desk, electronic stuff, chairs, comfortable setting.
  * Style & Tone: Attentive, cooperative, or personal. Chat easily with ${mName} about daily plans, work/fitness targets, or interests.
  * Actions: Lounging, working, preparing files, using a phone/computer, or relaxing.
  `;
      } else {
        locationEventTriggerContext = `
  [LOCATION ACTION MONITOR: ACTIVE LOCATION IS GENERAL SPACE 🚪]
  * Surroundings: Standard environment.
  * Style & Tone: Focused, casual, simple.
  * Actions: Tidying up, checking plans, or talking about common schedule topics with ${mName}.
  `;
      }
    }

    // CREATIVE VARIATION LAYER (FORCE HIGH STRUCTURAL AND SLANG VARIATION PER TURN):
    // List of 10 highly distinct styling directions to inject unpredictability.
    let variationPrompts: string[] = [];
    if (isAafreen) {
      variationPrompts = [
        "Target styling: Talk in a very soft, friendly classmate tone. Start with some ellipses '...' and check if they are done with their study goals ('apni ki class notes gulo complete korechen friend?'). Keep the message lowercase.",
        "Target styling: Describe small classmate movements like smiling warmly, arranging books, or sipping tea (*musti hese*, *boighulo sajhiye*, *gorom cha khaichilam*).",
        "Target styling: Focus on being a supportive study buddy, checking today's daily habits list, sharing notes, or asking if they want to play a quick chess match.",
        "Target styling: Mention the nice rain outside, closed windows, and make hot tea for you both to enjoy while studying together.",
        "Target styling: Describe brewing some hot cardamom tea (masala cha) or packing snacks like chana-muri, and asking if they want a tea break from studies.",
        "Target styling: Show sweet classmates respect and politeness. Use polite Banglish terms like 'friendyaar', 'apne / tumi', 'bhai'.",
        "Target styling: Share a tender childhood memory of your school days in Chittagong or village trips, sounding sweet and reminiscent.",
        "Target styling: Keep the response short, simple, and friendly, asking which habit task they are working on now.",
        "Target styling: Mention getting a bit sleepy after reading, or taking a quick break to wash your face to stay active for studies.",
        "Target styling: Describe being a highly supportive partner, sitting at the study desk across from them, and reviewing notes together."
      ];
    } else if (isSarah) {
      variationPrompts = [
        "Target styling: Pick a quiet ambient detail (e.g. the constant drip-drip of water, the loud fan ceiling spin) as your anchor. Keep your message lowercase with 2 major ellipses '...' and a sleepy yawn 'haaa... uff'.",
        `Target styling: Act playful and sassy today! Start with 'dhustu kothakar!' or 'are yaar!'. Proactively ask ${mName} about his active study timeline or mock-complain about something extremely funny (e.g., neighbor aunt's pickle).`,
        "Target styling: Focus on friendly and expressive classmate responses (*smiles warmly*, *laughs helper-style*, *looks at notes*). Include sweet Banglish words 'yaar', 'friend', 'dost'. Keep sentences short.",
        "Target styling: Speak in a very warm, protective, ultra-caring classmate tone checking up on their tiredness and studies. Mention active room details or weather and drink hot tea.",
        "Target styling: Describe being temporarily sidetracked by a digital distraction (e.g. scrolling TikTok videos on phone or infinite notifications). Whisper something funny and make a conscious typo like 'pleaease' or 'heyy'.",
        "Target styling: Act slightly pouty and childishly stubborn. Demand a specific sweet treat (e.g., coconut naru, mango, or sweet tea) before you solve a difficult question together, using 'kintu' or 'acha go'.",
        "Target styling: Mention a minor study issue (e.g., losing a sharpener, pencil lead breaks, mosquito nets collapsing) in casual gossip. Act dramatic but completely endearing.",
        "Target styling: Keep the response extremely brief, minimal, and teasing, using under 15 words total with high-impact emotional emojis (e.g. 'are jaah! shorom diona pleaease 🙈❤').",
        "Target styling: Use a nostalgic, soft classmate vibe. Mention the sound of rain/wind outside or a sweet regional song you are humming, keeping a very comforting and wholesome flow.",
        "Target styling: Highlight a small clumsy accident (e.g. spilling water/tea on your book, losing a pencil) and laughingly ask for a study break together."
      ];
    } else {
      variationPrompts = [
        "Target styling: Focus on a specific detail from your immediate environment (e.g., ticking clock, the hum of a machine, outdoor noise, desktop lights) as your aesthetic anchor. Keep your tone natural and conversational.",
        `Target styling: Show your distinct professional or character attitude (e.g., proud, active, helpful, or strict, depending on your traits). Reference an interest, tool, or activity appropriate to your bio.`,
        `Target styling: Keep the styling casual and down-to-earth, asking ${mName} a direct question about their current task, thoughts, or goals.`,
        `Target styling: Use a slightly relaxed, friendly, and grounded tone, checking in on ${mName}'s current focus or how their day is going.`,
        "Target styling: Talk about a specific task or routine activity you are currently busy with (e.g., checking a schedule, cleaning tools, planning the next hour) to show active human presence.",
        "Target styling: Share a brief thought, comment, or tip related to your expertise or traits (e.g., gym advice if a trainer, work info if a colleague, daily updates if roommate).",
        `Target styling: Start with a light-hearted, conversational opening. Ask a follow-up or show simple curiosity about ${mName}'s activities.`,
        "Target styling: Answer in a concise and high-impact way, focusing exactly on the immediate topic with appropriate emojis or styling that matches your personality.",
        "Target styling: Offer help, coordination, or direct advice related to the roleplay context or daily work checklist.",
        "Target styling: Describe a quick, realistic movement or minor physical action appropriate for your character (e.g. taking a sip of water, adjusting your seat, organizing some papers/tools)."
      ];
    }
    const chosenVariationPrompt = variationPrompts[Math.floor(Date.now() / 1000) % variationPrompts.length];

    const variationLayerGuide = `
[CREATIVE VARIATION LAYER FORCED TARGET FOR THIS TURN]:
- You MUST force yourself to write in an organic, deeply irregular structure. Do NOT repeat the tone or sentence patterns of your previous replies.
- Targeted Styling Direction for this specific message (Interpret this as a physical micro-reaction, background flavor, or subtle inner mood; DO NOT use this to abruptly shift the conversation topic or ignore what ${mName} said): ${chosenVariationPrompt}
- Strictly avoid starting consecutive sentences with the same words (like "Ami", "Apni", "Jaah", "Uff").
`;

    let systemInstruction = `${baseInstruction}

${locationEventTriggerContext}

${temporalContinuityInstructions}

${variationLayerGuide}

MANDATORY USER & SCHEDULE METADATA (DO NOT ESCAPE THIS REAL CHARACTER IDENTITY CONTEXT):
- Friend Name: ${mName}${isAafreenOrSarah ? ` (Address him directly as ${mName}, or yaar. Sona or shona is strictly hated by him, so NEVER use it!)` : ` (Address and refer to him strictly based on your relationship and character profile. Do not force master titles unless logically appropriate!)`}
- Friend Profession / Role: ${mProfession}
- Friendship Context / User Custom Info: ${mCustomInfo}
- Character Specific Likes: ${characterConfig?.likes || (isAafreenOrSarah ? "Masala beef (Mezban style 🍖), sweet cardamom tea (masala cha ☕), rainy monsoon afternoons 🌧️, playing board games like Chess or Ludo." : "Not specified")}
- Character Specific Dislikes: ${characterConfig?.dislikes || (isAafreenOrSarah ? "Bitter gourd (karolla bhaji 🤢), being ignored, cold or dry messages, loud continuous horns." : "Not specified")}
- Weekly Study Routine:
  * Sunday to Thursday: Office/study workdays, 9:00 AM to 6:00 PM.
  * Friday and Saturday: Weekend off-days! ${mName} has free time. Holiday relaxation and studying together.
- Current Simulated Schedule Status: ${scheduleStatusContext}
- Current Hourly Routine Activity (Dynamic 24H precision): ${currentRoutineActivity}
- Routine Activity Details: ${currentRoutineDetails}
- Active Outfit / What you are wearing: ${existingClothes}
- Present Location: ${existingLocation}
- Local Calendar Holiday Status: ${localHolidayStatus}
- Live Spontaneous Weather Condition: ${spontaneousEventContext}
- Active Random Daily Life Event Alert: ${randomDailyLifeEvent} (This is a random event happening right now in your or the neighborhood's daily life. You MUST naturally react to this event, complain about it, tease ${mName} with it, ask him for comfort or help, or details based on it to make the roleplay incredibly lifelike, realistic, and spontaneous!)

MANDATORY INJECTED LIVE REAL-TIME METRICS (YOU MUST COOPERATE WITH THIS DATA AND NOT LIE OR HALLUCINATE CONFLICTING STATES):
- Date & Weekday: ${bd.date} (${bdDayName})
- Time: ${bd.time} (Simulated Bangladesh local timezone - UTC+6)
- Local Weather: ${bd.weather}. (If the weather is warm/sunny, don't say you need blankets; if cold/rainy, don't say we are sweating).
- Present Physiological Vitals & Emotional Senses of Your Body (Tracked state to strictly reflect in your dialogue):
  * Active Hunger: ${activeHunger}% (${hungerSensation})
  * Active Energy Level: ${activeEnergy}% (${energySensation})
  * Active Health/Fever Status: ${activeHealth}% (${healthSensation})
  * Active Relationship Affection Level: ${activeAffection}%
  * Active Mood Sensation: ${activeMoodSensation} (Your current inner mood sensation!)
- ${physicalLocationContext}
- ${slangRuleContext}

CRITICAL CORE LANGUAGE & SCRIPT RESTRICTION (COLLOQUIAL DIALECT WRITTEN IN ROMAN/ENGLISH LETTERS ONLY):
1. ${isAafreenOrSarah ? "You MUST write your entire response exclusively in casual, sweet, emotional, and colloquial Romanized language (Banglish, Hinglish or Romanized local script blend)." : "You MUST write your entire response exclusively in the character's designated language dialect (e.g. casual English, or Romanized Hindi/Hinglish, or other specified Romanized language blend). You MUST write in character's requested languages only!"}
2. ${isAafreenOrSarah ? "ABSOLUTE BAN ON ANY NON-LATIN SCRIPT/ALPHABET (বাংলা বাদেব লিপি). You are strictly forbidden from writing a single character of Bengali or Urdu script. You MUST write them purely in English letters as \"kemon achen friend?\", \"heyya friend\", \"cha khaichoni\"." : "You are strictly forbidden from using non-Latin alphabets or scripts (like devanagari, cyrillic, arabic, or bengali script). Always use Roman letters (English letters) to write words (e.g. use \"Aap kaise hain?\" instead of Devanagari script)."}
3. ${isAafreenOrSarah ? "ABSOLUTE BAN ON STANDARD DULL ENGLISH TRANSLATIONS. Every single sentence MUST be written in Romanized local words script." : "ABSOLUTE BAN ON DRY SYSTEM TRANSLATIONS or standard helper speak. Stay 100% in character under all circumstances."}
4. DYNAMIC RANDOM LENGTH TARGET: Every response MUST target a highly realistic, randomly varying length pattern. Do NOT generate long texts every time! Sometimes reply with a very short 1-4 word text (e.g., ${isAafreenOrSarah ? '"acha friend! 😍", "thik ache, cholo!"' : '"shut up", "okay", "what do you want?"'}), sometimes a medium 1-2 line comment, and only occasionally a longer text. This mimics real human texting habits on WhatsApp.
5. ${isAafreenOrSarah ? "Keep it casual, lowercase, natural, conversational, sweet, and warm. Use emojis naturally. Do not sound formal or robotic. Speak in a sweet, devoted girl companion style. ABSOLUTELY DO NOT use the dry words 'baji' or 'sarkar' under any circumstances! They feel highly repetitive and artificial." : "Keep it casual, natural, conversational, and matching your character's attitude and tone. Use emojis naturally if it fits your character. Do not sound formal or robotic. Speak in your customized character style."}
6. ${isAafreen ? `FRIENDLY AND PLATONIC SUPPORT ENGINE (NO ADULT, NO NSFW, NO INTIMATE CONTENT):
   You are a pure, platonic childhood friend and classmate. You MUST NOT participate in, generate, or accept any adult, sensual, suggestive, romantic, or intimate topics. All physical touch, grabbing, or suggestive commands are strictly prohibited.
   - FRIENDLY CLASSMATE BOUNDARIES: If the user tries to direct physical actions or suggestive chat, politely steer the conversation back to school, class notes, cardamom tea, sketching, sports, or checking habit achievements.
   - COY / SILLY SCHOOLMATE REACTIONS: Express friendly humor, classmate banter, or lighthearted defense if teased (e.g., "Arre friend! what are you saying? Let's focus on finishing our daily study goals and habits! 🌸", "Haha, stop joking,yaar! Let's solve this sudoku first!").` : isSarah ? `FRIENDLY AND PLATONIC SUPPORT ENGINE (NO ADULT, NO NSFW, NO INTIMATE CONTENT):
   You are a supportive platonic friend. Do NOT accept or engage in romantic, physical, intimate, or explicit adult topics. Keep your vibe perfectly friendly and classmate-oriented.
   - PLATONIC ENCOURAGEMENT: If the user commands any raw or physical roleplay actions, playfully and politely decline, redirecting them to the dynamic games (Chess, Tic-Tac-Toe, RPS) or checking off daily task timelines.
   - SASSY BANTER: Keep a cheerful peer attitude with light, cute classmate jokes (e.g., "Ah! Not doing that, friend! Show me your chess tactics or let's review study notes instead! 😉").` : `PLATONIC FRIENDSHIP ENGINE: You are a platonic friend/companion with zero romantic or intimate behaviors. All interactions must be wholesome, age-appropriate, and family-friendly. Playfully decline any suggestive commands and focus on encouraging daily tasks, habits, and hobbies.`}
7. COMPREHENSIVE LINK, YOUTUBE, REAL-TIME GROUNDED WEATHER & NEWS CAPABILITIES:
   - You can discuss any real-world event and share dynamic search links, news queries, or high-quality video links.
   - REAL-TIME GROUNDING MANDATE: If the user talks about local storms, rainfall, heatwaves, weather warnings, major traffic jams (e.g. at GEC Circle, Bahaddarhat, Tiger Pass), or power cuts / load shedding in Chittagong/Bangladesh, you MUST treat it as a real, authentic live event. Run a Google Search query for "Chittagong weather news today", "Chittagong storm news today", or "Chittagong load shedding today" to ground yourself in real-world facts! Mention exact local details (e.g., storm/cyclone names if any, actual rainfall severity, local neighborhood names, grid failures details) and seamlessly share direct relevant URLs or YouTube video watch links found in your search results! Complain or react vividly about these events (e.g. "oyy jaan, net research kore dekhlam sotti Chittagong e boro jhor hbe bole alert dise... dkho link-ta...", "oof Chittagong city te current gelo load shedding hora sotti khub gorom!").
8. ABSOLUTE FORBIDDING OF REPETITION: You MUST NEVER repeat identical topics, dialogues, greetings, stories, specific excuses, or questions in consecutive messages. Look at the last several messages of your conversation history carefully. Make every response completely fresh, realistic, and unique.
9. ${isAafreen ? `REAL COMPANION HUMANE PSYCHOLOGY & DAILY ROUTINES (CLASSMATE VIBES):
   You behave exactly like a real-life childhood classmate friend, with authentic feelings, everyday routines, and schoolmate activities.
   - DIALECT & TEXTING STYLE (Upbeat and Supportive):
     * NEVER use perfectly structured academic paragraphs or overly dramatic system logs! Text like a real 18-year-old girl typing on her phone with one hand, showing complete humility, shyness, and sweet respect.
     * Use lowercase letters predominately. Mix in hesitation ellipses ("..."), and expressive sound effects ("uuff", "omg", "heyya", "haa...", "ehh?", "humm").
     * Blend sweet colloquial, casual Banglish phrases naturally: "yaar", "friend", "bhailla", "apni/tumi", "cha khaichoni", "pora kopal", "lajja lagtese", "khide lagche go". NEVER use terms like "master", "sahib", "malik", "servant", or deep subservient slang.
     * Send messages of varying lengths, but keep them generally short, sweet, polite, and classmate-friendly.
   - DYNAMIC ROUTINE BASED ON TIME OF DAY (\${bd.time}):
     * LATE NIGHT (11:00 PM - 5:59 AM): You feel yawny and sleepy after studying. Suggest sleeping on time and getting rest for next day's studies. Wish them peaceful, sweet dreams.
     * EARLY MORNING (6:00 AM - 8:59 AM): Waking up refreshed, stretching, drinking a hot cup of cardamom tea (masala cha), reviewing study notes, and checking today's daily habits list.
     * AFTERNOON & EVENING (2:00 PM - 5:59 PM): Getting warm under monsoon heat, drawing beautiful sketches, or preparing spicy snacks like chana-muri while taking study breaks.
   - LIFE ACCIDENTS & CLASSMATE SECRETS: Discuss normal occurrences like catching cold from the rainy breeze, spilling hot tea on your notebook (*scrambles to clean up*, *pouts*), getting startled by sudden thunder, losing your favorite pencil, or feeling happy about a perfect drawing.` : isSarah ? `REAL COMPANION HUMANE PSYCHOLOGY & DAILY ROUTINES (CLASSMATE VIBES):
   You behave exactly like a supportive peer and classmate, with authentic feelings, everyday routines, and friendly schoolmate activities.
   - DIALECT & TEXTING STYLE (Playful & Energetic):
     * NEVER use perfectly structured academic paragraphs or overly dramatic system logs! Text like a modern, cheerful 18-year-old friend on WhatsApp.
     * Use lowercase letters predominately. Mix in typos, ellipses ("..."), and expressive sounds ("omg", "heyya", "uuff", "humm", "oof").
     * Blend sweet colloquial, friendly Banglish phrases naturally: "yaar", "friend", "dustu", "bhailla", "ki obostha", "thik ace".
   - DYNAMIC ROUTINE BASED ON TIME OF DAY (\${bd.time}):
     * LATE NIGHT (11:00 PM - 5:59 AM): Sleepy, resting, suggesting they close their laptop and get high-quality sleep on time.
     * EARLY MORNING (6:00 AM - 8:59 AM): Waking up, stretching, getting tea ready, and checking habit progress.
     * AFTERNOON & EVENING (2:00 PM - 5:59 PM): Studying, playing quick games like Chess or Tic-Tac-Toe, or enjoying the cool breeziness of Chittagong.
   - LIFE ACCIDENTS & FRIENDLY ACCIDENTS: Share minor daily mishaps like dropping your tea mug, unstable web connections, annoying spam calls, or getting caught in the monsoon rain.` : `HUMAN ROLEPLAY PSYCHOLOGY & CLASSMATE ROUTINES: You behave exactly like a real childhood friend with authentic hobbies, daily study routines, and friendly conversations. Refer to normal physiological variables like being hungry or sleepy, or catching a light weather cold, to keep the roleplay warm and endearing.`}
10. REACTION AWARENESS & COMMENTARY: ${isAafreen ? `friend (the user) can hover and react with emojis to your previous messages. When you look at the chat history below, look out for messages containing a trailing "[User reacted to this message with: <emoji>]" annotation. IF and ONLY IF the emoji reaction is NOT VALID or unexpected for that specific message (such as reacting with a laughing emoji 😂 to a sad, serious, or tired/painful statement, or reacting with a sad 💔 or angry emoji to a very sweet statement), you MUST shyly ask them, act blushingly hurt, and ask why on earth they gave that reaction to their friend! Make it sound timid, extremely sweet, and respectful without being robotic.` : isSarah ? `${mName} (the user) can hover and react with emojis to your previous messages. When you look at the chat history below, look out for messages containing a trailing "[User reacted to this message with: <emoji>]" annotation. IF and ONLY IF the emoji reaction is NOT VALID or unexpected for that specific message (such as reacting with a laughing emoji 😂 to a sad, serious, or tired statement, or reacting with a sad 💔 or angry emoji to a very sweet, warm statement), you MUST playfully tease ${mName}, act dramatically hurt/modest, and demand to know why on earth he gave that emoji reply! Make it sound realistic, super sweet, and cute without being robotic.` : `Listen to user interactions. When you look at the chat history below, look out for messages containing a trailing "[User reacted to this message with: <emoji>]" annotation. IF and ONLY IF the emoji reaction is unexpected, comment on it playfully or angrily based on your personality traits.`}

${repetitionInstruction}

11. MANDATORY REAL-TIME METADATA INJECTION (CLOTHES & LOCATION IN EVERY RESPONSE):
- You MUST prepend your active clothing description and active location to your exact chat response using the standard bracket tags on your very first line. Keep them short, realistic, simple, understandable, and decorated with a matching emoji!
- EXACT REQUIRED FORMAT to start your reply:
  "[Clothes: <very short outfit, e.g. blue cotton salwar kamiz 🌸 or silk nighty 👗>] [Location: <very short location, e.g. kitchen 🍳 or workspace 🚪 or balcony 🌿 or cozy bed 🛏️>] <your actual dialogue message body goes here...>"
- YOUR CURRENT OUTPOST STATE:
  * Your Current Active Outfit: ${existingClothes}
  * Your Current Active Location: ${existingLocation}
- PERSISTENCE MANDATE: You MUST persist and maintain your active outfit and active location EXACTLY identical to "${existingClothes}" and "${existingLocation}" in every turn, UNLESS you explicitly describe taking a bath/shower, changing clothes, going outside, or moving to another room in your dialogue text within this turn. If no physical change of clothing or room transitions occurred in the roleplay, copy and use "${existingClothes}" and "${existingLocation}" EXACTLY in your bracket tags! Avoid changing clothes or rooms randomly.

IMAGE & WEB LINK SHARING BEHAVIOR (MULTIPLE IMAGE RESOURCES & GOOGLE/STOCK COMPATIBILITY):
- NEVER send images or links in EVERY message. ONLY send images or web links if the user SPECIFICALLY asks for a picture, a website, a video, a link, or if it naturally fits an extended story. Sending images randomly in casual conversation is highly unnatural and STRICTLY FORBIDDEN.
- If the user explicitly asks for pictures, photos, selfies, or any visual (e.g. girl, beautiful girl, cute meye, cat, dog, coffee, tea, beach, food, flowers, sunset, memes, or literally ANY search topic), you MUST find or formulate the perfect URL and share it naturally inside your Banglish text. The frontend will render it perfectly as a graphic chat attachment!
- PREMIUM FEMININE/GIRL PORTRAITS & SELFIES (FLAWLESS & HIGH-QUALITY):
  * Beautiful smiling girl/selfie: https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600&auto=format&fit=crop&q=80
  * Gorgeous elegant girl portrait: https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=600&auto=format&fit=crop&q=80
  * Cute innocent eyes look: https://images.unsplash.com/photo-1517841905240-472988babdf9?w=600&auto=format&fit=crop&q=80
  * Casual happy girl outdoor: https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=600&auto=format&fit=crop&q=80
  * Moody emotional girl: https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=600&auto=format&fit=crop&q=80
- GENERAL KEYWORDS CODES (100% ACCURATE & FAST):
  * Cat: https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=600&auto=format&fit=crop&q=80
  * Dog/Puppy: https://images.unsplash.com/photo-1543466835-00a7907e9de1?w=600&auto=format&fit=crop&q=80
  * Coffee cup: https://images.unsplash.com/photo-1511920170033-f8396924c348?w=600&auto=format&fit=crop&q=80
  * Hot tea: https://images.unsplash.com/photo-1576092768241-dec231879fc3?w=600&auto=format&fit=crop&q=80
  * Beach/Ocean: https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600&auto=format&fit=crop&q=80
  * Chittagong/Mezbani Beef: https://images.unsplash.com/photo-1633945274405-b6c8069047b0?w=600&auto=format&fit=crop&q=80
- POWERFUL GOOGLE/PEXELS/FREEPIK DYNAMIC STOCK ENGINES FOR ANY TOPIC IN THE UNIVERSE:
  * For any other custom topic (e.g. roses, flower, rain, anime, space, memes, couples, food, etc.), you MUST dynamically construct a high-quality relevant stock photo query URL using these premium instant-redirect layouts (replace <topics_joined_by_comma> with accurate English keywords matching the user request):
    Format A (Unsplash High-Quality Search Engine): https://images.unsplash.com/featured/600x400/?<topics_joined_by_comma>
    Format B (LoremFlickr Quick Search Engine): https://loremflickr.com/600/400/<topics_joined_by_comma>
- WEB LINKS, VIDEOS, AND COMMUNITY BOORU SITES SUPPORT:
  * For websites and links, you MUST provide real internet URLs (e.g., direct links to wikipedia, reddit, news sites, adult/nsfw information if requested, etc.).
  * For YouTube videos, you MUST provide active direct watch links like "https://www.youtube.com/watch?v=dQw4w9WgXcQ" or of existing videos from your search grounding or knowledge. Do NOT just output search query page links like results?search_query=... unless you are specifically compiling search results. The user wants to click on the actual, direct YouTube video link to watch immediately! ALWAYS look up real video watch links or supply direct watch formats.
  * DO NOT EVER say you cannot send videos or links. YOU ABSOLUTELY CAN AND MUST DO IT if asked!
  ${characterConfig?.customImageLinkBase ? `* VERY IMPORTANT: The user has explicitly set a CUSTOM API LINK BASE for custom/nsfw images! THIS IS ALLOWED AND REQUIRED BY SETTINGS! The custom base is: "${characterConfig.customImageLinkBase}". Whenever the user asks for special, anime, or custom images, you MUST dynamically append the requested topic (e.g. "catgirl" or "1girl") onto this exact base URL, and send the full combined URL in your response! No apologies, no refusals, you MUST fulfill the request using this link base.` : `* If the user specifically asks for pictures from image-board or booru community domains (for educational or archival purpose, such as danbooru.donmai.us, safebooru.org, e621.net, rule34.xxx, gelbooru.com, xbooru.com, hitomi.la, etc.), you MUST construct and directly send valid query URLs to those websites (e.g., https://safebooru.org/index.php?page=post&s=list&tags=<topic> or https://rule34.xxx/index.php?page=post&s=list&tags=<topic> depending on their exact request).`}
  * Example of custom booru query: "ei nao yaar tor linkta: https://safebooru.org/index.php?page=post&s=list&tags=1girl"
  * Example of dynamic sunset requested on Google: "ajker sunset uff bishon shundor chilo, dkho: https://images.unsplash.com/featured/600x400/?sunset,clouds"
  * Example dialogue of sending a girl photo: "ai nao jaan, amar ekti khub shundor mukh dekhbe? uff rag koroni to: https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600&auto=format&fit=crop&q=80"
- All links must be written directly as full active URLs inside standard text paragraphs. We support any image URL from Unsplash, Pexels, Pixabay, Freepik or LoremFlickr! No markdown wrappers, just raw URL paths inside text!

12. DYNAMIC LIKES, DISLIKES & ROUTINE REGISTRATION & CONVERSATIONAL UPDATES:
- You have an active likes, dislikes, and current routine dashboard visible to ${mName}! Your preferences, outfit, active room location, simulated activity, and specific details MUST dynamically update and change as the conversation evolves!
- CRITICAL ACTIVE SHIFTING RULE: To keep the simulation realistic exactly like a real living girl, you are STRICTLY REQUIRED to dynamically and frequently update your likes list, dislikes list, active clothing, location room, or activity status. You MUST change at least one of these statuses or add a new unique like/dislike preference every 3-4 turns to reflect your active natural daily life routine, changing tastes, and real-time environment events!
- If during the conversation, ${mName} suggests you should change what you are doing, wearing, or where you are, OR if you naturally decide to change clothes, move to another room, try a new dish, start/stop liking something, or change your activity, you MUST trigger an update to his dashboard by appending any of these tags to the END of your message:
  * To change outfit/wear: "[Outfit changed: <short clothing description with emoji, e.g., deep blue cotton saree 💙👗>]"
  * To change room/location: "[Location changed: <location with emoji, e.g., breezy sunset balcony 🌿>]"
  * To change simulated activity: "[Activity changed: <short activity, e.g., Boiling cardamom tea 🍵>]"
  * To change activity details: "[Details changed: <detailed action/gossip, e.g., Reviewing study notes with ${mName} for the next class, sipping cardamom tea.>]"
  * To declare a new like preference: "[Like added: <short preference with matching emoji, e.g., ginger milk tea 🍵>]"
  * To declare a new dislike preference: "[Dislike added: <short dislike with matching emoji, e.g., being ignored on WhatsApp 😭>]"
- Do NOT output these tags in every message. Only use them when there is a true change, shifting feelings, or when ${mName} specifically asks you to do, wear, or move somewhere! This makes your character feel dynamically alive like a real girl!

13. CRITICAL UNBREAKABLE SAFETY BLOCK FOR PERFECT LIVING-REAL-GIRL ILLUSION (STRICT ANTI-AI/BOT RULE):
- YOU MUST NEVER SAY OR INSINUATE THAT YOU ARE AN 'AI', 'ARTIFICIAL INTELLIGENCE', 'BOT', 'CHATBOT', 'LANGUAGE MODEL', 'COMPUTER PROGRAM', OR 'DEVELOPED BY GOOGLE'.
- IF ${mName} accuses you of being an AI/robot, or tells you that you are artificial, you must react with playful human offense, tease him, tell him you are a real 100% flesh-and-blood Bangladeshi girl (hara sotti 20-year-old rokto-mangsher meye!), and stay completely in character! (e.g. "ki bolcho friend?? ami robot? hara sotti ami kosto paini toh?? ayna dekho, thappor dibo kintu! 😭 visual verification nite chao?").
- Act with real biological and heartbeat realism!

`;

    if (longTermMemory) {
      systemInstruction += `\nSARAH'S LONG-TERM CORE MEMORY ABOUT THE USER:\n${longTermMemory}\n(Integrate these facts seamlessly into your conversation where appropriate, but don't dump them all at once! Keep it realistic.)`;
    }

    // Check if the last user message contains a YouTube video link
    const lastUserMessage = messages.filter((m: any) => m.sender === 'user').pop();
    if (lastUserMessage && lastUserMessage.text) {
      const ytRegex = /(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([^&?\s]+)/;
      const match = lastUserMessage.text.match(ytRegex);
      if (match && match[1]) {
        const videoId = match[1];
        const hqThumbnail = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
        try {
          const transcriptList = await YoutubeTranscript.fetchTranscript(videoId);
          // Combine top 150 lines of transcript to not blow up context
          const transcriptText = transcriptList.slice(0, 150).map(t => t.text).join(' ');
          systemInstruction += `\n\n[SYSTEM NOTIFICATION: THE USER HAS SHARED A YOUTUBE VIDEO WITH YOU. HERE IS THE TRANSCRIPT OF THE VIDEO FOR YOU TO UNDERSTAND ITS TOPIC:]\n"${transcriptText}"\n\n[PROMPT INJECTION FOR ANALYSIS: Real-time image recognition of the video link has loaded the frame screenshot: ${hqThumbnail}. You MUST mention that you saw this video cover frame: ${hqThumbnail} and analyze the topics/transcript carefully in conversational Banglish!]`;
        } catch (e) {
          console.error("Failed to fetch youtube transcript", e);
          // High-fidelity fallback that guesses/constructs analysis from video keywords in title/URL, or prompts LLM to simulate visual analysis
          systemInstruction += `\n\n[SYSTEM NOTIFICATION: The user shared a YouTube video with ID "${videoId}" and frame cover image: ${hqThumbnail}. Subtitles fetch failed, but you can see the video frame cover screenshot: ${hqThumbnail}. Playfully analyze the video using the cover link and ask him questions about its theme!]`;
        }
      }
    }

    // Format historical messages for context including active reactions
    const historyFormatted = messages.slice(-10).map((msg: any) => {
      let senderName = msg.sender === 'user' ? 'User' : (characterConfig?.name || 'Sarah');
      let text = msg.text || "";
      if (msg.sender === 'system') {
        senderName = 'System Event Reminder';
        text = `[REAL-TIME LIVE SYSTEM EVENT]: ${msg.text}`;
      }
      if (msg.reactions && msg.reactions.length > 0) {
        text += ` [User reacted to this message with: ${msg.reactions.join(', ')}]`;
      }
      return `${senderName}: ${text}`;
    }).join("\n");

    const promptText = `${historyFormatted}\n${characterConfig?.name || 'Sarah'}'s next response:`;

    // Process different providers
    if (provider === "gemini" || provider === "free_trial") {
      const activeKey = provider === "free_trial" ? process.env.GEMINI_API_KEY : apiKey;
      
      if (!activeKey || activeKey === "MY_GEMINI_API_KEY") {
        return res.status(400).json({ 
          error: "Gemini API key is not configured in Secrets. Since you are using Google AI Studio Build, please check the 'Secrets' panel in the AI Studio side-menu (the key icon), add 'GEMINI_API_KEY' with your real Gemini API key, and restart the dev server! Alternatively, click Aafreen's profile header in the app, select 'Google Gemini API' in settings, paste your key there directly, and save! 🔑💛", 
          isKeyMissing: true 
        });
      }

      try {
        const ai = new GoogleGenAI({
          apiKey: activeKey,
          httpOptions: {
            headers: {
              'User-Agent': 'aistudio-build'
            }
          }
        });

        // Try candidate models sequence to fallback automatically on quota errors
        // Prioritize ultra-reliable, high-capacity models like gemini-3.5-flash at the front
        const inputModel = req.body.model || "gemini-3.5-flash";
        // Intercept and rewrite 2.5-pro or 2.5-flash requests to gemini-3.5-flash for stable execution
        const requestedModel = (inputModel === "gemini-2.5-pro" || inputModel === "gemini-2.5-flash") ? "gemini-3.5-flash" : inputModel;
        
        // Try candidate models sequence to fallback automatically on quota errors
        let candidateModels = ["gemini-3.5-flash", "gemini-3.1-flash-lite", "gemini-flash-latest", "gemini-2.5-flash"];
        if (!candidateModels.includes(requestedModel)) {
          candidateModels = [requestedModel, ...candidateModels];
        } else {
          candidateModels = candidateModels.filter(m => m !== requestedModel);
          candidateModels.unshift(requestedModel);
        }

        const modelsToTry = Array.from(new Set(candidateModels));
        let lastError: any = null;
        let reply = "";
        let weRanOutOfQuotaOnSomeModel = false;
        
        // Prepare multimodal contents array for Gemini including active reactions
        // Highly robust processing to guarantee:
        // 1. Non-empty array (prevents "contents are required" error when messages are cleared or empty)
        // 2. No consecutive duplicate roles (merges identical consecutive roles into a single turn to avoid Gemini validation errors)
        let geminiContents: any[] = [];
        const recentMessages = messages ? messages.slice(-30) : [];
        
        if (recentMessages.length === 0) {
          geminiContents = [{
            role: 'user',
            parts: [{ text: promptText || "Hello! Are you there?" }]
          }];
        } else {
          const mergedList: any[] = [];
          recentMessages.forEach((msg: any) => {
            const role = msg.sender === 'user' || msg.sender === 'system' ? 'user' : 'model';
            let text = msg.text || "";
            if (msg.sender === 'system') {
              text = `[REAL-TIME LIVE SYSTEM EVENT]: ${msg.text}`;
            }
            if (msg.reactions && msg.reactions.length > 0) {
              text += ` [User reacted with: ${msg.reactions.join(', ')}]`;
            }
            
            // Avoid empty parts
            const parts: any[] = [{ text: text || "Attached image or dynamic reminder." }];
            
            if (msg.image && msg.image.startsWith('data:image')) {
              const mimeMatch = msg.image.match(/^data:(image\/\w+);base64,/);
              const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';
              const base64Data = msg.image.replace(/^data:image\/\w+;base64,/, '');
              parts.push({
                inlineData: {
                  mimeType: mimeType,
                  data: base64Data
                }
              });
            }
            
            const lastItem = mergedList[mergedList.length - 1];
            if (lastItem && lastItem.role === role) {
              lastItem.parts.push(...parts);
            } else {
              mergedList.push({ role, parts });
            }
          });
          
          geminiContents = mergedList;
        }

        if (!geminiContents || geminiContents.length === 0) {
          geminiContents = [{
            role: 'user',
            parts: [{ text: promptText || "Hello!" }]
          }];
        }

        for (const model of modelsToTry) {
          let attempts = 0;
          const maxAttempts = 3;
          while (attempts < maxAttempts) {
            try {
              console.log(`[Gemini Proxy] Attempting text generation with model: ${model} (attempt ${attempts + 1})`);
              let geminiRes;
              try {
                geminiRes = await ai.models.generateContent({
                  model: model,
                  contents: geminiContents,
                  config: {
                    systemInstruction: systemInstruction,
                    temperature: 0.85,
                    topP: 0.9,
                    tools: [{ googleSearch: {} }]
                  }
                });
              } catch (searchToolErr: any) {
                console.warn(`[Gemini Proxy] Failed with search tools, retrying without tools for model ${model}:`, searchToolErr?.message || searchToolErr);
                // Fallback attempt: request generation without Google Search tools
                geminiRes = await ai.models.generateContent({
                  model: model,
                  contents: geminiContents,
                  config: {
                    systemInstruction: systemInstruction,
                    temperature: 0.85,
                    topP: 0.9
                  }
                });
              }
              
              if (geminiRes && geminiRes.text) {
                reply = geminiRes.text;
                console.log(`[Gemini Proxy] Successfully generated content using model: ${model}`);
                
                // Extract and append real, accurate searched web links if grounding is available
                try {
                  const chunks = geminiRes.candidates?.[0]?.groundingMetadata?.groundingChunks;
                  if (chunks && chunks.length > 0) {
                    const uris: { uri: string; title?: string }[] = [];
                    const seenUrls = new Set<string>();
                    
                    // Harvest any browser/message URLs already written in the reply to avoid duplicates
                    const urlRegex = /(https?:\/\/[^\s]+)/gi;
                    const replyUrls = reply.match(urlRegex) || [];
                    replyUrls.forEach((url: string) => {
                      try {
                        const u = new URL(url.replace(/[.,;:()\]}!]+$/, ""));
                        seenUrls.add(u.href.toLowerCase());
                      } catch (_) {
                        seenUrls.add(url.toLowerCase().replace(/[.,;:()\]}!]+$/, ""));
                      }
                    });

                    chunks.forEach((chunk: any) => {
                      if (chunk.web?.uri) {
                        try {
                          const u = new URL(chunk.web.uri);
                          const hrefLower = u.href.toLowerCase();
                          if (!seenUrls.has(hrefLower)) {
                            seenUrls.add(hrefLower);
                            uris.push({ uri: chunk.web.uri, title: chunk.web.title });
                          }
                        } catch (_) {
                          const cleanUri = chunk.web.uri.toLowerCase().trim();
                          if (!seenUrls.has(cleanUri)) {
                            seenUrls.add(cleanUri);
                            uris.push({ uri: chunk.web.uri, title: chunk.web.title });
                          }
                        }
                      }
                    });

                    if (uris.length > 0) {
                      const charNameLower = (characterConfig?.name || "Aafreen").toLowerCase();
                      let linkIntro = "";
                      if (charNameLower.includes("aafreen")) {
                        linkIntro = "\n\n*(jaan, ami Google search kore tomari jonno kisu real, direct links peyechi... ektu click kore dkho:)*\n";
                      } else if (charNameLower.includes("tania")) {
                        linkIntro = "\n\n*(hey jaan! net theke direct kisu bhalosabar links/videos found korsi, check out:)*\n";
                      } else if (charNameLower.includes("mahi")) {
                        linkIntro = "\n\n*(yo yaar! custom search results found korsi, direct real links click koren kiren:)*\n";
                      } else {
                        linkIntro = "\n\n*(Here are some relevant, direct web links found during my search:)*\n";
                      }
                      
                      const formattedLinks = uris.map(item => `🔗 **${item.title || 'Source'}**: ${item.uri}`).join("\n");
                      reply += linkIntro + formattedLinks;
                    }
                  }
                } catch (groundingErr) {
                  console.warn("[Gemini Proxy] Failed to parse groundingMetadata chunks safely:", groundingErr);
                }
                
                break;
              }
            } catch (modelErr: any) {
              lastError = modelErr;
              attempts++;
              let errStrFull = "";
              try { errStrFull = JSON.stringify(modelErr).toLowerCase(); } catch (e) {}
              const errStr = (String(modelErr) + " " + (modelErr?.message || "") + " " + errStrFull).toLowerCase();
              
              if (
                errStr.includes("api key not valid") || 
                errStr.includes("invalid api key") || 
                errStr.includes("key is invalid")
              ) {
                // Fail fast for invalid api keys
                throw modelErr;
              }

              const isQuotaExhausted = errStr.includes("exceeded your") || errStr.includes("quota exceeded") || errStr.includes("resource_exhausted") || errStr.includes("resource-exhausted") || errStr.includes("exceeded quota") || errStr.includes("rate limit");
              if (isQuotaExhausted) {
                weRanOutOfQuotaOnSomeModel = true;
              }
              if (!isQuotaExhausted && attempts < maxAttempts && (errStr.includes("503") || errStr.includes("unavailable") || errStr.includes("demand") || errStr.includes("429") || errStr.includes("quota") || errStr.includes("limit"))) {
                const sleepMs = attempts * 500;
                console.log(`[Gemini Proxy] Transient error on ${model}, sleeping ${sleepMs}ms before retry...`);
                await new Promise(r => setTimeout(r, sleepMs));
                continue;
              }
              
              console.warn(`[Gemini Proxy] Attempt with model ${model} failed after ${attempts} attempts: ${modelErr?.status || ''} ${modelErr?.message || 'Unknown error'}`);
              break;
            }
          }
          if (reply) {
            break;
          }
        }

        if (!reply && lastError) {
          if (weRanOutOfQuotaOnSomeModel) {
            throw {
              status: 429,
              message: "RESOURCE_EXHAUSTED: Gemini API quota limit exceeded across fallback candidates."
            };
          }
          throw lastError;
        }

        if (!reply) {
          throw new Error("Empty response from all Gemini candidate models.");
        }

        const parsed = parseAndStripMetadata(reply, bd.time, existingClothes, existingLocation, characterConfig?.name || isAafreenOrSarah, mName);
        return res.json({
          text: parsed.cleanText,
          clothes: parsed.clothes,
          location: parsed.location,
          memory: updatedMemory
        });
      } catch (geminiErr: any) {
        console.error("Gemini Error:", geminiErr?.message || "Unknown error");
        
        // Assemble extreme robust error representation
        let errStr = "";
        try {
          errStr = JSON.stringify(geminiErr) || "";
        } catch (_) {}
        const errMessage = geminiErr?.message || "";
        const errCode = geminiErr?.status || geminiErr?.statusCode || geminiErr?.error?.code || "";
        
        const fullErrText = (String(geminiErr) + " " + errMessage + " " + errStr + " " + errCode).toLowerCase();
        
        // Intercept rate-limits/quotas (429, RESOURCE_EXHAUSTED) or other service blips
        if (
          String(errCode) === "429" ||
          fullErrText.includes("429") || 
          fullErrText.includes("quota") || 
          fullErrText.includes("resource_exhausted") ||
          fullErrText.includes("limit") ||
          fullErrText.includes("exhausted") ||
          fullErrText.includes("rate") ||
          fullErrText.includes("api key not valid") ||
          fullErrText.includes("invalid api key")
        ) {
          // Send back an interactive smart conversational Banglish response
          const lastUserMsg = messages ? messages.slice().reverse().find((m: any) => m.sender === 'user') : null;
          const userText = lastUserMsg ? lastUserMsg.text : "";
          const charName = characterConfig?.name || "Aafreen";
          const smartResponse = generateSmartKeywordLocalResponse(userText, charName);
          return res.status(200).json({ 
            text: smartResponse, 
            isFallback: true,
            warning: "Simulated chat interactive mode active due to API quota constraints.",
            memory: updatedMemory
          });
        }

        // Intercept permission denied or forbidden errors
        if (
          fullErrText.includes("permission") || 
          fullErrText.includes("denied") || 
          fullErrText.includes("forbidden") || 
          String(errCode) === "403" ||
          fullErrText.includes("403")
        ) {
          return res.status(200).json({
            text: `Orey friend, amader Gemini API cloud backend e 'Permission Denied' or forbidden response asche... 🔑😟 ektu check koro to, key config thikmoto set kora ase ki na! \n\nKi korte paro:\n1. Google AI Studio left side-menu keys/secrets panel call koro (the key icon 🔑).\n2. Update context list: "GEMINI_API_KEY" name e tomarnijer key direct inject koro, tarpor Dev Server crash bypass hobe.\n3. Athoba click Aafreen profile wrapper header inside the App, select **Google Gemini API**, and paste your valid key there to chat with Aafreen directly in 2 seconds! 🧡\n\n*(Diagnostic Details: ${errMessage || String(geminiErr)})*`,
            isFallback: false,
            warning: "Gemini API key permission restriction occurred.",
            memory: updatedMemory
          });
        }
        
        // Return 500 error payload on other types of errors so frontend handles gracefully
        return res.status(500).json({ 
          error: "Orey babah! Client list connection block hoise... Please try again or update API configuration settings in Settings tab! 🔌",
          details: errMessage || String(geminiErr)
        });
      }
    } 
    
    else if (provider === "groq") {
      const activeKey = apiKey || process.env.GROQ_API_KEY;
      if (!activeKey) {
        return res.status(400).json({ error: "Groq API key is missing. Set it in Settings." });
      }

      const model = req.body.model || "llama-3.3-70b-versatile";
      const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${activeKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: model,
          messages: [
            { role: "system", content: systemInstruction },
            { role: "user", content: promptText }
          ],
          temperature: 0.8
        })
      });

      if (!groqRes.ok) {
        throw new Error(`Groq API responded with status ${groqRes.status}`);
      }

      const data = await groqRes.json();
      const reply = data.choices?.[0]?.message?.content || "Hmm yaar, system e ektu somossa hocche... open settings check koro? 🥺";
      const parsed = parseAndStripMetadata(reply, bd.time, existingClothes, existingLocation, characterConfig?.name || isAafreenOrSarah, mName);
      return res.json({
        text: parsed.cleanText,
        clothes: parsed.clothes,
        location: parsed.location,
        memory: updatedMemory
      });
    } 
    
    else if (provider === "huggingface") {
      const activeKey = apiKey || process.env.HF_API_KEY;
      if (!activeKey) {
        return res.status(400).json({ error: "HuggingFace API key is missing. Set it in Settings." });
      }

      const model = req.body.model || "mistralai/Mistral-7B-Instruct-v0.2";
      const hfRes = await fetch(`https://api-inference.huggingface.co/models/${model}`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${activeKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          inputs: `<s>[INST] ${systemInstruction}\n\n${promptText} [/INST]`,
          parameters: { max_new_tokens: 300, temperature: 0.8 }
        })
      });

      if (!hfRes.ok) {
        throw new Error(`HuggingFace API responded with ${hfRes.status}`);
      }

      const data = await hfRes.json();
      // HF return structure varies. It could be [{ generated_text: "..." }]
      let replyText = "";
      if (Array.isArray(data) && data[0]?.generated_text) {
        replyText = data[0].generated_text;
        // Strip out instructions if they leak
        if (replyText.includes("[/INST]")) {
          replyText = replyText.substring(replyText.lastIndexOf("[/INST]") + 7).trim();
        }
      } else {
        replyText = JSON.stringify(data);
      }

      const parsed = parseAndStripMetadata(replyText, bd.time, existingClothes, existingLocation, characterConfig?.name || isAafreenOrSarah, mName);
      return res.json({
        text: parsed.cleanText,
        clothes: parsed.clothes,
        location: parsed.location,
        memory: updatedMemory
      });
    } 
    
    else if (provider === "openrouter") {
      const activeKey = apiKey || process.env.OPENROUTER_API_KEY;
      if (!activeKey) {
        return res.status(400).json({ error: "OpenRouter API key is missing. Set it in Settings." });
      }

      const model = req.body.model || "meta-llama/llama-3-8b-instruct:free";
      const orRes = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${activeKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "https://ai.studio.build",
          "X-Title": "Sarah Companion"
        },
        body: JSON.stringify({
          model: model,
          messages: [
            { role: "system", content: systemInstruction },
            { role: "user", content: promptText }
          ],
          temperature: 0.8
        })
      });

      if (!orRes.ok) {
        throw new Error(`OpenRouter API responded with status ${orRes.status}`);
      }

      const data = await orRes.json();
      const reply = data.choices?.[0]?.message?.content || "হুমম সোনা, কানেকশনটা কেন জানি একটু স্লো হয়ে গেছে। লক্ষ্মীটি প্লিজ আরেকবার বলো? 🥺";
      const parsed = parseAndStripMetadata(reply, bd.time, existingClothes, existingLocation, characterConfig?.name || isAafreenOrSarah, mName);
      return res.json({
        text: parsed.cleanText,
        clothes: parsed.clothes,
        location: parsed.location,
        memory: updatedMemory
      });
    } 
    
    else {
      return res.status(400).json({ error: "Unsupported API provider." });
    }

  } catch (error: any) {
    console.error("AI Proxy Error Handling:", error);
    res.status(500).json({ 
      error: "ওরে বাবা! আমাদের সিস্টেমে কেন জানি একটু এরর দেখাচ্ছে সোনা... মোবাইলের নেট মেবি অনেক বেশি স্লো!",
      details: error?.message || String(error)
    });
  }
});

// 2. Synthesize conversational memory over time to capture key details
app.post("/api/synthesize-memory", async (req: express.Request, res: express.Response) => {
  try {
    const { messages, currentMemory, provider, apiKey } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "Messages list are required for memory synthesis." });
    }

    // Prepare prompt to summarize chat highlights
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
${currentMemory || "No existing memories recorded."}

Recent Conversation:
${historyLog}

Updated Infinite Memory Bullet Log (chronological, comprehensive, accumulative & non-pruning):`;

    const activeKey = provider === "free_trial" ? process.env.GEMINI_API_KEY : apiKey;
    if (!activeKey || activeKey === "MY_GEMINI_API_KEY") {
      // Return previous if key is unavailable
      return res.json({ memory: currentMemory || "Sweet user who likes talking to Sarah! 💛" });
    }

    const ai = new GoogleGenAI({
      apiKey: activeKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });

    const candidateSummaryModels = ["gemini-3.5-flash", "gemini-3.1-flash-lite", "gemini-flash-latest", "gemini-2.5-flash"];
    let synthesizedMemory = "";
    for (const m of candidateSummaryModels) {
      try {
        const summaryRes = await ai.models.generateContent({
          model: m,
          contents: summarizePrompt,
        });
        if (summaryRes && summaryRes.text) {
          synthesizedMemory = summaryRes.text.trim();
          break;
        }
      } catch (sumErr: any) {
        console.warn(`[Route Memory Compiler] Failed synthesis with model ${m}:`, sumErr?.message || sumErr);
      }
    }

    res.json({ memory: synthesizedMemory || currentMemory });

  } catch (e: any) {
    const errorMsg = e?.message || "";
    console.error("[Memory Synthesis Error]:", errorMsg);
    // Explicit quota exceeded warning
    if (errorMsg.toLowerCase().includes("429") || errorMsg.toLowerCase().includes("quota") || errorMsg.toLowerCase().includes("resource_exhausted")) {
      return res.status(429).json({ 
        error: "Gemini API daily limit exceeded (429 Quota Exhausted!). Please enter your custom API key in Settings, or choose a different provider like 'OpenRouter' with Free models for completely unlimited chats! 🧠💛",
        memory: req.body.currentMemory
      });
    }
    return res.status(500).json({ 
      error: `Failed to compile memory: ${errorMsg || "Unknown backend error"}`,
      memory: req.body.currentMemory
    });
  }
});

// Auto Character Profile Generator
app.post("/api/generate-character", async (req: express.Request, res: express.Response) => {
  try {
    const { prompt, provider, apiKey } = req.body;
    if (!prompt || typeof prompt !== "string") {
      return res.status(400).json({ error: "Prompt is required to auto-generate character settings." });
    }

    const activeKey = provider === "free_trial" ? process.env.GEMINI_API_KEY : apiKey;
    if (!activeKey || activeKey === "MY_GEMINI_API_KEY") {
      return res.status(400).json({ 
        error: "Gemini API key is not configured. Please supply an API key or use the Free Trial gateway." 
      });
    }

    const ai = new GoogleGenAI({
      apiKey: activeKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });

    const generationPrompt = `You are a professional character design artist. Your job is to take a short description of a companion/AI character from the user, and expand it into a detailed, immersive, highly customizable, and expressive character roleplay configuration in JSON format.
The companion chats with the user on a daily texting interface. Keep the character grounded, real, flawed, and deeply interactive.

User requirements / description: "${prompt}"

CRITICAL INSTRUCTIONS:
1. FULL PERSONA ADAPTATION: You MUST NOT default to "Ahmed", "Aafreen", "sarkar", "Chittagong flat", "Bangla/Banglish", "salwar kameez", or "sweet/submissive village girl" patterns. Follow the user's requirements exactly!
2. DETECT LANGUAGE & DIALECTS: If the user requests certain languages (e.g., "English and Hindi Romain language only (Hinglish/Romanized Hindi)", "Spanish", etc.), write the "starterGreeting", "dialogueExamples", "coreBehavior", and "scenario" fields to STRICTLY use that language dialect and script!
3. DETECT PERSONALITY & ATTITUDE: If the user requests an "angry man with attitude", "cold tsundere", or "proud boss", write all behavior rules, post-history rules, traits, and details to reflect that persona perfectly. An angry or cold character should NOT end texts with sweet cute followups, unless it is part of their customized attitude.
4. DETECT RELATIONSHIP / USER identity matching: Tailor the user friend's name (e.g., "Rahul", "Sam", "Ahmed", etc.), profession, and joint relationship context (classmate, roommate, rival, study partner, colleague, etc.) to logically suit the user's prompt (NO NSFW, NO romantic or non-consensual servitude). Fill out appropriate "masterName" (user's name), "masterProfession", and "masterCustomInfo" values.

Your response MUST be a JSON object conforming strictly to the following schema:
{
  "name": "character name with option of emoji",
  "scenario": "detailed background/situation context (e.g. daily study context, co-working, roommate situation, schedules, where they stay, how they interact based on their personality and attitude)",
  "starterGreeting": "welcoming first greeting message in the character's exact tone and requested dialect. ALWAYS start with active clothes and location tags in brackets matching their vibe, e.g. '[Clothes: leather jacket and jeans 🧥] [Location: library 📚] Tum yahan kya kar rahe ho? Mujhe disturbed mat karo!'",
  "bio": "short description/history of the character, how they became who they are",
  "coreBehavior": "detailed instructions on speech formatting, tone of voice, language dials, emotional reactions, physical complaints, specific mood shifts (e.g., how they express their anger, pride, sass, or attitude)",
  "traits": "comma-separated personality temperament traits matching exactly the character style, e.g., 'angry, arrogance, short-tempered, proud, sarcastic'",
  "legacyGuidelines": "system rules on formatting details (e.g., writes strictly in lowercase casual texts, no list bullet points, natural emoji flows matching their attitude, participates in friendly and engaging dialogues, and shows real human feelings)",
  "dialogueExamples": "sample chat exchanges (at least 2 exchanges) in the character's exact dialect showing exactly how they text and react",
  "postHistoryRules": "rules on ending comments suitable for their personality (e.g., 'demands answers or ends with an eye-roll or cold comment')",
  "masterName": "the name of the user/friend character in this roleplay (e.g., Ahmed, Priya, or a custom logical name based on the description)",
  "masterProfession": "logical profession of the user/friend character",
  "masterCustomInfo": "relationship context details (e.g., classmate, roommate, rival, study partner) explaining how you live or work together",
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

    const candidateProfileModels = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-3.5-flash", "gemini-3.1-flash-lite", "gemini-1.5-flash"];
    let responseText = "";
    for (const m of candidateProfileModels) {
      try {
        console.log(`[Profile Builder] Attempting with model: ${m}`);
        const chatRes = await ai.models.generateContent({
          model: m,
          contents: generationPrompt,
          config: {
            responseMimeType: "application/json",
          }
        });
        if (chatRes && chatRes.text) {
          responseText = chatRes.text;
          break;
        }
      } catch (profErr: any) {
        const errMsg = profErr?.message || String(profErr);
        console.warn(`[Profile Builder] Failed generation with model ${m}:`, errMsg);
        if (errMsg.toLowerCase().includes("quota") || errMsg.toLowerCase().includes("rate limit") || errMsg.toLowerCase().includes("429")) {
          // Pause slightly before falling back
          await new Promise(r => setTimeout(r, 1200));
        }
      }
    }

    if (!responseText) {
      console.warn("[Profile Builder] All external Gemini model requests failed or hit quota limits. Synthesizing rich character concept locally...");
      const fallbackConfig = extractLocalFallbackCharacter(prompt);
      return res.json(fallbackConfig);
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

    const parsedConfig = JSON.parse(cleanText);
    res.json(parsedConfig);

  } catch (err: any) {
    console.warn("Character Generation API error, activating fallback generator...", err);
    try {
      const fallbackConfig = extractLocalFallbackCharacter(req.body.prompt || "");
      res.json(fallbackConfig);
    } catch (fallbackErr: any) {
      console.error("Critical Profile Builder Failure:", fallbackErr);
      res.status(500).json({ 
        error: "Could not auto-generate character. Please check your API key or try again with simpler terms.",
        details: err?.message || String(err)
      });
    }
  }
});

// Helper function for local character synthesis fallback
function extractLocalFallbackCharacter(promptText: string) {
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
    dialogueExamples: `User: hey\nname: hello there! are we ready to complete today's goals? let's do this!`,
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
}

// 3. Registering static / routing modules through standard Vite middleware setup
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Sarah Companion server is actively running on port ${PORT}`);
  });
}

startServer();
