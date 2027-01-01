import fs from "fs";
import path from "path";
import { TOPIC_GROUPS, TOPICS, usesTopicsV2 } from "../lib/topics";

const migration = fs.readFileSync(
  path.join(
    __dirname,
    "../../../supabase/migrations/20270101000000_topics_v2.sql",
  ),
  "utf8",
);

describe("Themen-Taxonomie", () => {
  it("enthält 9 Oberbereiche und 31 Unterthemen mit eindeutigen IDs und Labels", () => {
    expect(TOPIC_GROUPS).toHaveLength(9);
    expect(TOPICS).toHaveLength(31);
    expect(new Set(TOPICS.map((t) => t.id)).size).toBe(31);
    expect(new Set(TOPICS.map((t) => t.label)).size).toBe(31);
  });

  it("ordnet jedes Unterthema über seine ID einem vorhandenen Oberbereich zu", () => {
    const groupIds = TOPIC_GROUPS.map((g) => g.id);
    for (const topic of TOPICS) {
      expect(Math.floor(topic.id / 100)).toBe(topic.groupId);
      expect(groupIds).toContain(topic.groupId);
      expect(topic.description).not.toBe("");
    }
  });

  it("stimmt mit den Seed-Daten der Migration überein", () => {
    for (const g of TOPIC_GROUPS) {
      expect(migration).toContain(
        `(${g.id}, '${g.label}', '${g.color}', ${g.id})`,
      );
    }
    for (const t of TOPICS) {
      expect(migration).toContain(
        `(${t.id}, ${t.groupId}, '${t.label}', '${t.description}')`,
      );
    }
  });

  it("schaltet nach Sendedatum um", () => {
    expect(usesTopicsV2("2026-12-31")).toBe(false);
    expect(usesTopicsV2("2027-01-01")).toBe(true);
  });
});
