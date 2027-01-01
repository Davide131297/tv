import axios from "axios";
import { Type } from "@google/genai";
import { supabase } from "../supabase.js";
import { TOPIC_GROUPS, TOPICS, usesTopicsV2 } from "./topics.js";
import {
  getGoogleAI,
  getPoliticalArea,
  googleModel,
  insertEpisodePoliticalAreas,
  waitForRateLimit,
} from "./utils.js";

/** Bei jeder Änderung an Prompt oder Taxonomie erhöhen. */
export const CLASSIFIER_VERSION = "v2-2027-01";

const MAX_TOPICS = 3;
const MAX_ATTEMPTS = 4;
/** Wartezeit nach dem 1., 2. und 3. Fehlversuch (Überlastung, Anfragelimit) */
const RETRY_DELAYS_MS = [5_000, 15_000, 45_000];
const TOPIC_IDS = TOPICS.map((topic) => topic.id);

export interface EpisodeTopics {
  primary: number;
  secondary: number[];
}

const SYSTEM_INSTRUCTION =
  "Du ordnest deutsche Talkshow-Folgen festen Themen zu. Du verwendest ausschließlich IDs aus der vorgegebenen Liste und antwortest nur mit JSON.";

export function buildTopicPrompt(text: string): string {
  const topicList = TOPIC_GROUPS.map((group) =>
    [
      `${group.label}:`,
      ...TOPICS.filter((topic) => topic.groupId === group.id).map(
        (topic) => `- ${topic.id} ${topic.label}: ${topic.description}`,
      ),
    ].join("\n"),
  ).join("\n\n");

  return `Ordne die folgende Talkshow-Folge den Themen aus der Liste zu.

THEMEN:
${topicList}

REGELN:
1. Wähle 1 bis 3 Themen: genau ein Hauptthema (primary) und höchstens zwei weitere (secondary, darf leer sein).
2. Verwende nur IDs aus der Liste. Passt kein Thema, wähle 905 als Hauptthema.
3. Vergib ein Thema nur, wenn es in der Folge substanziell besprochen wird. Eine bloße Erwähnung reicht nicht. Wer zu Gast ist und welcher Partei die Gäste angehören, ist kein Hinweis auf ein Thema. Lass secondary im Zweifel leer.
4. Abgrenzungen:
   - 703 ist innere Sicherheit, 305 ist Bundeswehr und Verteidigung.
   - 501 ist der Haushalt, 602 sind Bürgergeld und Grundsicherung.
   - Streitet die Koalition über ein Sachthema, hat das Sachthema Vorrang. 701 nur, wenn Parteien, Koalition oder Wahlen selbst das Thema sind.
   - 702 nur, wenn die AfD oder Rechtsextremismus ausdrücklich besprochen wird. Steht die AfD im Mittelpunkt, auch als Regierungspartei, ist 702 das Hauptthema. Geht es vor allem um die Folgen für andere Parteien oder die Koalition, ist 701 das Hauptthema.

Antworte als JSON: {"primary": "<ID>", "secondary": ["<ID>"]}

BESCHREIBUNG DER FOLGE:
${text}`;
}

/**
 * Prüft die KI-Antwort: unbekannte IDs und Duplikate fallen weg, höchstens drei
 * Themen bleiben. Ohne gültiges Hauptthema rückt das erste weitere Thema nach.
 */
export function parseTopicResponse(content: string): EpisodeTopics | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(
      content
        .trim()
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/, ""),
    );
  } catch {
    return null;
  }
  if (typeof parsed !== "object" || parsed === null) return null;

  const { primary, secondary } = parsed as {
    primary?: unknown;
    secondary?: unknown;
  };
  const candidates = [primary, ...(Array.isArray(secondary) ? secondary : [])];
  const ids = [...new Set(candidates.map(Number))]
    .filter((id) => TOPIC_IDS.includes(id))
    .slice(0, MAX_TOPICS);

  return ids.length > 0 ? { primary: ids[0], secondary: ids.slice(1) } : null;
}

