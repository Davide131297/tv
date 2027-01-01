import fs from "fs";
import path from "path";
import {
  aggregateTopics,
  buildTopicTimeline,
  countEpisodes,
  resolveTaxonomy,
  type EpisodeTopicRow,
} from "../lib/topic-stats";

const row = (
  episode_date: string,
  topic_id: number,
  is_primary = false,
): EpisodeTopicRow => ({
  show_name: "Markus Lanz",
  episode_date,
  topic_id,
  is_primary,
});

const rows = [
  row("2027-01-05", 301, true),
  row("2027-01-05", 305),
  row("2027-01-06", 301, true),
  row("2027-03-02", 905, true),
  row("2027-03-02", 901),
];

it("nutzt dieselbe Taxonomie wie das Backend", () => {
  const read = (file: string) =>
    fs.readFileSync(path.join(__dirname, file), "utf8");
  expect(read("../lib/topics.ts")).toBe(
    read("../../backend/src/lib/topics.ts"),
  );
});

describe("aggregateTopics", () => {
  const buckets = aggregateTopics(rows);
  const bucket = (id: number) => buckets.find((b) => b.id === id)!;

  it("zählt eine Folge pro Oberbereich nur einmal", () => {
    expect(bucket(3).count).toBe(2);
    expect(bucket(3).topics.slice(0, 2).map((t) => [t.id, t.count])).toEqual([
      [301, 2],
      [305, 1],
    ]);
    expect(countEpisodes(rows)).toBe(3);
  });

  it("führt „Sonstiges“ getrennt von Gesellschaft & Kultur", () => {
    expect(bucket(905).count).toBe(1);
    expect(bucket(9).count).toBe(1);
    expect(bucket(9).topics.map((t) => t.id)).not.toContain(905);
  });

  it("liefert auch ohne Daten alle Bereiche", () => {
    expect(aggregateTopics([])).toHaveLength(10);
  });
});

describe("buildTopicTimeline", () => {
  it("zeigt für ein Jahr alle 12 Monate", () => {
    const { months, counts } = buildTopicTimeline(rows, "2027");
    expect(months).toHaveLength(12);
    expect(counts.get("3|2027-01")).toBe(2);
  });

  it("spannt bei allen Jahren vom ersten bis zum letzten Monat", () => {
    const { months } = buildTopicTimeline(
      [row("2027-11-02", 301), row("2028-02-01", 301)],
      "all",
    );
    expect(months.map((m) => m.label)).toEqual([
      "Nov 27",
      "Dez 27",
      "Jan 28",
      "Feb 28",
    ]);
    expect(buildTopicTimeline([], "all").months).toEqual([]);
  });
});

describe("resolveTaxonomy", () => {
  it("richtet sich bei einem konkreten Jahr nur nach dem Jahr", () => {
    expect(resolveTaxonomy("2026", "v2", "v2")).toBe("v1");
    expect(resolveTaxonomy("2027", "v1", "v1")).toBe("v2");
  });

  it("nutzt ohne Jahr die Auswahl oder den Fallback", () => {
    expect(resolveTaxonomy("all", "v1", "v2")).toBe("v1");
    expect(resolveTaxonomy(null, "unsinn", "v2")).toBe("v2");
  });
});
