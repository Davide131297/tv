import express from "express";
import dotenv from "dotenv";

// Crawler imports
import CrawlLanz from "./crawler/lanz.js";
import {
  crawlNewMaybritIllnerEpisodes,
  crawlAllMaybritIllnerEpisodes,
} from "./crawler/illner.js";
import crawlHartAberFair from "./crawler/haf.js";
import {
  crawlNewMaischbergerEpisodes,
  crawlMaischbergerFull,
  clearMaischbergerData,
} from "./crawler/maischberger.js";
import {
  crawlIncrementalCarenMiosgaEpisodes,
  crawlAllCarenMiosgaEpisodes,
} from "./crawler/miosga.js";
import CrawlPinarAtalay from "./crawler/atalay.js";
import CrawlPhoenixRunde from "./crawler/phoenix-runde.js";
import CrawlPhoenixPersoenlich from "./crawler/phoenix-persoenlich.js";
import CrawlBlomePfeffer from "./crawler/blome-pfeffer.js";
import { crawlARDRatings, crawlZDFRatings } from "./crawler/tv-ratings.js";
import { crawlWahlen } from "./crawler/wahlen.js";
import {
  buildImportPreview,
  saveImportedPoliticians,
} from "./lib/episode-import-service.js";
import { parseImportConfirmPayload } from "./lib/episode-import.js";
import {
  abgeordnetenwatchStats,
  resetAbgeordnetenwatchStats,
} from "./lib/utils.js";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 8080;
const API_BEARER_TOKEN = process.env.CRAWL_API_KEY;

const requireBearerToken: express.RequestHandler = (req, res, next) => {
  if (!API_BEARER_TOKEN) {
    res.status(500).json({ error: "API bearer token is not configured" });
    return;
  }

  const authHeader = req.headers.authorization;
  const [scheme, token] = authHeader?.split(" ") ?? [];

  if (scheme !== "Bearer" || token !== API_BEARER_TOKEN) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  next();
};

// ============================================
// Health Check
// ============================================
app.get("/", (req, res) => {
  res.json({
    status: "Backend is running",
    timestamp: new Date().toISOString(),
  });
});

//app.use("/api", requireBearerToken);

// ============================================
// Crawler API Routes
// ============================================

// GET /api/crawl/all - Run all crawlers sequentially
app.get("/api/crawl/all", async (req, res) => {
  console.log("🚀 Starte alle Crawler...");
  const startTime = Date.now();
  resetAbgeordnetenwatchStats();

  const results: Record<string, { success: boolean; error?: string }> = {};

  const runCrawler = async (name: string, crawlerFn: () => Promise<any>) => {
    try {
      console.log(`\n🔄 Starte ${name} Crawler...`);
      await crawlerFn();
      results[name] = { success: true };
      console.log(`✅ ${name} Crawler abgeschlossen`);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      results[name] = { success: false, error: errorMessage };
      console.error(`❌ ${name} Crawler fehlgeschlagen:`, errorMessage);
    }
  };

  await runCrawler("Markus Lanz", CrawlLanz);
  await runCrawler("Maybrit Illner", crawlNewMaybritIllnerEpisodes);
  await runCrawler("Hart aber Fair", crawlHartAberFair);
  await runCrawler("Maischberger", crawlNewMaischbergerEpisodes);
  await runCrawler("Caren Miosga", crawlIncrementalCarenMiosgaEpisodes);
  await runCrawler("Wahltermine", crawlWahlen);
  // await runCrawler("Pinar Atalay", CrawlPinarAtalay);
  // await runCrawler("Phoenix Runde", CrawlPhoenixRunde);
  // await runCrawler("Phoenix Persönlich", CrawlPhoenixPersoenlich);
  // await runCrawler("Blome & Pfeffer", CrawlBlomePfeffer);

  const durationMs = Date.now() - startTime;
  const durationMin = Math.floor(durationMs / 60000);
  const durationSec = Math.floor((durationMs % 60000) / 1000);

  const successful = Object.values(results).filter((r) => r.success).length;
  const failed = Object.values(results).filter((r) => !r.success).length;
  const abgeordnetenwatch = {
    apiFailures: abgeordnetenwatchStats.apiFailures,
    botChallenges: abgeordnetenwatchStats.botChallenges,
    dbFallbackHits: abgeordnetenwatchStats.dbFallbackHits,
    // Gäste, die wegen API-Ausfall weder geprüft noch in der DB gefunden wurden
    // (meist Journalisten/Experten, können aber auch neue Politiker sein)
    uncheckedGuests: [...abgeordnetenwatchStats.dbFallbackMisses],
  };

  console.log(
    `\n🎉 Alle Crawler abgeschlossen in ${durationMin}m ${durationSec}s`,
  );
  console.log(`✅ Erfolgreich: ${successful} | ❌ Fehlgeschlagen: ${failed}`);
  if (abgeordnetenwatch.apiFailures > 0) {
    console.warn(
      `⚠️  abgeordnetenwatch: ${abgeordnetenwatch.apiFailures} fehlgeschlagene Abfragen (davon ${abgeordnetenwatch.botChallenges} Bot-Abfrage), ${abgeordnetenwatch.dbFallbackHits} per DB-Fallback zugeordnet`,
    );
  }

  const warnings: string[] = [];
  if (abgeordnetenwatch.apiFailures > 0) {
    warnings.push(
      `abgeordnetenwatch-API ${abgeordnetenwatch.apiFailures}x nicht erreichbar` +
        (abgeordnetenwatch.botChallenges > 0
          ? ` (${abgeordnetenwatch.botChallenges}x BunnyCDN-Bot-Abfrage)`
          : "") +
        `; ${abgeordnetenwatch.dbFallbackHits} Politiker aus der DB übernommen, ` +
        `${abgeordnetenwatch.uncheckedGuests.length} Gäste ungeprüft`,
    );
  }

  // 200 = alles ok, 207 = teilweise fehlgeschlagen, 500 = alle Crawler fehlgeschlagen
  const status = failed === 0 ? 200 : successful === 0 ? 500 : 207;

  res.status(status).json({
    message:
      failed === 0
        ? "All crawlers completed"
        : `${failed} crawler(s) failed`,
    duration: `${durationMin}m ${durationSec}s`,
    successful,
    failed,
    results,
    abgeordnetenwatch,
    warnings,
  });
});

