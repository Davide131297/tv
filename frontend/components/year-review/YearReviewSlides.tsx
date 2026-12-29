"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Download, Share2, X } from "lucide-react";
import { AnimatedCounter } from "@/components/AnimatedCounter";
import { Button } from "@/components/ui/button";
import { getPartyBorderedBadgeClasses } from "@/lib/party-colors";
import { cn } from "@/lib/utils";
import {
  formatPercent,
  formatReviewDate,
  formatViewers,
  getBiggestPartyJump,
  joinGerman,
  MONTH_NAMES,
  shortPartyName,
  type ReviewPolitician,
  type YearReview,
} from "@/lib/year-review";
import { PARTY_COLORS } from "@/types";

type SlideProps = { review: YearReview };

export interface Slide {
  key: string;
  title: (review: YearReview) => string;
  description: (review: YearReview) => string;
  Content: React.ComponentType<SlideProps>;
  /** Slide weglassen, wenn die Daten dafür fehlen */
  isAvailable?: (review: YearReview) => boolean;
}

const VISIBLE_PARTIES = 8;

const signed = (value: number) =>
  `${value > 0 ? "+" : value < 0 ? "−" : "±"}${Math.abs(value)}`;

function PartyBadge({ party }: { party: string }) {
  return (
    <span
      className={cn(
        "shrink-0 rounded-full border px-2 py-0.5 text-xs whitespace-nowrap",
        getPartyBorderedBadgeClasses(party),
      )}
    >
      {shortPartyName(party)}
    </span>
  );
}

/** Balken mit Strich für den Vorjahreswert; Werte sind Anteile an `max`. */
function ComparisonBar({
  value,
  previous,
  max,
  color,
}: {
  value: number;
  previous: number;
  max: number;
  color?: string;
}) {
  return (
    <div className="relative h-3" aria-hidden="true">
      <div
        className={cn(
          "h-full rounded-r dark:ring-1 dark:ring-white/40",
          !color && "bg-blue-600 dark:bg-blue-500",
        )}
        style={{ width: `${(value / max) * 100}%`, backgroundColor: color }}
      />
      <div
        className="absolute -inset-y-1 w-0.5 -translate-x-1/2 bg-foreground ring-2 ring-background"
        style={{ left: `${(previous / max) * 100}%` }}
      />
    </div>
  );
}

function PreviousYearLegend({ year }: { year: number }) {
  return (
    <p className="flex items-center gap-2 text-xs text-muted-foreground">
      <span className="h-4 w-0.5 bg-foreground" aria-hidden="true" />
      Der Strich zeigt den Wert von {year}
    </p>
  );
}

function IntroSlide({ review }: SlideProps) {
  const { totals, previousTotals, previousYear } = review;
  const rows = [
    {
      label: "Auftritte",
      value: totals.appearances,
      previous: previousTotals.appearances,
    },
    {
      label: "Sendungen mit Politik-Gästen",
      value: totals.episodes,
      previous: previousTotals.episodes,
    },
    {
      label: "Politiker",
      value: totals.politicians,
      previous: previousTotals.politicians,
    },
  ];
  return (
    <div className="space-y-6">
      <dl className="divide-y">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-end justify-between gap-4 py-4 first:pt-0"
          >
            <div>
              <dt className="text-sm text-muted-foreground">{row.label}</dt>
              <dd>
                <AnimatedCounter
                  end={row.value}
                  duration={900}
                  className="text-5xl font-bold tracking-tight"
                />
              </dd>
            </div>
            <span className="pb-1 text-sm text-muted-foreground">
              {previousYear}: {row.previous}
            </span>
          </div>
        ))}
      </dl>
      <p className="text-sm">
        <strong>{totals.newPoliticians} Politiker</strong> waren zum ersten Mal
        dabei, seit wir {review.firstRecordedYear} mit der Zählung begonnen
        haben.
      </p>
    </div>
  );
}

