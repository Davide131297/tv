# Öffentliche API-Dokumentation (v1)

Dieses Dokument beschreibt die öffentliche API unter `/api/v1/`.
Diese Endpunkte ermöglichen externen Nutzern den Zugriff auf Daten zu politischen Parteien, Politiker-Auftritten und diskutierten Themen in TV-Sendungen.

**Basis-URL**: `https://polittalk-watcher.de/api/v1`

---

## 1. Parteien-Zeitverlauf

**Endpunkt**: `GET /party-timeline`

Gibt die Häufigkeit von Parteiauftritten im Zeitverlauf zurück, gruppiert nach Monat. Ohne Parameter wird das aktuelle Jahr verwendet.

### Parameter

| Parameter    | Typ    | Erforderlich | Beschreibung                                                                                      |
| ------------ | ------ | ------------ | ------------------------------------------------------------------------------------------------- |
| `year`       | string | Nein         | Filter nach Jahr (z.B. `2024` oder `2025`). Standard: aktuelles Jahr. Nutze `all` für alle Jahre. |
| `show`       | string | Nein         | Filter nach Sendungsname (z.B. `Markus Lanz`).                                                    |
| `tv_channel` | string | Nein         | Filter nach TV-Sender (z.B. `ZDF`).                                                               |

### Antwort-Beispiel

```json
{
  "success": true,
  "data": [
    {
      "month": "2024-01",
      "CDU": 5,
      "SPD": 3,
      "Grüne": 2
    },
    ...
  ],
  "parties": ["CDU", "SPD", "Grüne"],
  "year": "2024"
}
```

---

## 2. Politische Themenbereiche

**Endpunkt**: `GET /political-areas`