// POST /api/crawl/lanz
app.post("/api/crawl/lanz", async (req, res) => {
  try {
    const result = await CrawlLanz();
    res.json(result);
  } catch (error) {
    console.error("❌ Lanz Crawler Fehler:", error);
    res.status(500).json({ error: "Lanz crawler failed" });
  }
});

// POST /api/crawl/illner
app.post("/api/crawl/illner", async (req, res) => {
  try {
    const { runType } = req.body || {};

    if (runType === "full") {
      await crawlAllMaybritIllnerEpisodes();
      res.json({ message: "Illner full crawl completed" });
    } else {
      await crawlNewMaybritIllnerEpisodes();
      res.json({ message: "Illner incremental crawl completed" });
    }
  } catch (error) {
    console.error("❌ Illner Crawler Fehler:", error);
    res.status(500).json({ error: "Illner crawler failed" });
  }
});

// POST /api/crawl/haf
app.post("/api/crawl/haf", async (req, res) => {
  try {
    const result = await crawlHartAberFair();
    res.json(result);
  } catch (error) {
    console.error("❌ Hart aber Fair Crawler Fehler:", error);
    res.status(500).json({ error: "Hart aber Fair crawler failed" });
  }
});

// POST /api/crawl/maischberger
app.post("/api/crawl/maischberger", async (req, res) => {
  try {
    const { runType } = req.body || {};

    if (runType === "full") {
      await crawlMaischbergerFull();
      res.json({ message: "Maischberger full crawl completed" });
    } else {
      await crawlNewMaischbergerEpisodes();
      res.json({ message: "Maischberger incremental crawl completed" });
    }
  } catch (error) {
    console.error("❌ Maischberger Crawler Fehler:", error);
    res.status(500).json({ error: "Maischberger crawler failed" });
  }
});

// DELETE /api/crawl/maischberger
app.delete("/api/crawl/maischberger", async (req, res) => {
  try {
    const deletedCount = await clearMaischbergerData();
    res.json({
      message: `${deletedCount} Maischberger entries deleted`,
      deletedCount,
    });
  } catch (error) {
    console.error("❌ Maischberger Lösch-Fehler:", error);
    res.status(500).json({ error: "Maischberger data deletion failed" });
  }
});

// POST /api/crawl/miosga
app.post("/api/crawl/miosga", async (req, res) => {
  try {
    const { runType } = req.body || {};

    if (runType === "full") {
      await crawlAllCarenMiosgaEpisodes();
      res.json({ message: "Miosga full crawl completed" });
    } else {
      await crawlIncrementalCarenMiosgaEpisodes();
      res.json({ message: "Miosga incremental crawl completed" });
    }
  } catch (error) {
    console.error("❌ Miosga Crawler Fehler:", error);
    res.status(500).json({ error: "Miosga crawler failed" });
  }
});

