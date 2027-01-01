const inserts: { table: string; rows: unknown }[] = [];
let existingTopics: unknown[] = [];
const generateContent = jest.fn();

jest.mock("../supabase", () => ({
  supabase: {
    from: (table: string) => {
      const query = {
        select: () => query,
        eq: () => query,
        limit: async () => ({ data: existingTopics, error: null }),
        insert: async (rows: unknown) => {
          inserts.push({ table, rows });
          return { error: null };
        },
        upsert: async (rows: unknown) => {
          inserts.push({ table, rows });
          return { error: null };
        },
      };
      return query;
    },
  },
}));
jest.mock("dotenv", () => ({ config: jest.fn() }));
jest.mock("@google/genai", () => ({
  ...jest.requireActual("@google/genai"),
  GoogleGenAI: jest.fn(() => ({ models: { generateContent } })),
}));

import {
  buildTopicPrompt,
  classifyAndStoreTopics,
  CLASSIFIER_VERSION,
  parseTopicResponse,
} from "../lib/topic-classifier";

describe("parseTopicResponse", () => {
  it("liest Haupt- und Nebenthemen", () => {
    expect(
      parseTopicResponse('{"primary":"301","secondary":["305"]}'),
    ).toEqual({ primary: 301, secondary: [305] });
  });

  it("verwirft unbekannte IDs und Duplikate und begrenzt auf drei Themen", () => {
    expect(
      parseTopicResponse(
        '{"primary":301,"secondary":[999,301,305,501,601]}',
      ),
    ).toEqual({ primary: 301, secondary: [305, 501] });
  });

  it("lässt bei ungültigem Hauptthema das erste weitere nachrücken", () => {
    expect(
      parseTopicResponse('{"primary":"7","secondary":["601","602"]}'),
    ).toEqual({ primary: 601, secondary: [602] });
  });

  it("akzeptiert einen Markdown-Codeblock", () => {
    expect(
      parseTopicResponse('```json\n{"primary":"905","secondary":[]}\n```'),
    ).toEqual({ primary: 905, secondary: [] });
  });

  it.each(["", "kein JSON", "null", "[]", "{}", '{"primary":"1"}'])(
    "liefert null für %p",
    (content) => expect(parseTopicResponse(content)).toBeNull(),
  );
});

it("erzeugt einen stabilen Prompt", () => {
  expect(buildTopicPrompt("Beispieltext")).toMatchSnapshot();
});

describe("classifyAndStoreTopics", () => {
  const episode = {
    showName: "Markus Lanz",
    tvChannel: "ZDF",
    text: "Streit um die Rente",
  };

  beforeEach(() => {
    inserts.length = 0;
    existingTopics = [];
    generateContent.mockReset();
    jest.spyOn(console, "log").mockImplementation();
    jest.spyOn(console, "error").mockImplementation();
    // Wartezeit des KI-Rate-Limits überspringen
    jest
      .spyOn(global, "setTimeout")
      .mockImplementation(((fn: () => void) => {
        fn();
        return 0;
      }) as never);
  });
  afterEach(() => jest.restoreAllMocks());

  it("speichert Folgen bis 31.12.2026 im alten System", async () => {
    generateContent.mockResolvedValue({ text: "[5]" });
    const count = await classifyAndStoreTopics({
      ...episode,
      episodeDate: "2026-12-31",
    });
    expect(count).toBe(1);
    expect(inserts.map((i) => i.table)).toEqual([
      "tv_show_episode_political_areas",
    ]);
  });

  it("speichert Folgen ab 01.01.2027 im neuen System", async () => {
    generateContent.mockResolvedValue({
      text: '{"primary":"601","secondary":["501"]}',
    });
    const count = await classifyAndStoreTopics({
      ...episode,
      episodeDate: "2027-01-01",
    });
    expect(count).toBe(2);
    const base = {
      show_name: "Markus Lanz",
      episode_date: "2027-01-01",
      tv_channel: "ZDF",
      classifier_version: CLASSIFIER_VERSION,
    };
    expect(inserts).toEqual([
      {
        table: "tv_show_episode_topics",
        rows: [
          { ...base, topic_id: 601, is_primary: true },
          { ...base, topic_id: 501, is_primary: false },
        ],
      },
    ]);
  });

  it("lässt bereits zugeordnete Folgen unverändert", async () => {
    existingTopics = [{ id: 1 }];
    await classifyAndStoreTopics({ ...episode, episodeDate: "2027-01-05" });
    expect(generateContent).not.toHaveBeenCalled();
    expect(inserts).toEqual([]);
  });

  it("versucht es bei Fehlern erneut und speichert ohne Ergebnis nichts", async () => {
    generateContent
      .mockRejectedValueOnce(new Error("503"))
      .mockResolvedValue({ text: "{}" });
    const count = await classifyAndStoreTopics({
      ...episode,
      episodeDate: "2027-01-05",
    });
    expect(count).toBe(0);
    expect(generateContent).toHaveBeenCalledTimes(4);
    expect(inserts).toEqual([]);
  });

  it.each([undefined, "", "  "])("fragt ohne Text (%p) nicht die KI", async (text) => {
    await classifyAndStoreTopics({ ...episode, episodeDate: "2027-01-05", text });
    expect(generateContent).not.toHaveBeenCalled();
  });
});
