"use client";

import { useState } from "react";
import { ChevronRight } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import ChannelOptionsButtons from "@/components/ChannelOptionsButtons";
import PoliticalAreasTable from "@/components/PoliticalAreasTable";
import { cn } from "@/lib/utils";
import {
  aggregateTopics,
  buildTopicTimeline,
  countEpisodes,
  TOPIC_BUCKETS,
  type EpisodeTopicRow,
  type TopicBucketCount,
} from "@/lib/topic-stats";

interface TopicsViewProps {
  rows: EpisodeTopicRow[];
  selectedShow: string;
  selectedYear: string;
  years: string[];
  onYearChange: (year: string) => void;
}

const MODES = [
  { primaryOnly: false, label: "Alle Themen" },
  { primaryOnly: true, label: "Nur Hauptthema" },
];

/** Themenansicht für Folgen ab 2027: Oberbereiche, aufklappbar zu Unterthemen. */
export default function TopicsView({
  rows,
  selectedShow,
  selectedYear,
  years,
  onYearChange,
}: TopicsViewProps) {
  const [primaryOnly, setPrimaryOnly] = useState(false);

  const visibleRows = primaryOnly ? rows.filter((r) => r.is_primary) : rows;
  const buckets = aggregateTopics(visibleRows);
  const totalEpisodes = countEpisodes(visibleRows);
  const topicStats = buckets
    .flatMap((bucket) => bucket.topics)
    .filter((topic) => topic.count > 0)
    .map(({ id, label, count }) => ({
      area_id: id,
      area_label: label,
      count,
    }));

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>
            {selectedShow === "all"
              ? "Politische Themen in allen Shows"
              : `Politische Themen bei ${selectedShow}`}
          </CardTitle>
          <CardDescription>
            Jede Sendung hat ein Hauptthema und bis zu zwei weitere Themen.
          </CardDescription>
          <div className="flex flex-wrap items-end gap-4">
            <div>
              <label
                htmlFor="topics-year"
                className="text-sm font-medium mb-2 block"
              >
                Jahr auswählen:
              </label>
              <NativeSelect
                id="topics-year"
                value={selectedYear}
                onChange={(e) => onYearChange(e.target.value)}
              >
                <NativeSelectOption value="all">Insgesamt</NativeSelectOption>
                {years.map((y) => (
                  <NativeSelectOption key={y} value={y}>
                    {y}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </div>
            <div
              role="group"
              aria-label="Gezählte Themen"
              className="flex rounded-md border border-gray-200 dark:border-gray-700 overflow-hidden"
            >
              {MODES.map((mode) => (
                <button
                  key={mode.label}
                  type="button"
                  aria-pressed={primaryOnly === mode.primaryOnly}
                  onClick={() => setPrimaryOnly(mode.primaryOnly)}
                  className={cn(
                    "h-9 px-3 text-sm font-medium cursor-pointer transition-colors",
                    primaryOnly === mode.primaryOnly
                      ? "bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900"
                      : "text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800",
                  )}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>
          <ChannelOptionsButtons />
        </CardHeader>
        <CardContent>
          {totalEpisodes === 0 ? (
            <p className="rounded-lg border border-dashed border-gray-200 dark:border-gray-800 p-8 text-center text-gray-500 dark:text-gray-400">
              Für diese Auswahl sind noch keine Themen erfasst.
            </p>
          ) : (
            <div className="flex flex-col gap-10">
              <TopicBars buckets={buckets} totalEpisodes={totalEpisodes} />
              <TopicTimelineTable rows={visibleRows} year={selectedYear} />
            </div>
          )}
        </CardContent>
      </Card>

      <PoliticalAreasTable politicalAreaStats={topicStats} />
    </>
  );
}

function TopicBars({
  buckets,
  totalEpisodes,
}: {
  buckets: TopicBucketCount[];
  totalEpisodes: number;
}) {
  const [openIds, setOpenIds] = useState<ReadonlySet<number>>(new Set());
  const maxCount = Math.max(...buckets.map((bucket) => bucket.count), 1);

  const toggle = (id: number) =>
    setOpenIds((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  return (
    <section>
      <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
        Sendungen nach Themenbereich
      </h3>
      <p className="mb-3 text-xs text-gray-500 dark:text-gray-400">
        {totalEpisodes} {totalEpisodes === 1 ? "Sendung" : "Sendungen"}{" "}
        ausgewertet. Tippe auf einen Bereich, um die Unterthemen zu sehen.
      </p>
      <ul className="space-y-1">
        {buckets.map((bucket) => {
          const expandable = bucket.topics.length > 1;
          const open = expandable && openIds.has(bucket.id);
          const bar = (
            <CountBar
              label={bucket.label}
              count={bucket.count}
              maxCount={maxCount}
              totalEpisodes={totalEpisodes}
              color={bucket.color}
            />
          );

          return (
            <li key={bucket.id}>
              {expandable ? (
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => toggle(bucket.id)}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-md px-1 py-1.5 text-left hover:bg-gray-50 dark:hover:bg-gray-900/50"
                >
                  <ChevronRight
                    aria-hidden
                    className={cn(
                      "h-4 w-4 shrink-0 text-gray-400 transition-transform",
                      open && "rotate-90",
                    )}
                  />
                  {bar}
                </button>
              ) : (
                <div className="flex items-center gap-2 px-1 py-1.5 pl-7">
                  {bar}
                </div>
              )}
              {open && (
                <ul className="mb-3 ml-3 space-y-2 border-l border-gray-200 py-1 pl-4 pr-1 dark:border-gray-800">
                  {bucket.topics.map((topic) => (
                    <li key={topic.id} className="flex">
                      <CountBar
                        label={topic.label}
                        description={topic.description}
                        count={topic.count}
                        maxCount={maxCount}
                        totalEpisodes={totalEpisodes}
                        color={bucket.color}
                        small
                      />
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function CountBar({
  label,
  description,
  count,
  maxCount,
  totalEpisodes,
  color,
  small = false,
}: {
  label: string;
  description?: string;
  count: number;
  maxCount: number;
  totalEpisodes: number;
  color: string;
  small?: boolean;
}) {
  const share = Math.round((count / totalEpisodes) * 100);

  return (
    <span
      className="block min-w-0 flex-1"
      title={`${label}: ${count} von ${totalEpisodes} Sendungen (${share} %)`}
    >
      <span className="flex items-baseline justify-between gap-3">
        <span
          className={cn(
            "text-gray-900 dark:text-gray-100",
            small ? "text-xs" : "text-sm font-medium",
          )}
        >
          {label}
        </span>
        <span className="shrink-0 text-xs tabular-nums text-gray-600 dark:text-gray-400">
          {count} ({share} %)
        </span>
      </span>
      {description && (
        <span className="block text-xs text-gray-500 dark:text-gray-400">
          {description}
        </span>
      )}
      <span
        className={cn(
          "mt-1 block rounded-r bg-gray-100 dark:bg-gray-800",
          small ? "h-1.5" : "h-3",
        )}
      >
        <span
          className="block h-full rounded-r"
          style={{
            width: `${(count / maxCount) * 100}%`,
            backgroundColor: color,
          }}
        />
      </span>
    </span>
  );
}

const INTENSITY_CLASSES = [
  "bg-indigo-100 text-indigo-900 dark:bg-indigo-950 dark:text-indigo-200",
  "bg-indigo-300 text-indigo-950 dark:bg-indigo-800 dark:text-indigo-100",
  "bg-indigo-600 text-white dark:bg-indigo-600 dark:text-white",
  "bg-indigo-800 text-white dark:bg-indigo-300 dark:text-indigo-950",
];

function TopicTimelineTable({
  rows,
  year,
}: {
  rows: EpisodeTopicRow[];
  year: string;
}) {
  const { months, counts } = buildTopicTimeline(rows, year);
  const maxCount = Math.max(...counts.values(), 1);

  return (
    <section>
      <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
        Themen nach Zeitverlauf
      </h3>
      <p className="mb-3 text-xs text-gray-500 dark:text-gray-400">
        Anzahl der Sendungen pro Monat. Je kräftiger das Feld, desto häufiger das
        Thema.
      </p>
      <div className="relative overflow-x-auto">
        <table className="w-full border-separate border-spacing-0.5 text-xs">
          <thead>
            <tr>
              <th
                scope="col"
                className="sticky left-0 bg-card px-1 text-left font-medium text-gray-500 dark:text-gray-400"
              >
                Themenbereich
              </th>
              {months.map((month) => (
                <th
                  key={month.key}
                  scope="col"
                  className="min-w-9 whitespace-nowrap px-1 font-medium text-gray-500 dark:text-gray-400"
                >
                  {month.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {TOPIC_BUCKETS.map((bucket) => (
              <tr key={bucket.id}>
                <th
                  scope="row"
                  className="sticky left-0 min-w-32 bg-card px-1 text-left font-normal text-gray-700 dark:text-gray-300"
                >
                  {bucket.label}
                </th>
                {months.map((month) => {
                  const count = counts.get(`${bucket.id}|${month.key}`) ?? 0;
                  const level =
                    Math.ceil((count / maxCount) * INTENSITY_CLASSES.length) - 1;
                  return (
                    <td
                      key={month.key}
                      title={`${bucket.label}, ${month.label}: ${count}`}
                      className={cn(
                        "h-8 rounded text-center tabular-nums",
                        count > 0
                          ? INTENSITY_CLASSES[level]
                          : "bg-gray-50 dark:bg-gray-900/50",
                      )}
                    >
                      {count > 0 ? count : <span className="sr-only">0</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
