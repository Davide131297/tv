import type { Wahl } from "@/types";

/**
 * Jahresrückblick: reine Berechnungslogik ohne Datenbankzugriff.
 * Alle Texte und Zahlen im Dialog leiten sich aus diesen Daten ab, damit der
 * Rückblick jedes Jahr ohne Code-Änderung funktioniert.
 */

/** Davor fehlt ein vollständig erfasstes Vorjahr zum Vergleichen */
export const FIRST_REVIEW_YEAR = 2026;
export const YEAR_REVIEW_OPEN_EVENT = "year-review:open";

const SEASON_START_DAY = 15; // ab 15. Dezember
const SEASON_END_DAY = 10; // bis einschließlich 10. Januar

export const MONTH_NAMES = [
  "Januar",
  "Februar",
  "März",
  "April",
  "Mai",
  "Juni",
  "Juli",
  "August",
  "September",
  "Oktober",
  "November",
  "Dezember",
];

/** Jüngstes Jahr, für das ein Rückblick sinnvoll ist (ab 15. Dezember das laufende). */
export function getLatestReviewYear(now: Date): number {
  const isLateDecember =
    now.getMonth() === 11 && now.getDate() >= SEASON_START_DAY;
  return isLateDecember ? now.getFullYear() : now.getFullYear() - 1;
}

/** 15. Dezember bis 10. Januar: Rückblick ist auf der Seite sichtbar. */
export function isReviewSeason(now: Date): boolean {
  return (
    (now.getMonth() === 0 && now.getDate() <= SEASON_END_DAY) ||
    (now.getMonth() === 11 && now.getDate() >= SEASON_START_DAY)
  );
}

/** Prüft einen Jahres-Parameter; null, wenn es für das Jahr keinen Rückblick gibt. */
export function parseReviewYear(
  value: string | null | undefined,
  now: Date,
): number | null {
  if (!value || !/^\d{4}$/.test(value)) return null;
  const year = Number(value);
  return year >= FIRST_REVIEW_YEAR && year <= getLatestReviewYear(now)
    ? year
    : null;
}

export interface ReviewAppearance {
  show_name: string;
  episode_date: string; // YYYY-MM-DD
  politician_name: string;
  party_name: string | null;
}

export interface ReviewTopicRow {
  show_name: string;
  episode_date: string;
  political_area_id: number;
  label: string;
}

export interface ReviewRating {
  show_name: string;
  episode_date: string;
  viewers_millions: number;
  market_share: number;
}

export interface YearReviewInput {
  year: number;
  /** Alle Auftritte bis Jahresende, inklusive der Vorjahre */
  appearances: ReviewAppearance[];
  topics: ReviewTopicRow[];
  ratings: ReviewRating[];
  wahlen: Wahl[];
}

export interface ReviewTotals {
  appearances: number;
  episodes: number;
  politicians: number;
}

export interface ReviewPolitician {
  name: string;
  party: string;
  appearances: number;
  previousAppearances: number;
}

export interface ReviewParty {
  party: string;
  appearances: number;
  previousAppearances: number;
  share: number;
  previousShare: number;
}

export interface ReviewTopic {
  id: number;
  label: string;
  episodes: number;
  /** Anteil an den Sendungen mit erfasstem Thema (0–1) */
  share: number;
  previousShare: number;
}

export interface ReviewMonth {
  month: number; // 1–12
  appearances: number;
  previousAppearances: number;
  elections: string[];
}

export interface ReviewShow {
  show: string;
  episodes: number;
  appearances: number;
  /** Häufigste Gäste; mehrere bei Gleichstand */
  topGuests: string[];
  topGuestAppearances: number;
  averageViewers: number | null;
}

export interface ReviewTopEpisode {
  show: string;
  date: string;
  viewers: number;
  marketShare: number;
  guests: string[];
}

export interface YearReview {
  year: number;
  previousYear: number;
  latestEpisode: string;
  firstRecordedYear: number;
  totals: ReviewTotals & { newPoliticians: number };
  previousTotals: ReviewTotals;
  topPoliticians: ReviewPolitician[];
  risers: ReviewPolitician[];
  fallers: ReviewPolitician[];
  parties: ReviewParty[];
  topics: ReviewTopic[];
  topicEpisodes: number;
  months: ReviewMonth[];
  shows: ReviewShow[];
  topEpisode: ReviewTopEpisode | null;
  /** Datum der ersten erfassten Einschaltquote des Jahres */
  ratingsSince: string | null;
}

const normalizeShow = (show: string) => show.trim().toLocaleLowerCase("de-DE");
const episodeKey = (row: { show_name: string; episode_date: string }) =>
  `${normalizeShow(row.show_name)}|${row.episode_date}`;
const inYear = (date: string, year: number) => date.startsWith(`${year}-`);

