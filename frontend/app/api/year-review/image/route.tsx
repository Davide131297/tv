import { ImageResponse } from "next/og";
import { NextRequest, NextResponse } from "next/server";
import { getYearReview } from "@/lib/politics-data";
import {
  formatPercent,
  parseReviewYear,
  shortPartyName,
  type YearReview,
} from "@/lib/year-review";

// Hochformat 4:5, passt für Threads, Bluesky und Instagram
const SIZE = { width: 1080, height: 1350 };

function Fact({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        borderTop: "2px solid rgba(255,255,255,0.25)",
        paddingTop: 26,
      }}
    >
      <div style={{ display: "flex", fontSize: 30, color: "#bfdbfe" }}>
        {label}
      </div>
      <div style={{ display: "flex", fontSize: 58, lineHeight: 1.2 }}>
        {value}
      </div>
      <div style={{ display: "flex", fontSize: 32, color: "#dbeafe" }}>
        {detail}
      </div>
    </div>
  );
}

function ShareCard({ review }: { review: YearReview }) {
  const politician = review.topPoliticians[0];
  const party = review.parties[0];
  const topic = review.topics[0];

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 80,
        background: "#172554",
        color: "#ffffff",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", fontSize: 36, color: "#bfdbfe" }}>
          Das Talkshow-Jahr
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 220,
            lineHeight: 1,
            letterSpacing: -10,
          }}
        >
          {review.year}
        </div>
        <div style={{ display: "flex", fontSize: 36, marginTop: 20 }}>
          {`${review.totals.appearances} Auftritte in ${review.totals.episodes} Sendungen`}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 34 }}>
        <Fact
          label="Häufigster Gast"
          value={politician.name}
          detail={`${shortPartyName(politician.party)}, ${politician.appearances} Auftritte`}
        />
        <Fact
          label="Häufigste Partei"
          value={shortPartyName(party.party)}
          detail={`${formatPercent(party.share)} aller Auftritte`}
        />
        {topic && (
          <Fact
            label="Thema des Jahres"
            value={topic.label}
            detail={`in ${formatPercent(topic.share)} der Sendungen`}
          />
        )}
      </div>

      <div style={{ display: "flex", fontSize: 32, color: "#bfdbfe" }}>
        polittalk-watcher.de
      </div>
    </div>
  );
}

export async function GET(request: NextRequest) {
  const year = parseReviewYear(
    request.nextUrl.searchParams.get("year"),
    new Date(),
  );
  if (!year) {
    return NextResponse.json(
      { error: "Für dieses Jahr gibt es keinen Rückblick" },
      { status: 400 },
    );
  }

  try {
    const review = await getYearReview(year);
    if (!review) {
      return NextResponse.json(
        { error: "Keine Daten für dieses Jahr" },
        { status: 404 },
      );
    }
    return new ImageResponse(<ShareCard review={review} />, {
      ...SIZE,
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  } catch (error) {
    console.error("API Error (year-review/image):", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
