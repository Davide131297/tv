# Plan: Feingliedrige Themenbereiche (Go-Live 01.01.2027)

Status: Code umgesetzt, Testlauf und Go-Live offen · Stand: 01.01.2027

Abweichungen bei der Umsetzung:

- **RLS:** `anon` darf Zuordnungen anlegen (nicht ändern oder löschen), weil das
  Backend über `SUPABASE_ANON_KEY` schreibt. Bisher war RLS überall aus.
- **905 „Sonstiges“** erscheint in Auswertungen als eigener Bereich und zählt
  nicht zu „Gesellschaft & Kultur“.
- **Bereits zugeordnete Folgen** werden bei erneutem Crawl nicht neu eingeordnet.
- **Partei-Auswertungen** (Themen-Partei-Matrix, Partei-Dominanz) nutzen ab 2027
  ebenfalls die neuen Oberbereiche.

## 1. Ziel

Die bisherigen 7 Themenbereiche (T1–T7) sind zu breit: Sie bündeln je zwei bis
drei sachfremde Themen, und wichtige Talkshow-Themen (Gesundheit, Bildung,
Wohnen, Parteien/Koalition) fehlen. Ab dem 01.01.2027 werden Sendungen deshalb
einer **festen, zweistufigen Taxonomie** zugeordnet:

- **Oberbereiche** (9) für Übersichts-Charts
- **Unterthemen** (31) für die eigentliche Zuordnung

### Grundprinzip: feste Themen, keine KI-Definitionen

- Die Taxonomie ist **fest im Code und in der DB hinterlegt**, mit stabilen IDs
  und einer festen Beschreibung pro Unterthema.
- Die KI wählt **nur IDs aus dieser Liste** und erfindet keine Themen,
  Labels oder Definitionen. Die Antwort wird per JSON-Schema (Enum der
  erlaubten IDs) erzwungen, und unbekannte IDs werden beim Speichern verworfen.
- Es gibt **keine** frei generierten Schlagworte. In der DB landen nur IDs.
- Änderungen an der Taxonomie gibt es nur per Migration und Code-Review, nie
  zur Laufzeit.

## 2. Neue Taxonomie

ID-Schema: Oberbereich = `1..9`, Unterthema = `Oberbereich * 100 + n`
(z. B. 301 = „Russland & Ukraine“). So bleibt jede ID lesbar und eindeutig
einem Oberbereich zugeordnet.

