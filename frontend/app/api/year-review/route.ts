import { NextRequest, NextResponse } from "next/server";
import { getYearReview } from "@/lib/politics-data";
import { parseReviewYear } from "@/lib/year-review";

// Öffentlicher, rein lesender Endpunkt für den Jahresrückblick (nur Aggregate).
export async function GET(request: NextRequest) {
  const year = parseReviewYear(
    request.nextUrl.searchParams.get("year"),
    new Date(),
  );
  if (!year) {
    return NextResponse.json(
      { success: false, error: "Für dieses Jahr gibt es keinen Rückblick" },
      { status: 400 },
    );
  }

  try {
    const data = await getYearReview(year);
    if (!data) {
      return NextResponse.json(
        { success: false, error: "Keine Daten für dieses Jahr" },
        { status: 404 },
      );
    }
    return NextResponse.json(
      { success: true, data },
      {
        headers: {
          "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
        },
      },
    );
  } catch (error) {
    console.error("API Error (year-review):", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 },
    );
  }
}
