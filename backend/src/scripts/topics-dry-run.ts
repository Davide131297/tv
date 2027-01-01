// Testlauf der Themen-Klassifizierung mit aktuellen Folgen aus der Mediathek.
// Schreibt nichts in die Datenbank.
//
// Aufruf (im Ordner backend/): npm run topics:dry-run -- [Folgen pro Sendung]
import axios from "axios";
import { classifyEpisodeTopics } from "../lib/topic-classifier.js";
import { TOPICS } from "../lib/topics.js";

const SHOWS = [
  "Markus Lanz",
  "maybrit illner",
  "Caren Miosga",
  "maischberger",
  "Hart aber fair",
];
const MIN_DURATION_SECONDS = 30 * 60;
const perShow = Number(process.argv[2] ?? 4);

interface MediathekItem {
  title: string;
  description: string;
  timestamp: number;
  duration: number;
}

async function fetchEpisodes(show: string): Promise<MediathekItem[]> {
  const { data } = await axios.post(
    "https://mediathekviewweb.de/api/query",
    JSON.stringify({
      queries: [{ fields: ["topic"], query: show }],
      sortBy: "timestamp",
      sortOrder: "desc",
      future: false,
      offset: 0,
      size: 50,
    }),
    { headers: { "Content-Type": "text/plain" } },
  );

  // Gebärdensprache- und Audiodeskriptions-Fassungen laufen am selben Tag
  const byDay = new Map<string, MediathekItem>();
  for (const item of data.result.results as MediathekItem[]) {
    if (item.duration < MIN_DURATION_SECONDS || !item.description) continue;
    const day = new Date(item.timestamp * 1000).toISOString().slice(0, 10);
    if (!byDay.has(day)) byDay.set(day, item);
  }
  return [...byDay.values()].slice(0, perShow);
}

const label = (id: number) =>
  `${id} ${TOPICS.find((topic) => topic.id === id)?.label}`;

async function main() {
  for (const show of SHOWS) {
    console.log(`\n=== ${show} ===`);
    for (const episode of await fetchEpisodes(show)) {
      const day = new Date(episode.timestamp * 1000).toLocaleDateString("de-DE");
      const topics = await classifyEpisodeTopics(
        `${episode.title}\n${episode.description}`,
      );
      console.log(`\n${day} | ${episode.title}\n  ${episode.description}`);
      console.log(
        topics
          ? `  → Hauptthema: ${label(topics.primary)}\n  → Weitere: ${
              topics.secondary.map(label).join(", ") || "–"
            }`
          : "  → keine Zuordnung",
      );
    }
  }
}

main().catch((error) => {
  console.error("❌ Testlauf abgebrochen:", error);
  process.exitCode = 1;
});
