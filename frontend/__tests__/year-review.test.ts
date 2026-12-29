import {
  buildYearReview,
  getBiggestPartyJump,
  getLatestReviewYear,
  isReviewSeason,
  joinGerman,
  parseReviewYear,
  type ReviewAppearance,
  type YearReviewInput,
} from "@/lib/year-review";

const appearance = (
  episode_date: string,
  politician_name: string,
  party_name: string | null = "SPD",
  show_name = "Markus Lanz",
): ReviewAppearance => ({
  episode_date,
  politician_name,
  party_name,
  show_name,
});

const build = (input: Partial<YearReviewInput>) =>
  buildYearReview({
    year: 2026,
    appearances: [],
    topics: [],
    ratings: [],
    wahlen: [],
    ...input,
  });

describe("Zeitraum des Rückblicks", () => {
  it("zeigt ab dem 15. Dezember das laufende, sonst das letzte Jahr", () => {
    expect(getLatestReviewYear(new Date(2026, 11, 14))).toBe(2025);
    expect(getLatestReviewYear(new Date(2026, 11, 15))).toBe(2026);
    expect(getLatestReviewYear(new Date(2027, 5, 1))).toBe(2026);
  });

  it("zeigt den Rückblick nur vom 15. Dezember bis 10. Januar", () => {
    expect(isReviewSeason(new Date(2026, 11, 14))).toBe(false);
    expect(isReviewSeason(new Date(2026, 11, 15))).toBe(true);
    expect(isReviewSeason(new Date(2027, 0, 10, 23, 59))).toBe(true);
    expect(isReviewSeason(new Date(2027, 0, 11))).toBe(false);
  });

  it("lehnt ungültige, zu frühe und künftige Jahre ab", () => {
    const now = new Date(2026, 11, 29);
    expect(parseReviewYear("2026", now)).toBe(2026);
    ["2025", "2027", "abc", "2026x", "", null].forEach((value) =>
      expect(parseReviewYear(value, now)).toBeNull(),
    );
  });
});

describe("buildYearReview", () => {
  it("gibt null zurück, wenn das Jahr keine Auftritte hat", () => {
    expect(build({ appearances: [appearance("2025-03-01", "A")] })).toBeNull();
  });

  it("zählt zwei Sendungen am selben Tag getrennt", () => {
    const review = build({
      appearances: [
        appearance("2026-03-01", "A"),
        appearance("2026-03-01", "B"),
        appearance("2026-03-01", "C", "CDU", "Maischberger"),
      ],
    })!;
    expect(review.totals).toEqual({
      appearances: 3,
      episodes: 2,
      politicians: 3,
      newPoliticians: 3,
    });
  });

  it("wertet nur Politiker ohne jeden früheren Auftritt als neu", () => {
    const review = build({
      appearances: [
        appearance("2024-05-01", "Alt"),
        appearance("2026-03-01", "Alt"),
        appearance("2026-03-01", "Neu"),
      ],
    })!;
    expect(review.totals.newPoliticians).toBe(1);
    expect(review.firstRecordedYear).toBe(2024);
  });

  it("ermittelt Auf- und Absteiger gegenüber dem Vorjahr", () => {
    const review = build({
      appearances: [
        appearance("2025-01-01", "Weg"),
        appearance("2025-01-02", "Weg"),
        appearance("2025-01-02", "Gleich"),
        appearance("2026-01-01", "Gleich"),
        appearance("2026-01-01", "Da"),
      ],
    })!;
    expect(review.risers.map((p) => p.name)).toEqual(["Da"]);
    expect(review.fallers.map((p) => p.name)).toEqual(["Weg"]);
    expect(review.fallers[0]).toMatchObject({
      appearances: 0,
      previousAppearances: 2,
    });
  });

  it("fasst Parteinamen mit weichem Trennzeichen zusammen", () => {
    const review = build({
      appearances: [
        appearance("2026-01-01", "A", "BÜNDNIS 90/\u00ADDIE GRÜNEN"),
        appearance("2026-01-01", "B", "BÜNDNIS 90/DIE GRÜNEN"),
      ],
    })!;
    expect(review.parties).toHaveLength(1);
    expect(review.parties[0]).toMatchObject({ appearances: 2, share: 1 });
  });

  it("berechnet Themenanteile an den Sendungen, nicht an den Zuordnungen", () => {
    const topic = (episode_date: string, political_area_id: number) => ({
      show_name: "Markus Lanz",
      episode_date,
      political_area_id,
      label: `T${political_area_id}`,
    });
    const review = build({
      appearances: [appearance("2026-01-01", "A")],
      topics: [
        topic("2026-01-01", 1),
        topic("2026-01-01", 2),
        topic("2026-01-02", 1),
        topic("2025-01-01", 2),
      ],
    })!;
    expect(review.topicEpisodes).toBe(2);
    expect(review.topics).toMatchObject([
      { id: 1, share: 1, previousShare: 0 },
      { id: 2, share: 0.5, previousShare: 1 },
    ]);
  });

  it("ordnet Quoten trotz abweichender Schreibweise zu und ignoriert Sendungen ohne Politiker", () => {
    const rating = (
      show_name: string,
      episode_date: string,
      viewers_millions: number,
    ) => ({ show_name, episode_date, viewers_millions, market_share: 10 });
    const review = build({
      appearances: [appearance("2026-04-01", "A", "SPD", "Maybrit Illner")],
      ratings: [
        rating("maybrit illner", "2026-04-01", 2),
        rating("Maybrit Illner", "2026-04-08", 4),
      ],
    })!;
    expect(review.shows[0].averageViewers).toBe(3);
    expect(review.topEpisode).toMatchObject({
      show: "Maybrit Illner",
      date: "2026-04-01",
      guests: ["A"],
    });
  });

  it("nennt bei Gleichstand alle Stammgäste", () => {
    const review = build({
      appearances: [
        appearance("2026-01-01", "B"),
        appearance("2026-01-01", "A"),
      ],
    })!;
    expect(review.shows[0].topGuests).toEqual(["A", "B"]);
  });

  it("ordnet Wahlen dem richtigen Monat zu", () => {
    const review = build({
      appearances: [appearance("2026-01-01", "A")],
      wahlen: [
        {
          election_type: "landtag",
          state_code: "BE",
          state_name: "Berlin",
          parliament: "Abgeordnetenhaus",
          election_date: "2026-09-20",
        },
      ],
    })!;
    expect(review.months[8].elections).toEqual(["Berlin"]);
    expect(review.months.flatMap((m) => m.elections)).toHaveLength(1);
  });
});

describe("Hilfsfunktionen", () => {
  it("ignoriert Parteien mit wenigen Vorjahres-Auftritten beim größten Sprung", () => {
    const party = (name: string, previousAppearances: number, appearances: number) => ({
      party: name,
      previousAppearances,
      appearances,
      share: 0,
      previousShare: 0,
    });
    expect(
      getBiggestPartyJump([party("A", 1, 5), party("B", 13, 27), party("C", 100, 120)])
        ?.party,
    ).toBe("B");
    expect(getBiggestPartyJump([party("A", 20, 10)])).toBeNull();
  });

  it("verbindet Aufzählungen", () => {
    expect(joinGerman([])).toBe("");
    expect(joinGerman(["A"])).toBe("A");
    expect(joinGerman(["A", "B", "C"])).toBe("A, B und C");
  });
});