function TopGuestSlide({ review }: SlideProps) {
  const [guess, setGuess] = useState<string | null>(null);
  const top = review.topPoliticians;
  const max = top[0].appearances;
  const winners = top.filter((p) => p.appearances === max).map((p) => p.name);

  if (!guess) {
    const options = top
      .slice(0, 4)
      .sort((a, b) => a.name.localeCompare(b.name, "de"));
    return (
      <div className="space-y-3">
        <p className="text-sm font-medium">Ihr Tipp?</p>
        {options.map((p) => (
          <button
            key={p.name}
            type="button"
            onClick={() => setGuess(p.name)}
            className="flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 rounded-lg border px-4 text-left font-medium transition-colors outline-none hover:border-blue-600 hover:bg-accent focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            {p.name}
            <PartyBadge party={p.party} />
          </button>
        ))}
      </div>
    );
  }

  const correct = winners.includes(guess);
  const barMax = Math.max(
    ...top.flatMap((p) => [p.appearances, p.previousAppearances]),
  );
  return (
    <div className="space-y-5">
      <p className="flex items-start gap-2 text-sm" role="status">
        {correct ? (
          <Check className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        ) : (
          <X className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        )}
        <span>
          {correct ? "Richtig getippt. " : "Knapp daneben. "}
          <strong>{joinGerman(winners)}</strong>{" "}
          {winners.length > 1 ? "waren je" : "war"} {max}-mal zu Gast.
        </span>
      </p>
      <ol className="space-y-4">
        {top.map((p) => (
          <li key={p.name} className="space-y-1.5">
            <div className="flex items-center justify-between gap-3">
              <span className="flex min-w-0 items-center gap-2">
                <span className="truncate text-sm font-medium">{p.name}</span>
                <PartyBadge party={p.party} />
              </span>
              <span className="text-sm font-semibold tabular-nums">
                {p.appearances}
                <span className="sr-only">
                  {" "}
                  Auftritte, {review.previousYear}: {p.previousAppearances}
                </span>
              </span>
            </div>
            <ComparisonBar
              value={p.appearances}
              previous={p.previousAppearances}
              max={barMax}
            />
          </li>
        ))}
      </ol>
      <PreviousYearLegend year={review.previousYear} />
    </div>
  );
}

