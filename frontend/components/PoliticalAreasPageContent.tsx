"use client";

import { useUrlUpdater } from "@/hooks/useUrlUpdater";
import PoliticalAreasChart from "@/components/PoliticalAreasChart";
import type { PoliticalAreaStats, PoliticalAreaEpisodeRow } from "@/types";
import ShowOptionsButtons from "@/components/ShowOptionsButtons";
import PoliticalAreasTable from "./PoliticalAreasTable";
import { useYearList } from "@/hooks/useYearList";
import TopicPartyHeatmap from "@/components/TopicPartyHeatmap";
import PartyDominanceChart from "@/components/PartyDominanceChart";
import TopicsView from "@/components/TopicsView";
import type { EpisodeTopicRow, TopicTaxonomy } from "@/lib/topic-stats";

interface PoliticalAreasPageContentProps {
  initialStats: PoliticalAreaStats[];
  initialRows: PoliticalAreaEpisodeRow[];
  topicRows: EpisodeTopicRow[];
  taxonomy: TopicTaxonomy;
  initialShow: string;
  initialYear: string;
  initialChannel?: string;
}

export default function PoliticalAreasPageContent({
  initialStats,
  initialRows,
  topicRows,
  taxonomy,
  initialShow,
  initialYear,
  initialChannel,
}: PoliticalAreasPageContentProps) {
  const updateUrl = useUrlUpdater();
  const years = useYearList(2024);

  const handleShowChange = (showValue: string) => {
    updateUrl({ show: showValue });
  };

  const handleYearChange = (yearValue: string) => {
    updateUrl({ year: yearValue });
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2 dark:text-gray-100">
          🏛️ Politische Themenbereiche
        </h1>
        <p className="text-gray-600 mb-4 dark:text-gray-300">
          Verteilung der politischen Themen in deutschen TV-Talkshows
        </p>

        <ShowOptionsButtons
          onShowChange={handleShowChange}
          selectedShow={initialShow}
          selectedChannel={initialChannel}
        />
      </div>

      {initialShow === "Pinar Atalay" ? (
        <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg text-yellow-800">
          Die Darstellung der politischen Themenbereiche für die Show{" "}
          <strong>Pinar Atalay</strong> ist derzeit nicht verfügbar.
        </div>
      ) : (
        <div className="relative">
          {initialYear === "all" && (
            <div className="mb-6 rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-100">
              {taxonomy === "v2"
                ? "Die feineren Themen werden erst für Sendungen ab dem 01.01.2027 erfasst. Ältere Sendungen findest du in der bisherigen Einteilung."
                : "Du siehst die bisherige Einteilung mit 7 Themenbereichen für Sendungen bis zum 31.12.2026."}{" "}
              <button
                type="button"
                className="cursor-pointer font-medium underline underline-offset-2"
                onClick={() =>
                  updateUrl({ taxonomy: taxonomy === "v2" ? "v1" : "v2" })
                }
              >
                {taxonomy === "v2"
                  ? "Zur bisherigen Ansicht (bis 2026)"
                  : "Zur neuen Ansicht (ab 2027)"}
              </button>
            </div>
          )}

          {taxonomy === "v2" ? (
            <TopicsView
              rows={topicRows}
              selectedShow={initialShow}
              selectedYear={initialYear}
              years={years}
              onYearChange={handleYearChange}
            />
          ) : (
            <>
              <PoliticalAreasChart
                data={initialStats}
                rows={initialRows}
                selectedShow={initialShow}
                selectedYear={initialYear}
                years={years}
                handleYearChange={handleYearChange}
              />

              {/* Themen-Details Tabelle */}
              <PoliticalAreasTable politicalAreaStats={initialStats} />
            </>
          )}

          {/* Themen-Partei Matrix */}
          <TopicPartyHeatmap
            selectedShow={initialShow}
            selectedYear={initialYear}
            taxonomy={taxonomy}
          />

          {/* Partei-Dominanz Analyse */}
          <PartyDominanceChart
            selectedShow={initialShow}
            selectedYear={initialYear}
            taxonomy={taxonomy}
          />
        </div>
      )}
    </div>
  );
}
