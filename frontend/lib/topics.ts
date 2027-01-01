// Feste Themen-Taxonomie für Folgen ab dem 01.01.2027.
//
// Diese Datei gibt es zweimal: backend/src/lib/topics.ts ist die Quelle,
// frontend/lib/topics.ts eine identische Kopie (ein Test vergleicht beide).
// Änderungen brauchen zusätzlich eine Migration für political_topic(_group).

/** Ab diesem Sendedatum gilt die neue Taxonomie, davor die alte (T1–T7). */
export const TOPICS_V2_START = "2027-01-01";

export interface TopicGroup {
  id: number;
  label: string;
  color: string;
}

export interface Topic {
  /** Oberbereich * 100 + laufende Nummer */
  id: number;
  groupId: number;
  label: string;
  /** Feste Definition, wird im Prompt und in der UI verwendet */
  description: string;
}

/** Nicht-politische Inhalte; wird in Auswertungen getrennt von Gruppe 9 gezeigt. */
export const OTHER_TOPIC_ID = 905;

export const TOPIC_GROUPS: readonly TopicGroup[] = [
  { id: 1, label: "Energie, Klima & Verkehr", color: "#059669" },
  { id: 2, label: "Wirtschaft & Arbeit", color: "#2563eb" },
  { id: 3, label: "Außen- & Sicherheitspolitik", color: "#ea580c" },
  { id: 4, label: "Migration & Integration", color: "#7c3aed" },
  { id: 5, label: "Haushalt & Finanzen", color: "#ca8a04" },
  { id: 6, label: "Sozialstaat", color: "#db2777" },
  { id: 7, label: "Demokratie & Rechtsstaat", color: "#0891b2" },
  { id: 8, label: "Medien & Digitales", color: "#b91c1c" },
  { id: 9, label: "Gesellschaft & Kultur", color: "#4d7c0f" },
];