/** Entfernt weiche Trennzeichen, die abgeordnetenwatch in Parteinamen liefert. */
const normalizeParty = (party: string | null) =>
  party
    ?.replace(/[\u00AD\u200B-\u200D\uFEFF]/g, "")
    .replace(/\s+/g, " ")
    .trim() || "Unbekannt";

function countBy<T, K>(rows: T[], key: (row: T) => K): Map<K, number> {
  const counts = new Map<K, number>();
  rows.forEach((row) => counts.set(key(row), (counts.get(key(row)) ?? 0) + 1));
  return counts;
}

function getTotals(rows: ReviewAppearance[]): ReviewTotals {
  return {
    appearances: rows.length,
    episodes: new Set(rows.map(episodeKey)).size,
    politicians: new Set(rows.map((r) => r.politician_name)).size,
  };
}

const ratio = (part: number, total: number) => (total > 0 ? part / total : 0);

/** Gibt null zurück, wenn für das Jahr keine Auftritte erfasst sind. */
export function buildYearReview(input: YearReviewInput): YearReview | null {
  const { year } = input;
  const previousYear = year - 1;
  const current = input.appearances.filter((r) => inYear(r.episode_date, year));
  const previous = input.appearances.filter((r) =>
    inYear(r.episode_date, previousYear),
  );
  if (current.length === 0) return null;

  // Politiker. Bei Parteiwechsel gilt die Partei des letzten Auftritts.
  const partyOf = new Map<string, string>();
  [...previous, ...current]
    .sort((a, b) => a.episode_date.localeCompare(b.episode_date))
    .forEach((r) =>
      partyOf.set(r.politician_name, normalizeParty(r.party_name)),
    );
  const currentCounts = countBy(current, (r) => r.politician_name);
  const previousCounts = countBy(previous, (r) => r.politician_name);
  const politicians: ReviewPolitician[] = Array.from(partyOf, ([name, party]) => ({
    name,
    party,
    appearances: currentCounts.get(name) ?? 0,
    previousAppearances: previousCounts.get(name) ?? 0,
  }));
  const change = (p: ReviewPolitician) => p.appearances - p.previousAppearances;
  const byName = (a: ReviewPolitician, b: ReviewPolitician) =>
    a.name.localeCompare(b.name, "de");

  const knownBefore = new Set(
    input.appearances
      .filter((r) => r.episode_date < `${year}-01-01`)
      .map((r) => r.politician_name),
  );

  // Parteien
  const currentParties = countBy(current, (r) => normalizeParty(r.party_name));
  const previousParties = countBy(previous, (r) => normalizeParty(r.party_name));
  const parties = Array.from(
    new Set([...currentParties.keys(), ...previousParties.keys()]),
    (party): ReviewParty => {
      const appearances = currentParties.get(party) ?? 0;
      const previousAppearances = previousParties.get(party) ?? 0;
      return {
        party,
        appearances,
        previousAppearances,
        share: ratio(appearances, current.length),
        previousShare: ratio(previousAppearances, previous.length),
      };
    },
  ).sort(
    (a, b) =>
      b.appearances - a.appearances ||
      b.previousAppearances - a.previousAppearances,
  );

  // Themen: Anteile statt absoluter Zahlen, weil nicht jede Sendung ein Thema hat
  const currentTopics = input.topics.filter((r) => inYear(r.episode_date, year));
  const previousTopics = input.topics.filter((r) =>
    inYear(r.episode_date, previousYear),
  );
  const topicEpisodes = new Set(currentTopics.map(episodeKey)).size;
  const previousTopicEpisodes = new Set(previousTopics.map(episodeKey)).size;
  const episodesPerTopic = (rows: ReviewTopicRow[]) => {
    const episodes = new Map<number, Set<string>>();
    rows.forEach((r) => {
      const set = episodes.get(r.political_area_id) ?? new Set<string>();
      episodes.set(r.political_area_id, set.add(episodeKey(r)));
    });
    return episodes;
  };
  const previousPerTopic = episodesPerTopic(previousTopics);
  const topicLabels = new Map(
    currentTopics.map((r) => [r.political_area_id, r.label]),
  );
  const topics = Array.from(
    episodesPerTopic(currentTopics),
    ([id, episodes]): ReviewTopic => ({
      id,
      label: topicLabels.get(id) ?? "Unbekannt",
      episodes: episodes.size,
      share: ratio(episodes.size, topicEpisodes),
      previousShare: ratio(
        previousPerTopic.get(id)?.size ?? 0,
        previousTopicEpisodes,
      ),
    }),
  ).sort((a, b) => b.episodes - a.episodes);

  // Monate
  const monthOf = (date: string) => Number(date.slice(5, 7));
  const currentMonths = countBy(current, (r) => monthOf(r.episode_date));
  const previousMonths = countBy(previous, (r) => monthOf(r.episode_date));
  const months = MONTH_NAMES.map((_, index): ReviewMonth => {
    const month = index + 1;
    return {
      month,
      appearances: currentMonths.get(month) ?? 0,
      previousAppearances: previousMonths.get(month) ?? 0,
      elections: input.wahlen
        .filter(
          (w) =>
            inYear(w.election_date, year) && monthOf(w.election_date) === month,
        )
        .map((w) =>
          w.election_type === "bundestag" ? "Bundestag" : w.state_name,
        ),
    };
  });

  // Sendungen und Quoten (die Quoten-Quelle schreibt "maybrit illner" teils klein)
  const ratings = input.ratings.filter((r) => inYear(r.episode_date, year));
  const shows = Array.from(new Set(current.map((r) => r.show_name)), (show) => {
    const rows = current.filter((r) => r.show_name === show);
    const guests = countBy(rows, (r) => r.politician_name);
    const topGuestAppearances = Math.max(...guests.values());
    const showRatings = ratings.filter(
      (r) => normalizeShow(r.show_name) === normalizeShow(show),
    );
    return {
      show,
      episodes: new Set(rows.map(episodeKey)).size,
      appearances: rows.length,
      topGuests: Array.from(guests)
        .filter(([, count]) => count === topGuestAppearances)
        .map(([name]) => name)
        .sort((a, b) => a.localeCompare(b, "de")),
      topGuestAppearances,
      averageViewers:
        showRatings.length > 0
          ? showRatings.reduce((sum, r) => sum + r.viewers_millions, 0) /
            showRatings.length
          : null,
    };
  }).sort((a, b) => b.appearances - a.appearances);

  // Nur Sendungen mit Politik-Gästen, passend zum Rest des Rückblicks
  const guestsByEpisode = new Map<string, ReviewAppearance[]>();
  current.forEach((r) => {
    const key = episodeKey(r);
    guestsByEpisode.set(key, [...(guestsByEpisode.get(key) ?? []), r]);
  });
  const topRating = ratings
    .filter((r) => guestsByEpisode.has(episodeKey(r)))
    .sort((a, b) => b.viewers_millions - a.viewers_millions)[0];
  const topEpisodeGuests = topRating
    ? (guestsByEpisode.get(episodeKey(topRating)) ?? [])
    : [];

  const dates = (rows: { episode_date: string }[]) =>
    rows.map((r) => r.episode_date).sort();

  return {
    year,
    previousYear,
    latestEpisode: dates(current).at(-1)!,
    firstRecordedYear: Number(dates(input.appearances)[0].slice(0, 4)),
    totals: {
      ...getTotals(current),
      newPoliticians: Array.from(currentCounts.keys()).filter(
        (name) => !knownBefore.has(name),
      ).length,
    },
    previousTotals: getTotals(previous),
    topPoliticians: politicians
      .filter((p) => p.appearances > 0)
      .sort((a, b) => b.appearances - a.appearances || byName(a, b))
      .slice(0, 5),
    risers: politicians
      .filter((p) => change(p) > 0)
      .sort(
        (a, b) =>
          change(b) - change(a) || b.appearances - a.appearances || byName(a, b),
      )
      .slice(0, 3),
    fallers: politicians
      .filter((p) => change(p) < 0)
      .sort(
        (a, b) =>
          change(a) - change(b) ||
          b.previousAppearances - a.previousAppearances ||
          byName(a, b),
      )
      .slice(0, 3),
    parties,
    topics,
    topicEpisodes,
    months,
    shows,
    topEpisode: topRating
      ? {
          show: topEpisodeGuests[0].show_name,
          date: topRating.episode_date,
          viewers: topRating.viewers_millions,
          marketShare: topRating.market_share,
          guests: topEpisodeGuests.map((r) => r.politician_name),
        }
      : null,
    ratingsSince: dates(ratings)[0] ?? null,
  };
}

/** Größter relativer Zuwachs; kleine Vorjahreswerte zählen nicht, sie verzerren. */
export function getBiggestPartyJump(
  parties: ReviewParty[],
  minPrevious = 10,
): ReviewParty | null {
  const growth = (p: ReviewParty) => p.appearances / p.previousAppearances;
  return (
    parties
      .filter(
        (p) =>
          p.previousAppearances >= minPrevious &&
          p.appearances > p.previousAppearances,
      )
      .sort((a, b) => growth(b) - growth(a))[0] ?? null
  );
}

export function shortPartyName(party: string): string {
  return party === "BÜNDNIS 90/DIE GRÜNEN" ? "Grüne" : party;
}

/** "A", "A und B", "A, B und C" */
export function joinGerman(items: string[]): string {
  return items.length < 2
    ? (items[0] ?? "")
    : `${items.slice(0, -1).join(", ")} und ${items.at(-1)}`;
}

export function formatPercent(share: number): string {
  return `${Math.round(share * 100)} %`;
}

export function formatViewers(millions: number): string {
  return `${millions.toLocaleString("de-DE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} Mio.`;
}

export function formatReviewDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  return `${day}. ${MONTH_NAMES[month - 1]} ${year}`;
}