async function requestClassification(prompt: string): Promise<string> {
  // Gemini erlaubt enum nur bei Strings, deshalb werden die IDs als Text abgefragt
  const allowedIds = TOPIC_IDS.map(String);

  if (process.env.LokalLLM === "true") {
    const response = await axios.post(
      "http://127.0.0.1:1234/v1/chat/completions",
      {
        model: "local-model",
        messages: [
          { role: "system", content: SYSTEM_INSTRUCTION },
          { role: "user", content: prompt },
        ],
        temperature: 0,
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "episode_topics",
            strict: true,
            schema: {
              type: "object",
              properties: {
                primary: { type: "string", enum: allowedIds },
                secondary: {
                  type: "array",
                  items: { type: "string", enum: allowedIds },
                  maxItems: MAX_TOPICS - 1,
                },
              },
              required: ["primary", "secondary"],
              additionalProperties: false,
            },
          },
        },
      },
    );
    return response.data.choices[0].message.content ?? "";
  }

  const response = await getGoogleAI().models.generateContent({
    model: googleModel,
    contents: prompt,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      temperature: 0,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          primary: { type: Type.STRING, format: "enum", enum: allowedIds },
          secondary: {
            type: Type.ARRAY,
            items: { type: Type.STRING, format: "enum", enum: allowedIds },
            maxItems: String(MAX_TOPICS - 1),
          },
        },
        required: ["primary", "secondary"],
      },
    },
  });
  return response.text ?? "";
}

/** Ordnet einen Beschreibungstext den festen Themen zu; null, wenn das nicht gelingt. */
export async function classifyEpisodeTopics(
  text: string,
): Promise<EpisodeTopics | null> {
  if (!text.trim()) return null;
  const prompt = buildTopicPrompt(text);

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      await waitForRateLimit();
      const content = await requestClassification(prompt);
      const topics = parseTopicResponse(content);
      if (topics) return topics;
      console.error(
        `❌ Themen-Antwort ungültig (Versuch ${attempt}/${MAX_ATTEMPTS}):`,
        content,
      );
    } catch (error) {
      console.error(
        `❌ Themen-Klassifizierung fehlgeschlagen (Versuch ${attempt}/${MAX_ATTEMPTS}):`,
        error instanceof Error ? error.message : error,
      );
    }
    if (attempt < MAX_ATTEMPTS) {
      await new Promise((resolve) =>
        setTimeout(resolve, RETRY_DELAYS_MS[attempt - 1]),
      );
    }
  }
  return null;
}

export async function insertEpisodeTopics(
  showName: string,
  episodeDate: string,
  tvChannel: string,
  topics: EpisodeTopics,
): Promise<number> {
  const rows = [topics.primary, ...topics.secondary].map((topicId, index) => ({
    show_name: showName,
    episode_date: episodeDate,
    tv_channel: tvChannel,
    topic_id: topicId,
    is_primary: index === 0,
    classifier_version: CLASSIFIER_VERSION,
  }));

  const { error } = await supabase.from("tv_show_episode_topics").insert(rows);
  if (error) {
    console.error("Fehler beim Speichern der Themen:", error);
    return 0;
  }
  return rows.length;
}

async function hasEpisodeTopics(
  showName: string,
  episodeDate: string,
): Promise<boolean> {
  const { data, error } = await supabase
    .from("tv_show_episode_topics")
    .select("id")
    .eq("show_name", showName)
    .eq("episode_date", episodeDate)
    .limit(1);
  if (error) throw error;
  return data.length > 0;
}

/**
 * Klassifiziert eine Folge und speichert ihre Themen. Das Sendedatum entscheidet
 * über die Taxonomie: bis 31.12.2026 T1–T7, ab 01.01.2027 die festen Unterthemen.
 * Bereits zugeordnete Folgen bleiben im neuen System unverändert.
 * Fehler werden nur geloggt, damit sie das Speichern der Gäste nicht verhindern.
 *
 * @returns Anzahl der gespeicherten Themen
 */
export async function classifyAndStoreTopics(episode: {
  showName: string;
  episodeDate: string;
  tvChannel: string;
  text: string | undefined;
}): Promise<number> {
  const { showName, episodeDate, tvChannel, text } = episode;
  if (!text?.trim()) return 0;

  try {
    if (!usesTopicsV2(episodeDate)) {
      const areaIds = await getPoliticalArea(text);
      return await insertEpisodePoliticalAreas(showName, episodeDate, areaIds);
    }

    if (await hasEpisodeTopics(showName, episodeDate)) return 0;
    const topics = await classifyEpisodeTopics(text);
    if (!topics) return 0;
    return await insertEpisodeTopics(showName, episodeDate, tvChannel, topics);
  } catch (error) {
    console.error(
      `❌ Themen für ${showName} (${episodeDate}) nicht gespeichert:`,
      error,
    );
    return 0;
  }
}
