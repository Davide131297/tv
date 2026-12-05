import axios from "axios";

// Supabase-Query-Builder nachbauen: .from().select().ilike().not().order().limit()
const queryResult: { data: unknown[] | null; error: unknown } = {
  data: [],
  error: null,
};
interface QueryBuilder {
  select: jest.Mock;
  ilike: jest.Mock;
  not: jest.Mock;
  order: jest.Mock;
  limit: jest.Mock;
}
const builder: QueryBuilder = {
  select: jest.fn(() => builder),
  ilike: jest.fn(() => builder),
  not: jest.fn(() => builder),
  order: jest.fn(() => builder),
  limit: jest.fn(() => Promise.resolve(queryResult)),
};

jest.mock("../supabase", () => ({
  supabase: { from: jest.fn(() => builder) },
}));

jest.mock("dotenv", () => ({
  config: jest.fn(),
}));

jest.mock("axios", () => {
  const actual = jest.requireActual("axios");
  return {
    __esModule: true,
    default: { ...actual, get: jest.fn() },
    isAxiosError: actual.isAxiosError,
  };
});

import {
  abgeordnetenwatchStats,
  checkPolitician,
  findKnownPolitician,
  resetAbgeordnetenwatchStats,
} from "../lib/utils";

const mockedGet = axios.get as jest.Mock;

function botChallengeError() {
  const error = new axios.AxiosError("Request failed with status code 403");
  error.response = {
    status: 403,
    statusText: "Forbidden",
    headers: { "cdn-challenge": "true" },
    data: "<html>Hold tight</html>",
    config: {} as never,
  };
  return error;
}

beforeEach(() => {
  jest.clearAllMocks();
  resetAbgeordnetenwatchStats();
  queryResult.data = [];
  queryResult.error = null;
});

describe("findKnownPolitician", () => {
  it("liefert den jüngsten gespeicherten Auftritt", async () => {
    queryResult.data = [
      {
        politician_id: 79043,
        politician_name: "Norbert Röttgen",
        party_id: 2,
        party_name: "CDU",
        episode_date: "2026-11-22",
      },
    ];

    const result = await findKnownPolitician("Norbert Röttgen");

    expect(result).toEqual({
      name: "Norbert Röttgen",
      isPolitician: true,
      politicianId: 79043,
      politicianName: "Norbert Röttgen",
      party: 2,
      partyName: "CDU",
    });
    expect(builder.ilike).toHaveBeenCalledWith(
      "politician_name",
      "Norbert Röttgen",
    );
    expect(builder.order).toHaveBeenCalledWith("episode_date", {
      ascending: false,
    });
  });

  it("maskiert Platzhalter im Namen", async () => {
    await findKnownPolitician("Max_Muster%");
    expect(builder.ilike).toHaveBeenCalledWith(
      "politician_name",
      "Max\\_Muster\\%",
    );
  });

  it("liefert null, wenn der Name unbekannt ist oder die DB einen Fehler meldet", async () => {
    expect(await findKnownPolitician("Unbekannte Person")).toBeNull();

    queryResult.error = { message: "boom" };
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    expect(await findKnownPolitician("Norbert Röttgen")).toBeNull();
  });
});

describe("checkPolitician bei blockierter abgeordnetenwatch-API", () => {
  beforeEach(() => {
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    jest.spyOn(console, "warn").mockImplementation(() => undefined);
    jest.spyOn(console, "log").mockImplementation(() => undefined);
  });

  it("übernimmt bekannte Politiker aus der DB, ohne die Anfrage zu wiederholen", async () => {
    mockedGet.mockRejectedValue(botChallengeError());
    queryResult.data = [
      {
        politician_id: 79316,
        politician_name: "Hubertus Heil",
        party_id: 1,
        party_name: "SPD",
        episode_date: "2026-11-29",
      },
    ];

    const result = await checkPolitician("Hubertus Heil", "SPD");

    expect(result.isPolitician).toBe(true);
    expect(result.politicianId).toBe(79316);
    expect(result.partyName).toBe("SPD");
    expect(mockedGet).toHaveBeenCalledTimes(1);
    expect(abgeordnetenwatchStats).toMatchObject({
      apiFailures: 1,
      botChallenges: 1,
      dbFallbackHits: 1,
      dbFallbackMisses: [],
    });
  });

  it("meldet unbekannte Gäste als ungeprüft", async () => {
    mockedGet.mockRejectedValue(botChallengeError());

    const result = await checkPolitician("Eva Quadbeck", "Journalistin");

    expect(result).toEqual({
      name: "Eva Quadbeck",
      isPolitician: false,
      politicianId: null,
    });
    expect(abgeordnetenwatchStats.dbFallbackMisses).toEqual(["Eva Quadbeck"]);
  });

  it("fragt die DB nicht ab, wenn die API normal antwortet", async () => {
    mockedGet.mockResolvedValue({ data: { data: [] } });

    const result = await checkPolitician("Eva Quadbeck", "Journalistin");

    expect(result.isPolitician).toBe(false);
    expect(builder.ilike).not.toHaveBeenCalled();
    expect(abgeordnetenwatchStats.apiFailures).toBe(0);
  });
});
