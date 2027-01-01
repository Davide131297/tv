import {
  OTHER_TOPIC_ID,
  TOPIC_GROUPS,
  TOPICS,
  TOPICS_V2_START,
} from "./topics";

export interface EpisodeTopicRow {
  show_name: string;
  episode_date: string;
  topic_id: number;
  is_primary: boolean;
}

export interface TopicCount {
  id: number;
  label: string;
  description: string;
  /** Folgen mit diesem Thema */
  count: number;
}

export interface TopicBucketCount {
  id: number;
  label: string;
  color: string;
  /** Folgen mit mindestens einem Unterthema aus diesem Bereich */
  count: number;
  topics: TopicCount[];
}

/** "v1" = T1–T7 (Folgen bis 2026), "v2" = feste Unterthemen (ab 2027) */
export type TopicTaxonomy = "v1" | "v2";

const FIRST_V2_YEAR = Number(TOPICS_V2_START.slice(0, 4));

export function isTopicTaxonomy(value: unknown): value is TopicTaxonomy {
  return value === "v1" || value === "v2";
}

/**
 * Ein konkretes Jahr legt die Taxonomie fest. Ohne Jahr ("all") gilt die
 * gewünschte Taxonomie oder der Fallback.
 */
export function resolveTaxonomy(
  year: string | null | undefined,
  requested: unknown,
  fallback: TopicTaxonomy,
): TopicTaxonomy {
  if (year && year !== "all") {
    return Number(year) >= FIRST_V2_YEAR ? "v2" : "v1";
  }
  return isTopicTaxonomy(requested) ? requested : fallback;
}

/**
 * Auswertungsbereiche: die 9 Oberbereiche, dazu „Sonstiges / Unterhaltung“ als
 * eigener Bereich, damit unpolitische Folgen nicht „Gesellschaft & Kultur“ erhöhen.
 */
export const TOPIC_BUCKETS = [
  ...TOPIC_GROUPS,
  {
    id: OTHER_TOPIC_ID,
    label: TOPICS.find((topic) => topic.id === OTHER_TOPIC_ID)!.label,
    color: "#6b7280",
  },
];

export function getTopicBucketId(topicId: number): number {
  return topicId === OTHER_TOPIC_ID
    ? OTHER_TOPIC_ID
    : Math.floor(topicId / 100);
}

const episodeKey = (row: EpisodeTopicRow) =>
  `${row.show_name}|${row.episode_date}`;

function collectEpisodes(
  rows: EpisodeTopicRow[],
  getId: (row: EpisodeTopicRow) => number | string,
): Map<number | string, Set<string>> {
  const episodes = new Map<number | string, Set<string>>();
  for (const row of rows) {
    const id = getId(row);
    episodes.set(
      id,
      (episodes.get(id) ?? new Set<string>()).add(episodeKey(row)),
    );
  }
  return episodes;
}

export function countEpisodes(rows: EpisodeTopicRow[]): number {
  return new Set(rows.map(episodeKey)).size;
}

/** Zählt Folgen pro Bereich und Unterthema, jeweils absteigend sortiert. */
export function aggregateTopics(rows: EpisodeTopicRow[]): TopicBucketCount[] {
  const byBucket = collectEpisodes(rows, (r) => getTopicBucketId(r.topic_id));
  const byTopic = collectEpisodes(rows, (r) => r.topic_id);

  return TOPIC_BUCKETS.map(({ id, label, color }) => ({
    id,
    label,
    color,
    count: byBucket.get(id)?.size ?? 0,
    topics: TOPICS.filter((topic) => getTopicBucketId(topic.id) === id)
      .map((topic) => ({
        id: topic.id,
        label: topic.label,
        description: topic.description,
        count: byTopic.get(topic.id)?.size ?? 0,
      }))
      .sort((a, b) => b.count - a.count),
  })).sort((a, b) => b.count - a.count);
}

const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mär",
  "Apr",
  "Mai",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Okt",
  "Nov",
  "Dez",
];

export interface TopicTimeline {
  months: { key: string; label: string }[];
  /** Schlüssel: "<Bereichs-ID>|<YYYY-MM>" */
  counts: Map<string, number>;
}

/** Folgen pro Bereich und Monat; bei "all" vom ersten bis zum letzten Monat mit Daten. */
export function buildTopicTimeline(
  rows: EpisodeTopicRow[],
  year: string,
): TopicTimeline {
  const months: TopicTimeline["months"] = [];
  const dataMonths = rows.map((row) => row.episode_date.slice(0, 7)).sort();
  const first = year === "all" ? dataMonths[0] : `${year}-01`;
  const last = year === "all" ? dataMonths.at(-1) : `${year}-12`;

  if (first && last) {
    let [y, m] = first.split("-").map(Number);
    for (;;) {
      const key = `${y}-${String(m).padStart(2, "0")}`;
      if (key > last) break;
      months.push({
        key,
        label:
          year === "all"
            ? `${MONTH_LABELS[m - 1]} ${String(y).slice(2)}`
            : MONTH_LABELS[m - 1],
      });
      m++;
      if (m > 12) {
        m = 1;
        y++;
      }
    }
  }

  const episodes = collectEpisodes(
    rows,
    (r) => `${getTopicBucketId(r.topic_id)}|${r.episode_date.slice(0, 7)}`,
  );
  return {
    months,
    counts: new Map(
      [...episodes].map(([key, set]) => [String(key), set.size]),
    ),
  };
}