| ID | Oberbereich | ID | Unterthema | Feste Beschreibung (für Prompt & UI) |
|---|---|---|---|---|
| 1 | Energie, Klima & Verkehr | 101 | Klimaschutz & Klimapolitik | Klimaziele, CO₂-Preis, Klimaschutzgesetz, Klimaproteste |
| | | 102 | Energiepreise & Versorgung | Strom-/Gaspreise, Netze, Atom/Kohle/Erneuerbare, Heizungsgesetz |
| | | 103 | Verkehr & Mobilität | Auto/Verbrenner, Bahn, Deutschlandticket, Tempolimit |
| 2 | Wirtschaft & Arbeit | 201 | Konjunktur & Industriestandort | Rezession, Wachstum, Standort, Bürokratie, Unternehmenskrisen |
| | | 202 | Arbeitsmarkt, Löhne & Fachkräfte | Mindestlohn, Arbeitszeit, Streiks, Fachkräftemangel |
| | | 203 | Handel & Zölle | Zölle, Handelskonflikte USA/China, Lieferketten |
| | | 204 | Landwirtschaft & Ernährung | Bauern, Agrarsubventionen, Lebensmittelpreise |
| 3 | Außen- & Sicherheitspolitik | 301 | Russland & Ukraine | Krieg, Waffenlieferungen, Waffenstillstand, Sanktionen |
| | | 302 | Nahost | Israel, Gaza, Iran, Region |
| | | 303 | USA & transatlantische Beziehungen | US-Regierung, NATO-Verhältnis, US-Politik |
| | | 304 | Europäische Union | EU-Politik, EU-Institutionen, EU-Erweiterung |
| | | 305 | Bundeswehr & Wehrpflicht | Aufrüstung, Wehrdienst, Verteidigungsausgaben |
| 4 | Migration & Integration | 401 | Asyl & Grenzpolitik | Asylrecht, Grenzkontrollen, Abschiebungen, GEAS |
| | | 402 | Integration & Staatsbürgerschaft | Einbürgerung, Sprache, Arbeitsmarktintegration |
| 5 | Haushalt & Finanzen | 501 | Schuldenbremse & Bundeshaushalt | Haushaltsstreit, Sondervermögen, Schuldenbremse |
| | | 502 | Steuern & Abgaben | Steuerreform, Entlastungen, Erbschaft-/Vermögensteuer |
| 6 | Sozialstaat | 601 | Rente | Rentenniveau, Renteneintritt, Rentenpaket |
| | | 602 | Bürgergeld & Grundsicherung | Bürgergeld, Sanktionen, Grundsicherung |
| | | 603 | Gesundheit & Pflege | Krankenhausreform, Kassenbeiträge, Pflege |
| | | 604 | Wohnen & Mieten | Mietpreise, Wohnungsbau, Mietpreisbremse |
| 7 | Demokratie & Rechtsstaat | 701 | Parteien, Koalition & Wahlen | Regierungsarbeit, Koalitionsstreit, Wahlen, Umfragen |
| | | 702 | Rechtsextremismus, AfD & Brandmauer | AfD, Verbotsverfahren, Brandmauer, Extremismus |
| | | 703 | Innere Sicherheit & Kriminalität | Terror, Gewalttaten, Polizei, Clan-Kriminalität (nicht Bundeswehr) |
| | | 704 | Justiz & Verfassung | Gerichte, BVerfG, Grundrechte, Rechtsstaat |
| 8 | Medien & Digitales | 801 | Digitalisierung & KI | Digitale Verwaltung, KI, Tech-Konzerne |
| | | 802 | Medien, Social Media & Desinformation | ÖRR, Plattformen, Fake News, Meinungsfreiheit |
| 9 | Gesellschaft & Kultur | 901 | Bildung & Familie | Schule, Kita, Hochschule, Familienpolitik |
| | | 902 | Erinnerungskultur & Antisemitismus | NS-Gedenken, Antisemitismus, Geschichtspolitik |
| | | 903 | Gleichstellung & Identität | Gender, Diversität, Selbstbestimmung |
| | | 904 | Religion & Werte | Kirchen, Islam, gesellschaftliche Werte |
| | | 905 | Sonstiges / Unterhaltung | Nicht-politische Sendungsteile, Promi-/Lifestyle-Gäste |

> Die Liste wird im Testlauf (Phase 2, siehe Abschnitt 4) geprüft und
> danach **eingefroren**.

### Zuordnungsregeln (Teil des Prompts)

1. Pro Sendung **1 bis 3 Unterthemen**, davon **genau eines als Hauptthema**.
2. Nur IDs aus der Liste. Passt nichts, wird `905` gewählt.
3. Ein Thema wird nur vergeben, wenn es in der Sendung **substanziell**
   besprochen wird. Eine bloße Erwähnung reicht nicht.
4. Abgrenzungen werden explizit genannt, z. B. 703 (innere Sicherheit) vs. 305
   (Bundeswehr), 501 (Haushalt) vs. 602 (Bürgergeld), 701 (Koalitionsstreit)
   vs. Sachthema: Das Sachthema hat Vorrang, 701 nur bei Parteien und Wahlen
   als eigenem Thema.

## 3. Technische Umsetzung

### 3.1 Datenbank (Supabase-Migration)

Neue Tabellen. Die alten Tabellen bleiben unverändert: Sie enthalten alle Folgen bis 31.12.2026 und dienen dann nur noch zum Lesen (Archiv, Jahresrückblicke 2025/2026, API v1).

