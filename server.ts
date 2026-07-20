import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

// Helper to resolve paths safely in both ESM and CJS contexts
const getDirname = () => {
  try {
    const __filename = fileURLToPath(import.meta.url);
    return path.dirname(__filename);
  } catch {
    return __dirname;
  }
};
const __dirname_resolved = getDirname();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Lazy-initialize Gemini Client
  let aiClient: GoogleGenAI | null = null;
  function getGeminiClient(): GoogleGenAI | null {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY" || apiKey.trim() === "") {
      return null;
    }
    if (!aiClient) {
      aiClient = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });
    }
    return aiClient;
  }

  // Offline story state handler for fallback mode
  const OFFLINE_STORY_STEPS: Record<string, any> = {
    "Misty Borderlands": {
      narration: "You open your eyes to the sound of crashing waves against basalt rocks. A heavy silver fog clings to the waters of Dela, smelling of ozone and wet pine. Etched onto your left forearm is a glowing faint blue symbol—the sign of the Warden. Nearby, an old wooden rowboat lies splintered, and a narrow stone path leads upwards into the rocky highlands.",
      suggestedActions: [
        "Examine the glowing blue symbol on your arm closely.",
        "Search the splintered ruins of the rowboat for salvage.",
        "Ascend the steep stone path toward the pine-capped highlands.",
        "Rest on the rocks to recover your breath and gather your senses."
      ],
      location: "Misty Borderlands",
      activeQuest: "Discover the meaning of the symbol",
      hpChange: 0,
      energyChange: 0,
      itemsAdded: [],
      itemsRemoved: [],
      statChanges: { str: 0, agi: 0, wit: 0, cha: 0 }
    }
  };

  // Simple rule-based offline GM engine
  function runOfflineGM(playerState: any, action: string): any {
    const normAction = action.toLowerCase();
    
    let narration = "";
    let suggestedActions: string[] = [];
    let nextLocation = playerState.location;
    let nextQuest = playerState.activeQuest;
    let hpChange = 0;
    let energyChange = -10; // basic exertion
    let itemsAdded: string[] = [];
    let itemsRemoved: string[] = [];
    let statChanges = { str: 0, agi: 0, wit: 0, cha: 0 };

    if (playerState.location === "Misty Borderlands") {
      if (normAction.includes("symbol") || normAction.includes("arm") || normAction.includes("examine")) {
        narration = "You study the symbol. It hums with a faint, warm vibration under your skin. Your memories are hazy, but you know this mark belongs to the Ancient Wardens of Dela. As you trace the lines, a brief vision of a grand stone circle on a high ridge flashes in your mind. The hum boosts your mental clarity.";
        suggestedActions = [
          "Head up the stone path to find the high ridge.",
          "Scavenge the splintered rowboat.",
          "Shout into the fog to see if anyone is nearby.",
          "Attempt to channel the symbol's energy to heal yourself."
        ];
        statChanges.wit = 1;
        nextQuest = "Find the high ridge stone circle";
      } else if (normAction.includes("boat") || normAction.includes("search") || normAction.includes("scavenge")) {
        narration = "You sifting through the damp planks of the rowboat. Beneath a wet fishing net, you find an old leather satchel containing some dried highland berries and a brass compass with a cracked face. The needle spins wildly before pointing toward the high hills.";
        suggestedActions = [
          "Ascend the steep stone path.",
          "Eat the dried highland berries to restore energy.",
          "Examine the glowing symbol on your arm.",
          "Wait quietly under the rocks."
        ];
        itemsAdded = ["Highland Berries", "Cracked Brass Compass"];
      } else if (normAction.includes("ascend") || normAction.includes("path") || normAction.includes("hills") || normAction.includes("ridge")) {
        nextLocation = "Highland Ridges";
        narration = "You climb the wet stone path. The altitude rises quickly, and the salt-smell of the shore is replaced by the crisp scent of highland pines. Through the parting mist, you spot a majestic stone circle standing atop a windswept hill. However, blocking the archway is a large, gray-furred highland goat with moss-covered horns, looking highly territorial.";
        suggestedActions = [
          "Try to soothe the moss-horn goat with quiet words (CHA check).",
          "Look for a steep path to climb around the goat (AGI check).",
          "Brandish a weapon or shout aggressively to frighten it off (STR check).",
          "Inspect the stones from a distance to find another entryway (WIT check)."
        ];
        nextQuest = "Pass the territorial moss-horn goat";
      } else {
        narration = "You sit back on the damp basalt. The cold mist seeps into your cloak, but the rest restores your energy. The winds of Dela howl, carrying a melody that sounds almost like a distant voice calling your name.";
        suggestedActions = [
          "Ascend the steep stone path.",
          "Examine the symbol on your arm.",
          "Search the shattered rowboat.",
          "Try to follow the direction of the calling voice."
        ];
        energyChange = 15;
        hpChange = 5;
      }
    } else if (playerState.location === "Highland Ridges") {
      if (normAction.includes("soothe") || normAction.includes("quiet") || normAction.includes("goat")) {
        if (playerState.stats.cha >= 11) {
          narration = "With a gentle voice and open hands, you approach the massive beast. It snorts, smelling the air, then relaxes its head. It nudges your hand with its mossy horn and steps aside, letting you enter the stone circle safely. You feel more confident in your speech.";
          suggestedActions = [
            "Enter the ancient stone circle.",
            "Inspect the glyphs carved into the monoliths.",
            "Climb the highest stone to get a panoramic view of Dela.",
            "Rest under the shelter of the stones."
          ];
          statChanges.cha = 1;
          nextQuest = "Investigate the stone circle";
        } else {
          narration = "You speak softly, but your voice trembles. The goat interprets your approach as a threat, charges, and clips you with its heavy mossy horn before you scramble behind a boulder. You take some damage but are safe for now.";
          suggestedActions = [
            "Try to find a way around the goat (AGI check).",
            "Decipher the stones from afar (WIT check).",
            "Throw a stone to distract the goat.",
            "Retreat down to the Misty Borderlands."
          ];
          hpChange = -15;
        }
      } else if (normAction.includes("around") || normAction.includes("steep") || normAction.includes("climb")) {
        narration = "You scale the slippery, steep crags flanking the path. Your boots lose grip for a split second, but your reflexes pull you up. You bypass the goat completely, arriving at the base of the massive standing stones.";
        suggestedActions = [
          "Enter the ancient stone circle.",
          "Inspect the glyphs carved into the monoliths.",
          "Search the brush near the stones for hidden items.",
          "Rest inside the monument."
        ];
        statChanges.agi = 1;
        nextQuest = "Investigate the stone circle";
      } else if (normAction.includes("enter") || normAction.includes("circle") || normAction.includes("stone")) {
        nextLocation = "Whispering Stone Circle";
        narration = "You step into the center of the megaliths. The wind dies down to an absolute hush inside the circle. In the center sits an altar of pure white stone, reflecting the silver sky. Carved into it is a recess shaped exactly like the symbol on your arm, glowing with a soft white aura.";
        suggestedActions = [
          "Place your arm with the symbol onto the altar's recess.",
          "Inspect the white stone altar for any hidden traps.",
          "Look around the circle's perimeter for other clues.",
          "Rest on the altar to recover your strength."
        ];
        nextQuest = "Activate the white altar";
      } else {
        narration = "You keep your distance from the territorial goat. You notice that the fog is getting thicker, and you'll need to act soon before you lose all visibility in the highlands.";
        suggestedActions = [
          "Try to soothe the goat (CHA check).",
          "Climb around the goat (AGI check).",
          "Throw a rock to lure it away.",
          "Go back down to the Misty Borderlands."
        ];
      }
    } else if (playerState.location === "Whispering Stone Circle" || playerState.location === "Whispering Stones") {
      if (normAction.includes("place") || normAction.includes("recess") || normAction.includes("altar") || normAction.includes("symbol")) {
        narration = "You place your glowing arm against the altar. Instantly, a pulse of pure, warm magical energy shoots up your arm and radiates through your entire body. The ancient monoliths ignite with blazing blue runes. The silver fog parts, revealing the vast, beautiful, uncharted lands of Dela below—forests of amber leaves, sparkling lakes, and the spire of the Elder Ruins. You feel fully revitalized, and your quest has truly begun!";
        suggestedActions = [
          "Set off down the mountain toward the Amberwood Forest.",
          "Head toward the sparkling Sapphire Waters.",
          "Examine the glowing white altar which has opened a hidden compartment.",
          "Stay here and study the ancient celestial map glowing in the sky."
        ];
        nextQuest = "Explore the wider lands of Dela";
        hpChange = 100 - playerState.hp; // Fully heal
        energyChange = 100 - playerState.energy; // Fully restore energy
        itemsAdded = ["Warden Emblem"];
      } else if (normAction.includes("compartment") || normAction.includes("hidden") || normAction.includes("examine")) {
        narration = "You examine the white altar. A secret panel has slid open at its base, revealing a perfectly preserved silver flask containing a luminous, sparkling elixir of the ancients.";
        suggestedActions = [
          "Take the Ancient Luminous Elixir.",
          "Set off toward the Amberwood Forest.",
          "Set off toward the Sapphire Waters.",
          "Inspect the glowing runes on the surrounding stones."
        ];
        itemsAdded = ["Luminous Elixir"];
      } else {
        narration = "You stand inside the silent sanctuary. The air is warm and peaceful, a stark contrast to the misty cold cliffs outside.";
        suggestedActions = [
          "Place your arm onto the altar's recess.",
          "Examine the altar closely.",
          "Walk down the eastern slope toward the valley.",
          "Meditate in the center of the circle."
        ];
      }
    } else {
      // Standard generic response for any custom locations
      narration = `You venture deeper into ${playerState.location}. The rugged highland beauty of Dela is both breathtaking and dangerous. You manage to make steady progress, keeping your wits about you.`;
      suggestedActions = [
        "Search the immediate surroundings for supplies.",
        "Set up a temporary camp to rest.",
        "Travel further along the main trail.",
        "Check your maps and compass to plan your next moves."
      ];
    }

    return {
      narration,
      suggestedActions,
      location: nextLocation,
      activeQuest: nextQuest,
      hpChange,
      energyChange,
      itemsAdded,
      itemsRemoved,
      statChanges
    };
  }

  // Game Action Endpoint
  app.post("/api/game/action", async (req, res) => {
    try {
      const { playerState, action, history } = req.body;

      if (!playerState || !action) {
        return res.status(400).json({ error: "Missing playerState or action parameters" });
      }

      const ai = getGeminiClient();

      // If Gemini is not configured, run the offline fallback
      if (!ai) {
        console.log("No Gemini API key found. Using offline story fallback.");
        const fallbackResult = runOfflineGM(playerState, action);
        return res.json({
          ...fallbackResult,
          isOfflineMode: true,
        });
      }

      // Format the prompt for Gemini Game Master
      const systemPrompt = `You are the Game Master (GM) for "DELA", an atmospheric, choices-matter, text-based RPG set in the mysterious region of Dela.
Your task is to write the next chapter of the player's story based on their action, keeping the tone highly immersive, tactical, and rich in sensory detail.

Evaluate checks against their stats: Strength (STR), Agility (AGI), Wit (WIT), and Charisma (CHA) when they attempt risky deeds.
Return a structured JSON object detailing the narration of what happens, next suggested actions (A, B, C, D), and any modifications to the player state (such as HP changes, energy/stamina changes, items found/lost, stat increases, location updates, or active quest updates).

Keep narrative blocks to 1-2 paragraphs of vivid, atmospheric, high-contrast prose.
Never assume or write the player's future reactions. Only resolve the immediate action they took, describe the result, and present the next setup.

Strictly adhere to the provided JSON Schema. Use 0 for no changes in HP, Energy, or Stats.`;

      const contents = [];
      
      // Append conversation history to prompt for context
      if (history && Array.isArray(history)) {
        for (const h of history) {
          contents.push({
            role: h.role === "user" ? "user" : "model",
            parts: [{ text: h.text }]
          });
        }
      }

      // Add current action and state context
      contents.push({
        role: "user",
        parts: [{
          text: `Player State:
Name: ${playerState.name}
Archetype: ${playerState.archetype}
HP: ${playerState.hp}/100
Energy: ${playerState.energy}/100
Inventory: ${JSON.stringify(playerState.inventory)}
Stats: STR:${playerState.stats.str}, AGI:${playerState.stats.agi}, WIT:${playerState.stats.wit}, CHA:${playerState.stats.cha}
Location: ${playerState.location}
Active Quest: ${playerState.activeQuest}

Player Action: "${action}"

Generate the next response in JSON format.`
        }]
      });

      console.log(`Sending prompt to Gemini for player "${playerState.name}" at location "${playerState.location}"`);

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: contents,
        config: {
          systemInstruction: systemPrompt,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              narration: {
                type: Type.STRING,
                description: "Atmospheric and rich prose describing the direct result of the player's action and the new scenario."
              },
              suggestedActions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "3 to 4 suggested distinct next actions that fit the new situation."
              },
              location: {
                type: Type.STRING,
                description: "The name of the location (update only if they traveled to a new area)."
              },
              activeQuest: {
                type: Type.STRING,
                description: "The current active quest name or updated focus."
              },
              hpChange: {
                type: Type.INTEGER,
                description: "Change in HP. Use negative for damage (e.g. -15), positive for healing (e.g. 10), or 0."
              },
              energyChange: {
                type: Type.INTEGER,
                description: "Change in Energy/Stamina. Exertion costs energy (e.g. -10), resting restores it. Use 0 if no change."
              },
              itemsAdded: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "List of new items found and added to inventory. Keep names short (e.g., 'Moss-horn Dagger')."
              },
              itemsRemoved: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "List of items used up or lost."
              },
              statChanges: {
                type: Type.OBJECT,
                properties: {
                  str: { type: Type.INTEGER, description: "Strength change. Use 0 for no change." },
                  agi: { type: Type.INTEGER, description: "Agility change. Use 0 for no change." },
                  wit: { type: Type.INTEGER, description: "Wit/Intelligence change. Use 0 for no change." },
                  cha: { type: Type.INTEGER, description: "Charisma/Perception change. Use 0 for no change." }
                }
              }
            },
            required: ["narration", "suggestedActions", "location", "activeQuest", "hpChange", "energyChange"]
          }
        }
      });

      const resultText = response.text;
      console.log("Gemini response received.");
      const parsedResult = JSON.parse(resultText);

      res.json({
        ...parsedResult,
        isOfflineMode: false
      });

    } catch (error: any) {
      console.error("Error in game action api:", error);
      res.status(500).json({ error: "Failed to generate game turn", details: error.message });
    }
  });

  // Serve static assets in production, hook Vite in dev
  if (process.env.NODE_ENV !== "production") {
    console.log("Setting up Vite development middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`DELA Game Server running on port ${PORT}`);
  });
}

startServer();