function MoverList({
  title,
  politicians,
  max,
  review,
}: SlideProps & {
  title: string;
  politicians: ReviewPolitician[];
  max: number;
}) {
  if (politicians.length === 0) return null;
  const position = (value: number) => `${(value / max) * 100}%`;
  return (
    <section className="space-y-3">
      <h3 className="text-sm font-semibold">{title}</h3>
      <ul className="space-y-4">
        {politicians.map((p) => {
          const { appearances: now, previousAppearances: before } = p;
          return (
            <li key={p.name} className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <span className="flex min-w-0 items-center gap-2">
                  <span className="truncate text-sm font-medium">{p.name}</span>
                  <PartyBadge party={p.party} />
                </span>
                <span className="text-sm whitespace-nowrap tabular-nums">
                  <span className="sr-only">{review.previousYear}: </span>
                  <span className="text-muted-foreground">{before}</span>
                  <span aria-hidden="true"> → </span>
                  <span className="sr-only">, {review.year}: </span>
                  <strong>{now}</strong>
                </span>
              </div>
              <div className="relative mx-1.5 h-3" aria-hidden="true">
                <div className="absolute inset-x-0 top-1/2 h-px bg-border" />
                <div
                  className="absolute top-1/2 h-0.5 -translate-y-1/2 bg-blue-600 dark:bg-blue-500"
                  style={{
                    left: position(Math.min(now, before)),
                    width: position(Math.abs(now - before)),
                  }}
                />
                <div
                  className="absolute top-0 size-3 -translate-x-1/2 rounded-full border-2 border-blue-600 bg-background dark:border-blue-500"
                  style={{ left: position(before) }}
                />
                <div
                  className="absolute top-0 size-3 -translate-x-1/2 rounded-full bg-blue-600 dark:bg-blue-500"
                  style={{ left: position(now) }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function MoversSlide({ review }: SlideProps) {
  const max = Math.max(
    ...[...review.risers, ...review.fallers].flatMap((p) => [
      p.appearances,
      p.previousAppearances,
    ]),
  );
  return (
    <div className="space-y-6">
      <MoverList
        title="Deutlich öfter zu Gast"
        politicians={review.risers}
        max={max}
        review={review}
      />
      <MoverList
        title="Deutlich seltener zu Gast"
        politicians={review.fallers}
        max={max}
        review={review}
      />
      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span
            className="size-2.5 rounded-full border-2 border-blue-600 dark:border-blue-500"
            aria-hidden="true"
          />
          {review.previousYear}
        </span>
        <span className="flex items-center gap-1.5">
          <span
            className="size-2.5 rounded-full bg-blue-600 dark:bg-blue-500"
            aria-hidden="true"
          />
          {review.year}
        </span>
        <span>Anzahl der Auftritte</span>
      </p>
    </div>
  );
}

function PartiesSlide({ review }: SlideProps) {
  const visible = review.parties.slice(0, VISIBLE_PARTIES);
  const rest = review.parties
    .slice(VISIBLE_PARTIES)
    .filter((p) => p.appearances > 0);
  const max = Math.max(...visible.flatMap((p) => [p.share, p.previousShare]));
  return (
    <div className="space-y-4">
      <ul className="space-y-3">
        {visible.map((p) => {
          const delta =
            Math.round(p.share * 100) - Math.round(p.previousShare * 100);
          return (
            <li
              key={p.party}
              className="grid grid-cols-[5.5rem_1fr_5.5rem] items-center gap-3 text-sm"
            >
              <span className="truncate font-medium">
                {shortPartyName(p.party)}
              </span>
              <ComparisonBar
                value={p.share}
                previous={p.previousShare}
                max={max}
                color={PARTY_COLORS[p.party] ?? "#6b7280"}
              />
              <span className="text-right tabular-nums">
                <strong>{formatPercent(p.share)}</strong>{" "}
                <span className="text-xs text-muted-foreground">
                  {signed(delta)}
                  <span className="sr-only">
                    {" "}
                    Prozentpunkte gegenüber {review.previousYear}
                  </span>
                </span>
              </span>
            </li>
          );
        })}
      </ul>
      <PreviousYearLegend year={review.previousYear} />
      <p className="text-xs text-muted-foreground">
        Anteil an allen Auftritten, Veränderung in Prozentpunkten.
        {rest.length > 0 &&
          ` Außerdem dabei: ${joinGerman(
            rest.map((p) => `${shortPartyName(p.party)} (${p.appearances})`),
          )}.`}
      </p>
    </div>
  );
}

function TopicsSlide({ review }: SlideProps) {
  const max = Math.max(
    ...review.topics.flatMap((t) => [t.share, t.previousShare]),
  );
  return (
    <div className="space-y-4">
      <ul className="space-y-3.5">
        {review.topics.map((t) => (
          <li key={t.id} className="space-y-1.5">
            <div className="flex items-start justify-between gap-3 text-sm">
              <span>{t.label}</span>
              <span className="font-semibold whitespace-nowrap tabular-nums">
                {formatPercent(t.share)}
                <span className="sr-only">
                  , {review.previousYear}: {formatPercent(t.previousShare)}
                </span>
              </span>
            </div>
            <ComparisonBar
              value={t.share}
              previous={t.previousShare}
              max={max}
            />
          </li>
        ))}
      </ul>
      <PreviousYearLegend year={review.previousYear} />
      <p className="text-xs text-muted-foreground">
        Anteil an den {review.topicEpisodes} Sendungen mit erfasstem Thema. Eine
        Sendung kann mehrere Themen haben.
      </p>
    </div>
  );
}

function getBusiestMonth(review: YearReview) {
  return review.months.reduce((best, m) =>
    m.appearances > best.appearances ? m : best,
  );
}

function MonthsSlide({ review }: SlideProps) {
  const [selected, setSelected] = useState(getBusiestMonth(review).month);
  const max = Math.max(...review.months.map((m) => m.appearances));
  const active = review.months[selected - 1];
  return (
    <div className="space-y-5">
      <div className="flex gap-0.5">
        {review.months.map((m) => {
          const isActive = m.month === selected;
          const name = MONTH_NAMES[m.month - 1];
          return (
            <button
              key={m.month}
              type="button"
              aria-pressed={isActive}
              aria-label={`${name}: ${m.appearances} Auftritte`}
              onClick={() => setSelected(m.month)}
              onMouseEnter={() => setSelected(m.month)}
              className="flex flex-1 cursor-pointer flex-col items-center rounded outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <span className="flex h-48 w-full flex-col items-center justify-end">
                <span
                  className={cn(
                    "mb-1 text-xs font-semibold tabular-nums",
                    !isActive && "invisible",
                  )}
                >
                  {m.appearances}
                </span>
                <span
                  className={cn(
                    "w-full max-w-6 rounded-t transition-colors",
                    isActive
                      ? "bg-blue-600 dark:bg-blue-500"
                      : "bg-blue-300 dark:bg-blue-800",
                  )}
                  style={{ height: `${(m.appearances / max) * 85}%` }}
                />
              </span>
              <span
                className={cn(
                  "w-full border-t pt-1.5 text-xs",
                  isActive ? "font-semibold" : "text-muted-foreground",
                )}
              >
                {name.slice(0, 1)}
              </span>
              <span
                className={cn(
                  "mt-1 size-1.5 rounded-full",
                  m.elections.length > 0 && "bg-foreground",
                )}
              />
            </button>
          );
        })}
      </div>
      <div className="min-h-20 rounded-lg bg-muted p-4 text-sm">
        <p>
          <strong>{MONTH_NAMES[active.month - 1]}</strong>: {active.appearances}{" "}
          Auftritte ({review.previousYear}: {active.previousAppearances})
        </p>
        {active.elections.length > 0 && (
          <p className="mt-1 text-muted-foreground">
            Gewählt wurde: {joinGerman(active.elections)}
          </p>
        )}
      </div>
      {review.months.some((m) => m.elections.length > 0) && (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <span
            className="size-1.5 rounded-full bg-foreground"
            aria-hidden="true"
          />
          Monat mit Landtags- oder Bundestagswahl
        </p>
      )}
    </div>
  );
}

function ShowsSlide({ review }: SlideProps) {
  return (
    <ul className="divide-y">
      {review.shows.map((s) => (
        <li key={s.show} className="space-y-0.5 py-3 text-sm first:pt-0">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-base font-semibold">{s.show}</span>
            <span className="whitespace-nowrap text-muted-foreground tabular-nums">
              {s.appearances} Auftritte
            </span>
          </div>
          <p>
            {s.topGuestAppearances === 1
              ? "Kein Politiker war mehrfach da"
              : s.topGuests.length > 2
                ? `${s.topGuests.length} Politiker waren je ${s.topGuestAppearances}-mal da`
                : `Stammgast: ${joinGerman(s.topGuests)} (${
                    s.topGuests.length > 1 ? "je " : ""
                  }${s.topGuestAppearances}-mal)`}
          </p>
        </li>
      ))}
    </ul>
  );
}

function RatingsSlide({ review }: SlideProps) {
  const top = review.topEpisode;
  const shows = review.shows
    .filter((s) => s.averageViewers !== null)
    .sort((a, b) => b.averageViewers! - a.averageViewers!);
  if (!top || shows.length === 0) return null;
  const max = shows[0].averageViewers!;
  return (
    <div className="space-y-6">
      <div>
        <p className="text-5xl font-bold tracking-tight">
          {formatViewers(top.viewers)}
        </p>
        <p className="mt-2 text-sm">
          sahen <strong>{top.show}</strong> am {formatReviewDate(top.date)} mit{" "}
          {joinGerman(top.guests)}. Marktanteil:{" "}
          {top.marketShare.toLocaleString("de-DE")} %.
        </p>
      </div>
      <section className="space-y-3">
        <h3 className="text-sm font-semibold">Zuschauer im Schnitt</h3>
        <ul className="space-y-3">
          {shows.map((s) => (
            <li
              key={s.show}
              className="grid grid-cols-[7rem_1fr_5rem] items-center gap-3 text-sm"
            >
              <span className="truncate">{s.show}</span>
              <div className="h-3" aria-hidden="true">
                <div
                  className="h-full rounded-r bg-blue-600 dark:bg-blue-500"
                  style={{ width: `${(s.averageViewers! / max) * 100}%` }}
                />
              </div>
              <span className="text-right font-semibold tabular-nums">
                {formatViewers(s.averageViewers!)}
              </span>
            </li>
          ))}
        </ul>
      </section>
      {review.ratingsSince && (
        <p className="text-xs text-muted-foreground">
          Quoten liegen uns ab dem {formatReviewDate(review.ratingsSince)} und
          nicht für jede Sendung vor.
        </p>
      )}
    </div>
  );
}

function ShareSlide({ review }: SlideProps) {
  const [image, setImage] = useState<{ blob: Blob; url: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const fileName = `polittalk-jahresrueckblick-${review.year}.png`;

  // Bild vorab laden: navigator.share muss direkt auf den Klick folgen
  useEffect(() => {
    const controller = new AbortController();
    let url: string | null = null;
    fetch(`/api/year-review/image?year=${review.year}`, {
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) throw new Error(`Status ${res.status}`);
        return res.blob();
      })
      .then((blob) => {
        if (controller.signal.aborted) return;
        url = URL.createObjectURL(blob);
        setImage({ blob, url });
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [review.year]);

  const share = async () => {
    const url = `${window.location.origin}/?rueckblick=${review.year}`;
    const text = `Das Talkshow-Jahr ${review.year}`;
    try {
      if (navigator.share) {
        const files = image
          ? [new File([image.blob], fileName, { type: "image/png" })]
          : [];
        const withFiles =
          files.length > 0 && navigator.canShare?.({ files, text, url });
        await navigator.share(withFiles ? { files, text, url } : { text, url });
      } else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
      }
    } catch (error) {
      // Abbruch im Teilen-Menü ist kein Fehler
      if ((error as Error).name !== "AbortError") console.error(error);
    }
  };

  return (
    <div className="space-y-4">
      <div className="mx-auto aspect-4/5 w-full max-w-64 overflow-hidden rounded-lg bg-muted">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image.url}
            alt={`Jahresrückblick ${review.year}: häufigster Gast ${review.topPoliticians[0].name}, häufigste Partei ${shortPartyName(review.parties[0].party)}`}
            className="size-full"
          />
        ) : (
          <p className="flex size-full items-center justify-center p-6 text-center text-sm text-muted-foreground">
            {failed
              ? "Das Bild konnte nicht erstellt werden. Den Link können Sie trotzdem teilen."
              : "Bild wird erstellt …"}
          </p>
        )}
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <Button onClick={share}>
          <Share2 aria-hidden="true" />
          {copied ? "Link kopiert" : "Teilen"}
        </Button>
        {image && (
          <Button variant="outline" asChild>
            <a href={image.url} download={fileName}>
              <Download aria-hidden="true" />
              Bild speichern
            </a>
          </Button>
        )}
      </div>
      <p className="text-center text-sm text-muted-foreground">
        Mehr Details gibt es in den{" "}
        <Link
          href={`/politiker-rankings?year=${review.year}`}
          className="text-foreground underline underline-offset-4"
        >
          Rankings {review.year}
        </Link>
        .
      </p>
    </div>
  );
}

export const SLIDES: Slide[] = [
  {
    key: "intro",
    title: (r) => `Das Talkshow-Jahr ${r.year}`,
    description: (r) =>
      `Wer saß in den Studios, worüber wurde gesprochen, und was hat sich gegenüber ${r.previousYear} verändert?`,
    Content: IntroSlide,
  },
  {
    key: "top-guest",
    title: () => "Wer war am häufigsten zu Gast?",
    description: (r) => `Auftritte im Jahr ${r.year}`,
    Content: TopGuestSlide,
  },
  {
    key: "movers",
    title: (r) => {
      const [riser] = r.risers;
      const [faller] = r.fallers;
      if (riser && faller) return `Mehr ${riser.name}, weniger ${faller.name}`;
      return "Wer kam öfter, wer seltener?";
    },
    description: (r) => `Die größten Veränderungen gegenüber ${r.previousYear}`,
    Content: MoversSlide,
    isAvailable: (r) =>
      r.previousTotals.appearances > 0 &&
      r.risers.length + r.fallers.length > 0,
  },
  {
    key: "parties",
    title: (r) => {
      const [first] = r.parties;
      const previousFirst = r.parties.reduce((best, p) =>
        p.previousAppearances > best.previousAppearances ? p : best,
      );
      return previousFirst.party === first.party
        ? `${shortPartyName(first.party)} bleibt vorn`
        : `${shortPartyName(first.party)} löst ${shortPartyName(previousFirst.party)} ab`;
    },
    description: (r) => {
      const jump = getBiggestPartyJump(r.parties);
      return jump
        ? `Am stärksten zugelegt hat: ${shortPartyName(jump.party)}, von ${jump.previousAppearances} auf ${jump.appearances} Auftritte`
        : "So verteilen sich die Auftritte auf die Parteien";
    },
    Content: PartiesSlide,
  },
  {
    key: "topics",
    title: () => "Darüber wurde gesprochen",
    description: (r) =>
      `Thema Nummer eins: ${r.topics[0].label}, in ${formatPercent(r.topics[0].share)} der Sendungen`,
    Content: TopicsSlide,
    isAvailable: (r) => r.topics.length > 0,
  },
  {
    key: "months",
    title: (r) =>
      `Im ${MONTH_NAMES[getBusiestMonth(r).month - 1]} war am meisten los`,
    description: () => "Auftritte pro Monat. Tippen Sie auf einen Monat.",
    Content: MonthsSlide,
  },
  {
    key: "shows",
    title: () => "Die Sendungen und ihre Stammgäste",
    description: (r) =>
      `${r.shows[0].show} hatte die meisten Politik-Auftritte`,
    Content: ShowsSlide,
  },
  {
    key: "ratings",
    title: () => "Die meistgesehene Sendung",
    description: () => "Unter allen Sendungen mit Politik-Gästen",
    Content: RatingsSlide,
    isAvailable: (r) => r.topEpisode !== null,
  },
  {
    key: "share",
    title: (r) => `Das war ${r.year}`,
    description: () => "Ihr Jahresrückblick zum Teilen",
    Content: ShareSlide,
  },
];
