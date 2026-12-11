# Plan: Feingliedrige Themenbereiche (Go-Live 01.01.2027)

Status: Entwurf · Stand: 11.12.2026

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

> Die Liste wird in Phase 1 mit echten Daten geprüft (siehe Abschnitt 4) und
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

Neue Tabellen. Die alten Tabellen bleiben unverändert und dienen nur noch zum
Lesen (Archiv, Jahresrückblick 2025, API v1):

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
  Code (IDs, Labels, Beschreibungen, Gruppen). Ersetzt `POLITICAL_AREA` in
  `src/lib/utils.ts`.
- Neue Funktion `classifyEpisodeTopics(text)` ersetzt `getPoliticalArea`:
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
- Alle 9 Crawler (`lanz`, `illner`, `miosga`, `maischberger`, `haf`, `atalay`,
  `phoenix-runde`, `phoenix-persoenlich`, `blome-pfeffer`) auf die neuen
  Funktionen umstellen.
- **Übergangsphase:** Bis zum Go-Live schreiben die Crawler **beide**
  Formate (alt und neu). Ab dem 01.01.2027 schreiben sie nur noch das neue.
- Tests: `constants.test.ts` und `utils.test.ts` anpassen. Neue Tests:
  - Taxonomie-Konsistenz (IDs eindeutig, `id/100 == group_id`, jede ID hat
    eine Beschreibung)
  - Validierung der KI-Antwort (ungültige IDs, leere Antwort, zu viele IDs)
  - Snapshot-Test des generierten Prompts

### 3.3 Backfill: alte Folgen neu einordnen

- Einmaliges Skript `backend/src/scripts/backfill-topics.ts`:
  1. Alle Folgen aus `tv_show_episode_political_areas` bzw. `show_links`
     laden. Dafür wird der Beschreibungstext gebraucht. **Offener Punkt:**
     Er ist heute nicht in der DB gespeichert, siehe Abschnitt 5.
  2. Mit `classifyEpisodeTopics` neu klassifizieren und in
     `tv_show_episode_topics` schreiben (`classifier_version` setzen).
  3. Den Gemini-Rate-Limit beachten (Batching, Pause zwischen Requests) und
     wiederaufsetzbar machen (bereits klassifizierte Folgen überspringen).
- Ergebnis: Auch die historischen Daten liegen in der neuen Taxonomie vor, und
  Zeitreihen über den Jahreswechsel bleiben vergleichbar.

### 3.4 Frontend (`frontend/`)

- `lib/topics.ts` (Kopie oder geteiltes Paket der Backend-Taxonomie) ersetzt
  `POLITICAL_AREA` in `lib/utils.ts` und `lib/political-area-colors.ts`.
  Farben pro Oberbereich, Unterthemen als Abstufungen.
- `lib/politics-data.ts → getPoliticalAreas` auf `tv_show_episode_topics`
  umstellen und zwei Aggregationen liefern: pro Oberbereich und pro
  Unterthema.
- `/politische-themen`:
  - Chart nach Oberbereichen, per Klick aufklappbar zu Unterthemen
  - Filter „nur Hauptthema“ und „alle Themen“
- `PoliticalAreasChart.tsx`, `PoliticalAreasTable.tsx` anpassen.
- `YearReview2025Modal.tsx` bleibt auf den **alten** Tabellen, weil es ein
  abgeschlossener Rückblick ist.
- `api/political-areas` (intern) auf die neue Struktur umstellen.
- **Öffentliche API:** `api/v1/political-areas` bleibt unverändert (alte
  Daten). Die neue Struktur kommt unter `api/v2/topics`, und `PUBLIC_API.md`
  wird ergänzt.
- `api/chat`, `api/embed-documents`, `lib/db-schema.ts`,
  `lib/admin-schema.ts`: Schema-Beschreibungen für den KI-Chat um die neuen
  Tabellen ergänzen.
- `frontend/lib/ai-utils.ts → getPoliticalArea`: Laut CLAUDE.md gehört
  Klassifizierung ins Backend. Prüfen, ob die Funktion noch genutzt wird, und
  sie dann entfernen.
- Threads-Bot (`threads-weekly`/`-monthly`): Falls Themen gepostet werden,
  auf die Oberbereiche bzw. Hauptthemen umstellen.

## 4. Zeitplan

| Zeitraum | Phase | Ergebnis |
|---|---|---|
| 11.–15.12. | **1. Analyse & Taxonomie einfrieren** | Stichprobe von ca. 100 bisherigen Folgen probeweise klassifizieren und manuell prüfen. Unterthemen mit fast keinen Treffern zusammenlegen, zu volle aufteilen. Taxonomie v1 final. |
| 15.–18.12. | **2. DB & Backend** | Migration auf einem Supabase-Branch, `topics.ts`, `classifyEpisodeTopics`, Tests, Doppelschreiben in allen Crawlern |
| 18.–22.12. | **3. Backfill** | Backfill auf Branch-DB, Stichprobe prüfen, danach auf Prod. Neue Tabellen sind gefüllt, aber in der UI noch nicht sichtbar |
| 22.–29.12. | **4. Frontend** | Neue Charts, Filter, API v2 hinter Feature-Flag (`NEXT_PUBLIC_TOPICS_V2`) |
| 29.–31.12. | **5. Abnahme** | Preview-Deployment prüfen, Zahlen alt vs. neu auf Plausibilität vergleichen |
| **01.01.2027** | **6. Go-Live** | Feature-Flag an, Crawler schreiben nur noch das neue Format, Doku (README, PUBLIC_API, CLAUDE.md) aktualisiert |
| 04.01.2027 | Erster Wochen-Crawl | Montags-Crawl (`crawl-weekly.yml`) kontrollieren |

**Rollback:** Die alten Tabellen werden bis zum Go-Live weiter befüllt. Bei
Problemen genügt es, das Feature-Flag auszuschalten.

## 5. Offene Entscheidungen

1. **Beschreibungstexte für den Backfill:** Die Episodenbeschreibung wird heute
   nicht gespeichert. Optionen:
   a) neu crawlen (aufwendig, alte Mediathek-Seiten teils offline),
   b) neue Spalte `description` in `show_links` bzw. eine Tabelle `episodes`,
      ab sofort befüllt, und der Backfill nutzt, was noch erreichbar ist,
   c) Backfill nur ab 2025.
   → Empfehlung: **b** (die Beschreibung künftig immer speichern) und für
   ältere Folgen bestmöglich neu crawlen.
2. **Jahresrückblick 2026:** Mit der alten oder der neuen Taxonomie? Wenn der
   Backfill fertig ist, bietet sich die neue an.
3. **„Sonstiges“ (905):** Soll das in Charts angezeigt oder ausgeblendet werden?
4. **Geteilte Taxonomie:** Kopie in Frontend und Backend (mit Konsistenz-Test)
   oder ein gemeinsames Paket? → Empfehlung: **Kopie mit Test**, weil die
   Projekte getrennt deployt werden.