// POST /api/crawl/atalay
app.post("/api/crawl/atalay", async (req, res) => {
  try {
    const result = await CrawlPinarAtalay();
    res.json(result);
  } catch (error) {
    console.error("❌ Pinar Atalay Crawler Fehler:", error);
    res.status(500).json({ error: "Pinar Atalay crawler failed" });
  }
});

// POST /api/crawl/phoenix-runde
app.post("/api/crawl/phoenix-runde", async (req, res) => {
  try {
    const result = await CrawlPhoenixRunde();
    res.json(result);
  } catch (error) {
    console.error("❌ Phoenix Runde Crawler Fehler:", error);
    res.status(500).json({ error: "Phoenix Runde crawler failed" });
  }
});

// POST /api/crawl/phoenix-persoenlich
app.post("/api/crawl/phoenix-persoenlich", async (req, res) => {
  try {
    const result = await CrawlPhoenixPersoenlich();
    res.json(result);
  } catch (error) {
    console.error("❌ Phoenix Persönlich Crawler Fehler:", error);
    res.status(500).json({ error: "Phoenix Persönlich crawler failed" });
  }
});

// POST /api/crawl/blome-pfeffer
app.post("/api/crawl/blome-pfeffer", async (req, res) => {
  try {
    const result = await CrawlBlomePfeffer();
    res.json(result);
  } catch (error) {
    console.error("❌ Blome & Pfeffer Crawler Fehler:", error);
    res.status(500).json({ error: "Blome & Pfeffer crawler failed" });
  }
});

// POST /api/crawl/tv-ratings
app.post("/api/crawl/tv-ratings", async (req, res) => {
  console.log("📺 TV Ratings Crawler gestartet...");
  const results: Record<
    string,
    {
      success: boolean;
      found?: number;
      eligible?: number;
      savedCount?: number;
      saved?: unknown[];
      error?: string;
    }
  > = {};

  try {
    const result = await crawlARDRatings();
    results["ARD"] = {
      success: true,
      found: result.found,
      eligible: result.eligible,
      savedCount: result.saved.length,
      saved: result.saved,
    };
  } catch (error) {
    console.error("Fehler beim ARD Crawlen:", error);
    results["ARD"] = {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }

  try {
    const result = await crawlZDFRatings();
    results["ZDF"] = {
      success: true,
      found: result.found,
      eligible: result.eligible,
      savedCount: result.saved.length,
      saved: result.saved,
    };
  } catch (error) {
    console.error("Fehler beim ZDF Crawlen:", error);
    results["ZDF"] = {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }

  const allSuccess = Object.values(results).every((r) => r.success);

  res.status(allSuccess ? 200 : 207).json({
    message: allSuccess
      ? "TV Ratings Crawler erfolgreich abgeschlossen"
      : "TV Ratings Crawler mit Fehlern abgeschlossen",
    results,
  });
});

// POST /api/crawl/wahlen - Landtags- und Bundestagswahl-Termine
app.post("/api/crawl/wahlen", async (req, res) => {
  try {
    const result = await crawlWahlen();
    res.json(result);
  } catch (error) {
    console.error("❌ Wahltermine Crawler Fehler:", error);
    res.status(500).json({ error: "Wahlen crawler failed" });
  }
});

// ============================================
// Admin: Episoden-Import per Link
// ============================================

// POST /api/import-episode/preview - lädt die Episodenseite und gleicht Gäste ab, schreibt nichts in die DB
app.post("/api/import-episode/preview", requireBearerToken, async (req, res) => {
  const url: unknown = req.body?.url;

  if (typeof url !== "string" || !url.trim()) {
    res.status(400).json({ error: "Link fehlt." });
    return;
  }

  try {
    const preview = await buildImportPreview(url);
    res.json({ preview });
  } catch (error) {
    console.error("❌ Link-Import Vorschau Fehler:", error);
    res.status(400).json({
      error:
        error instanceof Error
          ? error.message
          : "Link konnte nicht ausgewertet werden.",
    });
  }
});

// POST /api/import-episode/confirm - speichert die in der Vorschau bestätigten Politiker
app.post("/api/import-episode/confirm", requireBearerToken, async (req, res) => {
  let payload;
  try {
    payload = parseImportConfirmPayload(req.body);
  } catch (error) {
    res.status(400).json({
      error: error instanceof Error ? error.message : "Ungültige Anfrage.",
    });
    return;
  }

  try {
    const result = await saveImportedPoliticians(payload);
    res.json(result);
  } catch (error) {
    console.error("❌ Link-Import Speichern Fehler:", error);
    res.status(500).json({ error: "Politiker konnten nicht gespeichert werden." });
  }
});

// ============================================
// Start Server
// ============================================
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server läuft auf Port ${PORT}`);
});

export default app;
