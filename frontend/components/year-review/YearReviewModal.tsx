"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import {
  getLatestReviewYear,
  isReviewSeason,
  parseReviewYear,
  YEAR_REVIEW_OPEN_EVENT,
  type YearReview,
} from "@/lib/year-review";
import { SLIDES } from "./YearReviewSlides";

const SWIPE_DISTANCE = 50;
const seenKey = (year: number) => `year-review-${year}-seen`;

export default function YearReviewModal() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [year, setYear] = useState<number | null>(null);
  const [review, setReview] = useState<YearReview | null>(null);
  const [failed, setFailed] = useState(false);
  const [index, setIndex] = useState(0);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const scrollArea = useRef<HTMLDivElement>(null);

  const openReview = useCallback((reviewYear: number) => {
    localStorage.setItem(seenKey(reviewYear), "1");
    setYear(reviewYear);
    setIndex(0);
    setFailed(false);
    setOpen(true);
  }, []);

  useEffect(() => {
    const onOpen = () => openReview(getLatestReviewYear(new Date()));
    window.addEventListener(YEAR_REVIEW_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(YEAR_REVIEW_OPEN_EVENT, onOpen);
  }, [openReview]);

  // Geteilter Link (?rueckblick=2026) oder einmalig automatisch auf der Startseite.
  // Erst nach der Cookie-Entscheidung, damit sich nicht zwei Dialoge überlagern.
  useEffect(() => {
    if (pathname !== "/") return;
    const now = new Date();
    const linkedYear = parseReviewYear(
      new URLSearchParams(window.location.search).get("rueckblick"),
      now,
    );
    if (linkedYear) {
      openReview(linkedYear);
      return;
    }
    const latestYear = getLatestReviewYear(now);
    if (
      isReviewSeason(now) &&
      localStorage.getItem("cookie_consent") !== null &&
      localStorage.getItem(seenKey(latestYear)) === null
    ) {
      openReview(latestYear);
    }
  }, [pathname, openReview]);

  // Daten erst beim Öffnen laden
  useEffect(() => {
    if (!open || !year || failed || review?.year === year) return;
    const controller = new AbortController();
    fetch(`/api/year-review?year=${year}`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`Status ${res.status}`);
        return res.json();
      })
      .then((json: { data: YearReview }) => setReview(json.data))
      .catch((error) => {
        if (controller.signal.aborted) return;
        console.error("Jahresrückblick konnte nicht geladen werden:", error);
        setFailed(true);
      });
    return () => controller.abort();
  }, [open, year, failed, review]);

  const loaded = review && review.year === year ? review : null;
  const slides = loaded
    ? SLIDES.filter((s) => s.isAvailable?.(loaded) ?? true)
    : [];
  const slide = slides[index];
  const isLast = index === slides.length - 1;

  const goTo = (next: number) => {
    if (next < 0 || next >= slides.length) return;
    setIndex(next);
    scrollArea.current?.scrollTo({ top: 0 });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        className="flex h-[min(44rem,calc(100dvh-2rem))] flex-col gap-0 overflow-hidden p-0 outline-none sm:max-w-md"
        onOpenAutoFocus={(e) => {
          // Dialog selbst fokussieren statt des Schließen-Knopfs
          e.preventDefault();
          (e.currentTarget as HTMLElement).focus();
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") goTo(index + 1);
          if (e.key === "ArrowLeft") goTo(index - 1);
        }}
        onTouchStart={(e) => {
          const { clientX: x, clientY: y } = e.touches[0];
          touchStart.current = e.touches.length === 1 ? { x, y } : null;
        }}
        onTouchEnd={(e) => {
          if (!touchStart.current) return;
          const dx = e.changedTouches[0].clientX - touchStart.current.x;
          const dy = e.changedTouches[0].clientY - touchStart.current.y;
          touchStart.current = null;
          if (Math.abs(dx) < SWIPE_DISTANCE || Math.abs(dx) < Math.abs(dy) * 2)
            return;
          goTo(index + (dx < 0 ? 1 : -1));
        }}
      >
        {loaded && slide ? (
          <>
            <nav
              className="flex gap-1 pt-3 pr-12 pl-6"
              aria-label="Seiten des Rückblicks"
            >
              {slides.map((s, i) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => goTo(i)}
                  aria-label={`Seite ${i + 1}: ${s.title(loaded)}`}
                  aria-current={i === index ? "step" : undefined}
                  className="group flex h-6 flex-1 cursor-pointer items-center rounded outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  <span
                    className={cn(
                      "h-1 w-full rounded-full transition-colors",
                      i <= index
                        ? "bg-blue-600 dark:bg-blue-500"
                        : "bg-muted-foreground/30 group-hover:bg-muted-foreground/60",
                    )}
                  />
                </button>
              ))}
            </nav>
            <div
              ref={scrollArea}
              className="min-h-0 flex-1 overflow-y-auto px-6 pt-4 pb-6"
            >
              <div
                key={slide.key}
                className="animate-in fade-in-0 slide-in-from-right-4 duration-300 motion-reduce:animate-none"
              >
                <div className="mb-6 space-y-2" aria-live="polite">
                  <DialogTitle className="text-2xl leading-tight font-bold text-balance">
                    {slide.title(loaded)}
                  </DialogTitle>
                  <DialogDescription>
                    {slide.description(loaded)}
                  </DialogDescription>
                </div>
                <slide.Content review={loaded} />
              </div>
            </div>
            <div className="flex items-center justify-between border-t px-6 py-3">
              <Button
                variant="ghost"
                onClick={() => goTo(index - 1)}
                disabled={index === 0}
              >
                <ChevronLeft aria-hidden="true" />
                Zurück
              </Button>
              <span className="text-sm text-muted-foreground tabular-nums">
                {index + 1} / {slides.length}
              </span>
              <Button onClick={() => (isLast ? setOpen(false) : goTo(index + 1))}>
                {isLast ? "Schließen" : "Weiter"}
                {!isLast && <ChevronRight aria-hidden="true" />}
              </Button>
            </div>
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
            <DialogTitle>Jahresrückblick {year}</DialogTitle>
            <DialogDescription role="status">
              {failed
                ? "Der Rückblick konnte nicht geladen werden."
                : "Daten werden geladen …"}
            </DialogDescription>
            {failed && (
              <Button variant="outline" onClick={() => setFailed(false)}>
                Erneut versuchen
              </Button>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