> **Hinweis:** Dieser Endpunkt enthält nur Sendungen bis zum 31.12.2026. Für Sendungen ab dem 01.01.2027 gibt es [`/api/v2/topics`](#5-themen-ab-2027-v2).

Gibt Statistiken zu den in Sendungen diskutierten politischen Themen zurück. Ohne Parameter werden alle Jahre und Sendungen berücksichtigt.

### Parameter

| Parameter    | Typ    | Erforderlich | Beschreibung                    |
| ------------ | ------ | ------------ | ------------------------------- |
| `year`       | string | Nein         | Filter nach Jahr (z.B. `2024`). |
| `show`       | string | Nein         | Filter nach Sendungsname.       |
| `tv_channel` | string | Nein         | Filter nach TV-Sender.          |

### Antwort-Beispiel

```json
{
  "success": true,
  "data": [
    {
      "area_id": 1,
      "area_label": "Wirtschaft",
      "count": 15
    },
    ...
  ],
  "total": 120
}
```

---

## 3. Politiker-Details

**Endpunkt**: `GET /politician-details`

Gibt eine Liste von Auftritten für einen bestimmten Politiker zurück. Ohne Jahr wird jedes Jahr berücksichtigt.

### Parameter

| Parameter    | Typ    | Erforderlich | Beschreibung                                                    |
| ------------ | ------ | ------------ | --------------------------------------------------------------- |
| `first_name` | string | **Ja**       | Der Vorname des Politikers (z.B. "Alice"). Alias: `firstname`.  |
| `last_name`  | string | **Ja**       | Der Nachname des Politikers (z.B. "Weidel"). Alias: `lastname`. |
| `year`       | string | Nein         | Filter nach Jahr (z.B. `2024`).                                 |

### Antwort-Beispiel

```json
{
  "success": true,
  "data": [
    {
      "id": "uuid...",
      "show_name": "Markus Lanz",
      "episode_date": "2024-03-12",
      "episode_url": "https://..."
    },
    ...
  ],
  "count": 15
}
```

---

## 4. Politik (Allgemeine Statistiken)

**Endpunkt**: `GET /politics`

Ein vielseitiger Endpunkt, der verschiedene Arten von Statistiken basierend auf dem `type`-Parameter zurückgibt.

### Parameter

| Parameter | Typ    | Erforderlich | Beschreibung                                  |
| --------- | ------ | ------------ | --------------------------------------------- |
| `type`    | string | **Ja**       | Die Art der Statistik. Optionen: siehe unten. |
| `year`    | string | Nein         | Filter nach Jahr.                             |
| `show`    | string | Nein         | Filter nach Sendungsname.                     |
| `limit`   | number | Nein         | Begrenzt die Anzahl der Ergebnisse.           |

### Verfügbare `type`-Werte

#### `party-stats`

Gibt die Gesamtanzahl der Auftritte pro Partei zurück.

```json
{
  "success": true,
  "data": [
    { "party_name": "CDU", "count": 50 },
    ...
  ]
}
```

#### `episodes`

Gibt eine Liste von Episoden und der Anzahl der Politiker darin zurück.

```json
{
  "success": true,
  "data": [
    { "episode_date": "2024-01-01", "politician_count": 3 },
    ...
  ]
}
```

#### `episodes-with-politicians`

Gibt Episoden mit einer Aufschlüsselung der aufgetretenen Politiker zurück.

```json
{
  "success": true,
  "data": [
    {
      "episode_date": "2024-01-01",
      "politicians": [{ "name": "Name", "party_name": "Partei" }]
    }
  ]
}
```

#### `recent`

Gibt die aktuellsten Politiker-Auftritte zurück.

```json
{
  "success": true,
  "data": [{ "show_name": "...", "politician_name": "..." }]
}
```

#### `summary`

Gibt allgemeine Zusammenfassungs-Statistiken zurück (Gesamtauftritte, Episoden, Politiker, etc.).

```json
{
  "success": true,
  "data": {
    "total_appearances": 150,
    "unique_politicians": 40,
    ...
  }
}
```

#### `detailed-appearances`

Gibt eine paginierte Liste aller Auftritte zurück.

- **Zusatz-Parameter**: `offset` (number).

```json
{
  "success": true,
  "data": [...],
  "pagination": { "total": 100, "limit": 10, "offset": 0 }
}
```

#### `politician-rankings`

Gibt ein Ranking der Politiker nach Anzahl der Auftritte zurück.

```json
{
  "success": true,
  "data": [
    { "politician_name": "Name", "total_appearances": 12, ... }
  ]
}
```

#### `topic-party-matrix`

Gibt eine Matrix von Parteien vs. diskutierten Themen zurück.

```json
{
  "success": true,
  "data": {
    "topics": [...],
    "parties": [...],
    "matrix": [ { "party": "CDU", "topicId": 1, "count": 5 } ]
  }
}
```

---

## 5. Themen ab 2027 (v2)

**Endpunkt**: `GET https://polittalk-watcher.de/api/v2/topics`

Gibt die Themen von Sendungen ab dem 01.01.2027 zurück, gruppiert nach Oberbereichen mit Unterthemen. Jede Sendung hat genau ein Hauptthema und bis zu zwei weitere Themen.

### Parameter

| Parameter    | Typ    | Erforderlich | Beschreibung                                       |
| ------------ | ------ | ------------ | -------------------------------------------------- |
| `year`       | string | Nein         | Filter nach Jahr (z.B. `2027`).                    |
| `show`       | string | Nein         | Filter nach Sendungsname.                          |
| `tv_channel` | string | Nein         | Filter nach TV-Sender.                             |
| `primary`    | string | Nein         | `true` zählt nur das Hauptthema jeder Sendung.     |

`count` ist die Anzahl der Sendungen. Hat eine Sendung mehrere Unterthemen aus einem Oberbereich, zählt sie dort nur einmal. „Sonstiges / Unterhaltung“ (`905`) wird als eigener Bereich ausgegeben.

### Antwort-Beispiel

```json
{
  "success": true,
  "data": [
    {
      "id": 3,
      "label": "Außen- & Sicherheitspolitik",
      "color": "#ea580c",
      "count": 12,
      "topics": [
        {
          "id": 301,
          "label": "Russland & Ukraine",
          "description": "Krieg, Waffenlieferungen, Waffenstillstand, Sanktionen",
          "count": 9
        }
      ]
    }
  ],
  "rows": [
    {
      "show_name": "Markus Lanz",
      "episode_date": "2027-01-12",
      "topic_id": 301,
      "is_primary": true
    }
  ],
  "total_episodes": 30
}
```