export const TOPICS: readonly Topic[] = [
  {
    id: 101,
    groupId: 1,
    label: "Klimaschutz & Klimapolitik",
    description: "Klimaziele, CO₂-Preis, Klimaschutzgesetz, Klimaproteste",
  },
  {
    id: 102,
    groupId: 1,
    label: "Energiepreise & Versorgung",
    description: "Strom-/Gaspreise, Netze, Atom/Kohle/Erneuerbare, Heizungsgesetz",
  },
  {
    id: 103,
    groupId: 1,
    label: "Verkehr & Mobilität",
    description: "Auto/Verbrenner, Bahn, Deutschlandticket, Tempolimit",
  },
  {
    id: 201,
    groupId: 2,
    label: "Konjunktur & Industriestandort",
    description: "Rezession, Wachstum, Standort, Bürokratie, Unternehmenskrisen",
  },
  {
    id: 202,
    groupId: 2,
    label: "Arbeitsmarkt, Löhne & Fachkräfte",
    description: "Mindestlohn, Arbeitszeit, Streiks, Fachkräftemangel",
  },
  {
    id: 203,
    groupId: 2,
    label: "Handel & Zölle",
    description: "Zölle, Handelskonflikte USA/China, Lieferketten",
  },
  {
    id: 204,
    groupId: 2,
    label: "Landwirtschaft & Ernährung",
    description: "Bauern, Agrarsubventionen, Lebensmittelpreise",
  },
  {
    id: 301,
    groupId: 3,
    label: "Russland & Ukraine",
    description: "Krieg, Waffenlieferungen, Waffenstillstand, Sanktionen",
  },
  {
    id: 302,
    groupId: 3,
    label: "Nahost",
    description: "Israel, Gaza, Iran, Region",
  },
  {
    id: 303,
    groupId: 3,
    label: "USA & transatlantische Beziehungen",
    description: "US-Regierung, NATO-Verhältnis, US-Politik",
  },
  {
    id: 304,
    groupId: 3,
    label: "Europäische Union",
    description: "EU-Politik, EU-Institutionen, EU-Erweiterung",
  },
  {
    id: 305,
    groupId: 3,
    label: "Bundeswehr & Wehrpflicht",
    description: "Aufrüstung, Wehrdienst, Verteidigungsausgaben",
  },
  {
    id: 401,
    groupId: 4,
    label: "Asyl & Grenzpolitik",
    description: "Asylrecht, Grenzkontrollen, Abschiebungen, GEAS",
  },
  {
    id: 402,
    groupId: 4,
    label: "Integration & Staatsbürgerschaft",
    description: "Einbürgerung, Sprache, Arbeitsmarktintegration",
  },
  {
    id: 501,
    groupId: 5,
    label: "Schuldenbremse & Bundeshaushalt",
    description: "Haushaltsstreit, Sondervermögen, Schuldenbremse",
  },
  {
    id: 502,
    groupId: 5,
    label: "Steuern & Abgaben",
    description: "Steuerreform, Entlastungen, Erbschaft-/Vermögensteuer",
  },
  {
    id: 601,
    groupId: 6,
    label: "Rente",
    description: "Rentenniveau, Renteneintritt, Rentenpaket",
  },
  {
    id: 602,
    groupId: 6,
    label: "Bürgergeld & Grundsicherung",
    description: "Bürgergeld, Sanktionen, Grundsicherung",
  },
  {
    id: 603,
    groupId: 6,
    label: "Gesundheit & Pflege",
    description: "Krankenhausreform, Kassenbeiträge, Pflege",
  },
  {
    id: 604,
    groupId: 6,
    label: "Wohnen & Mieten",
    description: "Mietpreise, Wohnungsbau, Mietpreisbremse",
  },
  {
    id: 701,
    groupId: 7,
    label: "Parteien, Koalition & Wahlen",
    description: "Regierungsarbeit, Koalitionsstreit, Wahlen, Umfragen",
  },
  {
    id: 702,
    groupId: 7,
    label: "Rechtsextremismus, AfD & Brandmauer",
    description: "AfD, Verbotsverfahren, Brandmauer, Extremismus",
  },
  {
    id: 703,
    groupId: 7,
    label: "Innere Sicherheit & Kriminalität",
    description: "Terror, Gewalttaten, Polizei, Clan-Kriminalität (nicht Bundeswehr)",
  },
  {
    id: 704,
    groupId: 7,
    label: "Justiz & Verfassung",
    description: "Gerichte, BVerfG, Grundrechte, Rechtsstaat",
  },
  {
    id: 801,
    groupId: 8,
    label: "Digitalisierung & KI",
    description: "Digitale Verwaltung, KI, Tech-Konzerne",
  },
  {
    id: 802,
    groupId: 8,
    label: "Medien, Social Media & Desinformation",
    description: "ÖRR, Plattformen, Fake News, Meinungsfreiheit",
  },
  {
    id: 901,
    groupId: 9,
    label: "Bildung & Familie",
    description: "Schule, Kita, Hochschule, Familienpolitik",
  },
  {
    id: 902,
    groupId: 9,
    label: "Erinnerungskultur & Antisemitismus",
    description: "NS-Gedenken, Antisemitismus, Geschichtspolitik",
  },
  {
    id: 903,
    groupId: 9,
    label: "Gleichstellung & Identität",
    description: "Gender, Diversität, Selbstbestimmung",
  },
  {
    id: 904,
    groupId: 9,
    label: "Religion & Werte",
    description: "Kirchen, Islam, gesellschaftliche Werte",
  },
  {
    id: 905,
    groupId: 9,
    label: "Sonstiges / Unterhaltung",
    description: "Nicht-politische Sendungsteile, Promi-/Lifestyle-Gäste",
  },
];

/** Entscheidet anhand des Sendedatums (YYYY-MM-DD), welche Taxonomie gilt. */
export function usesTopicsV2(episodeDate: string): boolean {
  return episodeDate >= TOPICS_V2_START;
}
