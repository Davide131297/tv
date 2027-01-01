import { NextRequest, NextResponse } from "next/server";
import { getEpisodeTopics } from "@/lib/politics-data";
import { aggregateTopics, countEpisodes } from "@/lib/topic-stats";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const show = searchParams.get("show");
  const year = searchParams.get("year");
  const primaryOnly = searchParams.get("primary") === "true";

  if (year && year !== "all" && !/^\d{4}$/.test(year)) {
    return NextResponse.json(
      { success: false, error: "Invalid year parameter" },
      { status: 400 },
    );
  }

  try {
    const allRows = await getEpisodeTopics({
      show,
      year,
      tv_channel: searchParams.get("tv_channel"),
    });
    const rows = primaryOnly ? allRows.filter((r) => r.is_primary) : allRows;

    return NextResponse.json({
      success: true,
      data: aggregateTopics(rows),
      rows,
      total_episodes: countEpisodes(rows),
      metadata: {
        show_filter: show || "all",
        year_filter: year || "all",
        primary_only: primaryOnly,
      },
    });
  } catch (error) {
    console.error("API Error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 },
    );
  }
}
