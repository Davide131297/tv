"use client";

import { useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";
import {
  FIRST_REVIEW_YEAR,
  getLatestReviewYear,
  isReviewSeason,
  YEAR_REVIEW_OPEN_EVENT,
} from "@/lib/year-review";

const openReview = () =>
  window.dispatchEvent(new Event(YEAR_REVIEW_OPEN_EVENT));

/** Datum erst im Browser auswerten: Die Startseite wird statisch gebaut. */
function useReviewYear(seasonOnly: boolean) {
  const [year, setYear] = useState<number | null>(null);
  useEffect(() => {
    const now = new Date();
    const latest = getLatestReviewYear(now);
    if (latest >= FIRST_REVIEW_YEAR && (!seasonOnly || isReviewSeason(now))) {
      setYear(latest);
    }
  }, [seasonOnly]);
  return year;
}

/** Hinweis auf der Startseite, nur vom 15. Dezember bis 31. Januar */
export function YearReviewTeaser() {
  const year = useReviewYear(true);
  if (!year) return null;
  return (
    <button
      type="button"
      onClick={openReview}
      className="mb-8 flex w-full cursor-pointer items-center justify-between gap-4 rounded-xl bg-blue-950 p-5 text-left text-white transition-colors outline-none hover:bg-blue-900 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 sm:p-6 dark:border dark:border-blue-800"
    >
      <span>
        <span className="block text-lg font-semibold sm:text-xl">
          Das Talkshow-Jahr {year}
        </span>
        <span className="mt-1 block text-sm text-blue-100">
          Wer war am häufigsten zu Gast? Hier geht es zum Rückblick.
        </span>
      </span>
      <ChevronRight className="size-6 shrink-0" aria-hidden="true" />
    </button>
  );
}

/** Dauerhafter Link im Footer */
export function YearReviewFooterLink() {
  const year = useReviewYear(false);
  if (!year) return null;
  return (
    <button
      type="button"
      onClick={openReview}
      className="cursor-pointer text-black/70 dark:text-gray-300 hover:text-black/90 dark:hover:text-white hover:underline transition-colors"
    >
      Rückblick {year}
    </button>
  );
}