```sql
create table political_topic_group (
  id          smallint primary key,       -- 1..9
  label       text not null unique,
  color       text not null,              -- Hex, ersetzt political-area-colors.ts
  sort_order  smallint not null
);

create table political_topic (
  id          smallint primary key,       -- 101, 102, ...
  group_id    smallint not null references political_topic_group(id),
  label       text not null unique,
  description text not null,              -- feste Definition, im Prompt verwendet
  active      boolean not null default true,
  check (id / 100 = group_id)
);

create table tv_show_episode_topics (
  id            bigint generated always as identity primary key,
  show_name     text not null,
  episode_date  date not null,
  tv_channel    tv_channel,
  topic_id      smallint not null references political_topic(id),
  is_primary    boolean not null default false,
  classifier_version text not null,       -- z. B. 'v2-2027-01'
  created_at    timestamptz not null default now(),
  unique (show_name, episode_date, topic_id)
);

-- höchstens ein Hauptthema pro Folge
create unique index tv_show_episode_topics_one_primary
  on tv_show_episode_topics (show_name, episode_date) where is_primary;
```

- Der **Foreign Key auf `political_topic`** stellt auf DB-Ebene sicher, dass
  nur feste IDs gespeichert werden.
- Mit `classifier_version` lässt sich später nachvollziehen, mit welchem
  Prompt eine Folge eingeordnet wurde.
- RLS: lesend für `anon`, schreibend nur per Service-Role (wie bisher).
- Seed-Daten für beide Taxonomie-Tabellen kommen in die Migration.

### 3.2 Backend (`backend/`)

- Neue Datei `src/lib/topics.ts` als **einzige Quelle** für die Taxonomie im
  Code (IDs, Labels, Beschreibungen, Gruppen, Farben) und dazu die Konstante
  `TOPICS_V2_START = "2027-01-01"`.
- Neue Funktion `classifyEpisodeTopics(text)` (neben `getPoliticalArea`):
  - Der Prompt wird aus `topics.ts` generiert (ID, Label, Beschreibung) und
    enthält die Zuordnungsregeln aus Abschnitt 2.
  - Gemini: `responseMimeType: "application/json"` plus `responseSchema` mit
    `enum` der erlaubten IDs und Ausgabe
    `{ primary: number, secondary: number[] }`.
  - LM Studio: `response_format` mit demselben JSON-Schema.
  - Validierung nach der Antwort: unbekannte IDs verwerfen, Duplikate
    entfernen, höchstens 3. Fehlt das Hauptthema, wird die erste ID dazu.
  - `temperature: 0` für möglichst stabile Ergebnisse.
- Neue Funktion `insertEpisodeTopics(...)` schreibt in `tv_show_episode_topics`.
- **Umschaltung nach Sendungsdatum statt nach Deploy-Zeitpunkt:** Eine gemeinsame
  Hilfsfunktion `classifyAndStoreTopics(show, date, text)` entscheidet anhand
  von `episode_date`:
  - `episode_date < 2027-01-01`: altes System (`getPoliticalArea` →
    `tv_show_episode_political_areas`)
  - `episode_date >= 2027-01-01`: neues System (`classifyEpisodeTopics` →
    `tv_show_episode_topics`)

  So schreibt der erste Crawl im Januar, der auch noch Folgen von Ende
  Dezember erfasst, beide Fälle korrekt. Keine Folge wird doppelt erfasst.
- Alle 9 Crawler (`lanz`, `illner`, `miosga`, `maischberger`, `haf`, `atalay`,
  `phoenix-runde`, `phoenix-persoenlich`, `blome-pfeffer`) rufen nur noch
  `classifyAndStoreTopics` auf.
- Tests: `constants.test.ts` und `utils.test.ts` anpassen. Neue Tests:
  - Taxonomie-Konsistenz (IDs eindeutig, `id/100 == group_id`, jede ID hat
    eine Beschreibung)
  - Validierung der KI-Antwort (ungültige IDs, leere Antwort, zu viele IDs)
  - Datumsweiche (31.12.2026 → alt, 01.01.2027 → neu)
  - Snapshot-Test des generierten Prompts

### 3.3 Kein Backfill

Alte Folgen werden **nicht** neu eingeordnet. Die neue Taxonomie gilt ab dem
**01.01.2027**, alles davor bleibt in der alten Taxonomie (T1–T7). Der
Jahresrückblick 2026 nutzt deshalb die alten Themen.

### 3.4 Frontend (`frontend/`)

- `lib/topics.ts` ist eine **Kopie** der Backend-Taxonomie. Ein Test stellt
  sicher, dass beide Kopien identisch sind. `POLITICAL_AREA` und
  `political-area-colors.ts` bleiben für die Altdaten bestehen.
- Neue Funktion `getEpisodeTopics` in `lib/politics-data.ts` liest
  `tv_show_episode_topics` und liefert zwei Aggregationen: pro Oberbereich
  und pro Unterthema. `getPoliticalAreas` bleibt für die Altdaten.
- `/politische-themen`: Welche Taxonomie angezeigt wird, hängt vom **Jahr** ab:
  - Jahr ≥ 2027: neue Ansicht (Chart nach Oberbereichen, aufklappbar zu
    Unterthemen, Filter „nur Hauptthema“ und „alle Themen“)
  - Jahr ≤ 2026: bisherige Ansicht (T1–T7)
  - „Alle Jahre“: neue Ansicht als Standard, dazu ein Hinweis, dass die
    feineren Themen erst ab 2027 erfasst werden, und ein Link zur alten
    Ansicht
- „Sonstiges / Unterhaltung“ (905) wird in Charts **angezeigt** (in einer
  neutralen grauen Farbe).
- `PoliticalAreasChart.tsx`, `PoliticalAreasTable.tsx`: um die neue Variante
  ergänzen.
- `YearReview2025Modal.tsx` bleibt unverändert (Altdaten).
- **Öffentliche API:** `api/v1/political-areas` bleibt unverändert (Altdaten).
  Die neue Struktur kommt unter `api/v2/topics`, und `PUBLIC_API.md` wird
  ergänzt.
- `api/chat`, `api/embed-documents`, `lib/db-schema.ts`,
  `lib/admin-schema.ts`: Schema-Beschreibungen für den KI-Chat um die neuen
  Tabellen ergänzen (mit dem Hinweis, dass sie erst ab 2027 befüllt sind).
- `frontend/lib/ai-utils.ts → getPoliticalArea`: Laut CLAUDE.md gehört
  Klassifizierung ins Backend. Prüfen, ob die Funktion noch genutzt wird, und
  sie dann entfernen.
- Threads-Bot (`threads-weekly`/`-monthly`): Falls Themen gepostet werden, für
  Zeiträume ab 2027 die neuen Oberbereiche bzw. Hauptthemen verwenden.

## 4. Zeitplan

Die Umsetzung läuft in einem Pull Request, der **bis zum 01.01.2027 offen
bleibt** und dann gemergt wird.

| Zeitraum | Phase | Ergebnis |
|---|---|---|
| Dezember | **1. Umsetzung im PR** | Migration (zuerst auf einem Supabase-Branch), Backend, Frontend und Tests |
| Dezember | **2. Testlauf ohne Schreiben** | Aktuelle Folgen aus der Mediathek mit der neuen Taxonomie klassifizieren, ohne in die DB zu schreiben. Ergebnisse von Hand prüfen und die Beschreibungen nachschärfen. Danach wird die Taxonomie **eingefroren**. |
| 31.12. | **3. Vorbereitung** | Migration auf Prod einspielen (nur neue Tabellen, ohne Auswirkung auf den laufenden Betrieb) |
| **01.01.2027** | **4. Go-Live** | PR mergen. Backend-Deploy (Cloud Run) und Frontend-Deploy laufen automatisch. Doku (README, PUBLIC_API, CLAUDE.md) aktualisieren. |
| 04.01.2027 | **5. Erster Wochen-Crawl** | Montags-Crawl (`crawl-weekly.yml`) kontrollieren: Folgen ab dem 01.01. müssen in `tv_show_episode_topics` stehen, ältere weiterhin im alten Format. |

**Rollback:** PR revertieren. Die alten Tabellen sind unverändert, und das
alte System übernimmt wieder.

## 5. Entscheidungen

| # | Frage | Entscheidung |
|---|---|---|
| 1 | Alte Folgen neu einordnen (Backfill)? | **Nein.** Start ab dem 01.01.2027 |
| 2 | Taxonomie für den Jahresrückblick 2026 | **Alt** (folgt aus 1) |
| 3 | „Sonstiges“ (905) in Charts | **Angezeigt** |
| 4 | Taxonomie in Frontend und Backend teilen | **Kopie mit Konsistenz-Test** |
