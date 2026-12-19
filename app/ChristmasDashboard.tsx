"use client";

import {
  Anchor,
  ArrowUpDown,
  Bell,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Clock,
  CloudSun,
  Copy,
  ExternalLink,
  Home,
  Lock,
  Mail,
  MapPin,
  Music,
  Navigation,
  Phone,
  Search,
  Shirt,
  Snowflake,
  Sparkles,
  Utensils,
  Volume2,
  VolumeX,
  Wind,
  X,
} from "lucide-react";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import type {
  CalendarDay,
  CalendarEvent,
  EventQuickLink,
  FoodArea,
  FoodGenre,
  MapArea,
  MapKind,
  PhotoAsset,
  TripGuideData,
} from "./christmas-types";
import { playChime, playJingleMelody } from "./holiday-audio";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const ACCESS_KEY = "trip-roadbook-unlocked";
const ROUTE_KEY = "trip-xmas26-route";
const SNOW_KEY = "trip-xmas26-snow";
const SOUND_KEY = "trip-xmas26-sound";

type TabId = "home" | "calendar" | "food" | "map" | "reminders";

const TABS: { id: TabId; label: string; icon: typeof Home }[] = [
  { id: "home", label: "Home", icon: Home },
  { id: "calendar", label: "Calendar", icon: CalendarDays },
  { id: "food", label: "Food", icon: Utensils },
  { id: "map", label: "Map", icon: MapPin },
  { id: "reminders", label: "Reminders", icon: Bell },
];

const FOOD_AREAS: { id: "all" | FoodArea; label: string }[] = [
  { id: "all", label: "All areas" },
  { id: "nola", label: "New Orleans" },
  { id: "en-route", label: "En route" },
  { id: "pensacola", label: "Pensacola" },
  { id: "groceries", label: "Groceries" },
];

const FOOD_GENRES: { id: "all" | FoodGenre; label: string }[] = [
  { id: "all", label: "All food" },
  { id: "Indian", label: "Indian" },
  { id: "Mexican", label: "Mexican" },
  { id: "Italian", label: "Italian" },
  { id: "Vegan", label: "Vegan" },
  { id: "Mediterranean", label: "Mediterranean" },
  { id: "Ethiopian", label: "Ethiopian" },
  { id: "Asian", label: "Thai & Asian" },
  { id: "Pizza", label: "Pizza" },
  { id: "Cafe", label: "Cafe" },
  { id: "Grocery", label: "Grocery" },
  { id: "Road Stop", label: "Road stop" },
];

const MAP_AREAS: { id: "all" | MapArea; label: string }[] = [
  { id: "all", label: "All areas" },
  { id: "nola", label: "New Orleans" },
  { id: "river", label: "River & Boat" },
  { id: "pensacola", label: "Pensacola" },
  { id: "drive", label: "I-10 Drive" },
];

const MAP_KINDS: { id: "all" | MapKind; label: string }[] = [
  { id: "all", label: "All types" },
  { id: "Attraction", label: "Attraction" },
  { id: "Hotel", label: "Hotel" },
  { id: "Parking", label: "Parking" },
  { id: "Beach & Park", label: "Beach & Park" },
  { id: "Museum", label: "Museum" },
  { id: "River", label: "River" },
];

const LIGHT_BULBS = [
  "gold",
  "red",
  "green",
  "ice",
  "gold",
  "red",
  "green",
  "ice",
  "gold",
  "red",
  "green",
  "ice",
  "gold",
  "red",
];

const SNOW_GLYPHS = ["❄", "❅", "❆", "✦", "•"];
const BURST_GLYPHS = ["❄", "❅", "✦", "❆", "★", "❄", "✧"];

type ProximityInfo = {
  tier: "walk" | "near" | "far" | "route";
  badge: string;
  hotelTag: string;
  sortMins: number;
};

function parseProximity(fromHotel: string): ProximityInfo {
  const s = fromHotel.toLowerCase();
  const hotelTag = s.includes("homewood")
    ? "from Homewood"
    : s.includes("hampton")
      ? "from Hampton"
      : s.includes("base")
        ? "Your hotel"
        : "I-10 route";

  if (s.includes("stop 1 base") || s.includes("stop 2 base")) {
    return { tier: "walk", badge: "Your hotel base", hotelTag, sortMins: 0 };
  }
  if (s.includes("east of homewood") || s.includes("south of mobile")) {
    const hm = s.match(/(\d+)\s*h\s*(\d+)\s*m/);
    const mins = hm ? Number(hm[1]) * 60 + Number(hm[2]) : 180;
    return { tier: "route", badge: "I-10 stop", hotelTag, sortMins: mins + 100 };
  }
  const walkMatch = s.match(/(\d+)\s*min\s*walk/);
  const driveMatch = s.match(/(\d+)\s*min\s*drive/);
  if (walkMatch && !driveMatch) {
    const m = Number(walkMatch[1]);
    return { tier: "walk", badge: `Walkable · ${m} min`, hotelTag, sortMins: m };
  }
  if (walkMatch && driveMatch) {
    const dm = Number(driveMatch[1]);
    const wm = Number(walkMatch[1]);
    return { tier: "walk", badge: `Walk ${wm}m / Drive ${dm}m`, hotelTag, sortMins: dm };
  }
  if (driveMatch) {
    const m = Number(driveMatch[1]);
    if (m <= 15) return { tier: "near", badge: `Short drive · ${m} min`, hotelTag, sortMins: m };
    return { tier: "far", badge: `Drive · ${m} min`, hotelTag, sortMins: m };
  }
  return { tier: "near", badge: "Nearby", hotelTag, sortMins: 999 };
}

const YMD_TO_DAY: Record<string, CalendarDay["id"]> = {
  "2026-12-25": "fri",
  "2026-12-26": "sat",
  "2026-12-27": "sun",
  "2026-12-28": "mon",
  "2026-12-29": "tue",
};

function chicagoYmd(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Chicago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function dayDiff(a: string, b: string): number {
  const [ay, am, ad] = a.split("-").map(Number);
  const [by, bm, bd] = b.split("-").map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86400000);
}

function countdownLabel(start: string, end: string, today: string): string {
  const left = dayDiff(today, start);
  if (left > 1) return `${left} days till Xmas`;
  if (left === 1) return "Tomorrow!";
  if (dayDiff(today, end) >= 0) return `Day ${dayDiff(start, today) + 1} of 5`;
  return "Trip complete";
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, val: T) {
  try {
    window.localStorage.setItem(key, JSON.stringify(val));
  } catch {
    /* ignore */
  }
}

function mapsUrl(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

function dirUrl(from: string, to: string): string {
  return `https://www.google.com/maps/dir/${encodeURIComponent(from)}/${encodeURIComponent(to)}`;
}

function telHref(phone: string): string {
  const d = phone.replace(/[^\d+]/g, "");
  return d.startsWith("+") ? `tel:${d}` : `tel:+1${d.replace(/^1/, "")}`;
}

function CopyBtn({ text, label = "Copy address" }: { text: string; label?: string }) {
  const [ok, setOk] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setOk(true);
      window.setTimeout(() => setOk(false), 1600);
    } catch {
      setOk(false);
    }
  };
  return (
    <button type="button" className="btn btn-soft" onClick={copy}>
      {ok ? <ClipboardCheck aria-hidden="true" /> : <Copy aria-hidden="true" />}
      <span>{ok ? "Copied" : label}</span>
    </button>
  );
}

function Photo({
  asset,
  className = "",
  sizes = "(max-width: 720px) 100vw, 480px",
  priority = false,
}: {
  asset?: PhotoAsset;
  className?: string;
  sizes?: string;
  priority?: boolean;
}) {
  if (!asset) return null;
  return (
    <div className={`photo-wrap ${className}`}>
      <Image
        src={`${BASE_PATH}${asset.src}`}
        alt={asset.alt}
        fill
        sizes={sizes}
        priority={priority}
        unoptimized
      />
    </div>
  );
}

function QuickLinkChip({
  link,
  onJump,
  stopProp = false,
}: {
  link: EventQuickLink;
  onJump: (tab: "map" | "food" | "reminders", id?: string) => void;
  stopProp?: boolean;
}) {
  if (link.href) {
    return (
      <a
        className={`qlink ${link.kind === "maps" ? "is-maps" : "is-site"}`}
        href={link.href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => {
          if (stopProp) e.stopPropagation();
        }}
      >
        {link.kind === "maps" ? <Navigation aria-hidden="true" /> : <ExternalLink aria-hidden="true" />}
        <span>{link.label}</span>
      </a>
    );
  }
  return (
    <button
      type="button"
      className={`qlink ${link.kind === "food" ? "is-food" : "is-place"}`}
      onClick={(e) => {
        if (stopProp) e.stopPropagation();
        if (link.targetTab) onJump(link.targetTab, link.targetId);
      }}
    >
      {link.kind === "food" ? (
        <Utensils aria-hidden="true" />
      ) : link.targetTab === "reminders" ? (
        <Bell aria-hidden="true" />
      ) : (
        <MapPin aria-hidden="true" />
      )}
      <span>{link.label}</span>
    </button>
  );
}

function EventSheet({
  event,
  dayLabel,
  photo,
  onClose,
  onJump,
}: {
  event: CalendarEvent;
  dayLabel: string;
  photo?: PhotoAsset;
  onClose: () => void;
  onJump: (tab: "map" | "food" | "reminders", id?: string) => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const jumpLabel =
    event.targetTab === "food"
      ? "View in Food"
      : event.targetTab === "reminders"
        ? "View in Reminders"
        : "View location in Map";

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div
        className={`sheet-panel kind-${event.kind} ${event.locked ? "is-locked" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-sheet-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sheet-handle" aria-hidden="true" />
        <button type="button" className="sheet-close" onClick={onClose} aria-label="Close event">
          <X aria-hidden="true" />
        </button>

        {photo ? <Photo asset={photo} className="sheet-photo" /> : null}

        <div className="sheet-body">
          <div className="pill-row">
            <span className={`pill ${event.locked ? "pill-gold" : "pill-soft"}`}>
              {dayLabel} · {event.time}
            </span>
            {event.statusBadge ? (
              <span className={`pill ${event.locked ? "pill-gold" : event.kind === "exit" ? "pill-navy" : "pill-cranberry"}`}>
                {event.statusBadge}
              </span>
            ) : null}
          </div>

          <h2 id="event-sheet-title">{event.title}</h2>
          <p className="sheet-loc">
            <MapPin aria-hidden="true" />
            <span>{event.address ?? event.locationLabel}</span>
          </p>
          <p className="sheet-desc">{event.summary}</p>

          {event.tips?.length ? (
            <ul className="sheet-tips">
              {event.tips.map((t) => <li key={t}>{t}</li>)}
            </ul>
          ) : null}

          {event.relatedLinks.length ? (
            <div className="sheet-links-box">
              <span className="eyebrow">Mentioned stops &amp; links</span>
              <div className="qlink-row">
                {event.relatedLinks.map((lk) => (
                  <QuickLinkChip
                    key={`${lk.label}:${lk.targetId ?? lk.href}`}
                    link={lk}
                    onJump={(tab, id) => {
                      onClose();
                      onJump(tab, id);
                    }}
                  />
                ))}
              </div>
            </div>
          ) : null}

          <div className="sheet-actions">
            {event.targetTab ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  const tab = event.targetTab!;
                  const id = event.targetId;
                  onClose();
                  onJump(tab, id);
                }}
              >
                {event.targetTab === "food" ? (
                  <Utensils aria-hidden="true" />
                ) : event.targetTab === "reminders" ? (
                  <Bell aria-hidden="true" />
                ) : (
                  <MapPin aria-hidden="true" />
                )}
                <span>{jumpLabel}</span>
              </button>
            ) : null}

            {event.mapQuery ? (
              <a className="btn btn-soft" href={mapsUrl(event.mapQuery)} target="_blank" rel="noopener noreferrer">
                <Navigation aria-hidden="true" />
                <span>Google Maps</span>
              </a>
            ) : null}

            {event.phone ? (
              <a className="btn btn-soft" href={telHref(event.phone)}>
                <Phone aria-hidden="true" />
                <span>Call</span>
              </a>
            ) : null}

            {event.link ? (
              <a className="btn btn-soft" href={event.link.href} target="_blank" rel="noopener noreferrer">
                <span>Website</span>
                <ExternalLink aria-hidden="true" />
              </a>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

function GlobalSearchModal({
  data,
  onClose,
  onJumpPlace,
  onJumpEvent,
}: {
  data: TripGuideData;
  onClose: () => void;
  onJumpPlace: (tab: "map" | "food" | "reminders", id: string) => void;
  onJumpEvent: (dayId: CalendarDay["id"], ev: CalendarEvent) => void;
}) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const q = query.trim().toLowerCase();

  const foodHits = useMemo(() => {
    if (!q) return data.foodSpots.slice(0, 4);
    return data.foodSpots
      .filter((f) => `${f.name} ${f.genre} ${f.area} ${f.kind} ${f.picks} ${f.blurb}`.toLowerCase().includes(q))
      .slice(0, 12);
  }, [data.foodSpots, q]);

  const mapHits = useMemo(() => {
    if (!q) return data.mapPlaces.slice(0, 4);
    return data.mapPlaces
      .filter((p) => `${p.name} ${p.kind} ${p.area} ${p.location} ${p.blurb}`.toLowerCase().includes(q))
      .slice(0, 12);
  }, [data.mapPlaces, q]);

  const calHits = useMemo(() => {
    if (!q) return [];
    const list: { day: CalendarDay; ev: CalendarEvent }[] = [];
    for (const day of data.days) {
      for (const ev of day.items) {
        if (`${ev.title} ${ev.locationLabel} ${ev.summary}`.toLowerCase().includes(q)) {
          list.push({ day, ev });
        }
      }
    }
    return list.slice(0, 8);
  }, [data.days, q]);

  const remHits = useMemo(() => {
    if (!q) return [];
    return data.reminders
      .map((sec) => {
        const hitItems = sec.items.filter((it) => `${it.title} ${it.detail}`.toLowerCase().includes(q));
        const secMatch = `${sec.title} ${sec.subtitle} ${sec.badge}`.toLowerCase().includes(q);
        if (!secMatch && !hitItems.length) return null;
        return {
          id: sec.id,
          title: sec.title,
          snippet: hitItems[0]?.title ?? sec.subtitle,
        };
      })
      .filter((x): x is { id: string; title: string; snippet: string } => x !== null);
  }, [data.reminders, q]);

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div
        className="sheet-panel search-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Global trip search"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="search-modal-head">
          <div className="search-wrap is-prominent">
            <Search aria-hidden="true" />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search dosa, tacos, Steamboat, parking, jacket…"
              aria-label="Search entire trip"
            />
            {query ? (
              <button type="button" className="search-clear" onClick={() => setQuery("")} aria-label="Clear search">
                <X aria-hidden="true" />
              </button>
            ) : null}
          </div>
          <button type="button" className="btn btn-soft" onClick={onClose}>Done</button>
        </div>

        <div className="search-results">
          {!q ? <p className="muted">Try typing <strong>Indian</strong>, <strong>tacos</strong>, <strong>Italian</strong>, <strong>Steamboat</strong>, <strong>parking</strong>, or <strong>Fort Pickens</strong>.</p> : null}

          {foodHits.length ? (
            <div className="sr-group">
              <h3><Utensils aria-hidden="true" /> Food ({foodHits.length})</h3>
              {foodHits.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className="sr-item"
                  onClick={() => {
                    onClose();
                    onJumpPlace("food", f.id);
                  }}
                >
                  <div>
                    <strong>{f.name}</strong>
                    <span>{f.genre} · {parseProximity(f.fromHotel).badge} · {f.fromHotel}</span>
                  </div>
                  <ChevronRight aria-hidden="true" />
                </button>
              ))}
            </div>
          ) : null}

          {mapHits.length ? (
            <div className="sr-group">
              <h3><MapPin aria-hidden="true" /> Map Places ({mapHits.length})</h3>
              {mapHits.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="sr-item"
                  onClick={() => {
                    onClose();
                    onJumpPlace("map", p.id);
                  }}
                >
                  <div>
                    <strong>{p.name}</strong>
                    <span>{p.kind} · {parseProximity(p.fromHotel).badge} · {p.fromHotel}</span>
                  </div>
                  <ChevronRight aria-hidden="true" />
                </button>
              ))}
            </div>
          ) : null}

          {calHits.length ? (
            <div className="sr-group">
              <h3><CalendarDays aria-hidden="true" /> Calendar Events ({calHits.length})</h3>
              {calHits.map(({ day, ev }) => (
                <button
                  key={ev.id}
                  type="button"
                  className="sr-item"
                  onClick={() => {
                    onClose();
                    onJumpEvent(day.id, ev);
                  }}
                >
                  <div>
                    <strong>{ev.title}</strong>
                    <span>{day.weekday} {day.shortDate} · {ev.time}</span>
                  </div>
                  <ChevronRight aria-hidden="true" />
                </button>
              ))}
            </div>
          ) : null}

          {remHits.length ? (
            <div className="sr-group">
              <h3><Bell aria-hidden="true" /> Reminders ({remHits.length})</h3>
              {remHits.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  className="sr-item"
                  onClick={() => {
                    onClose();
                    onJumpPlace("reminders", r.id);
                  }}
                >
                  <div>
                    <strong>{r.title}</strong>
                    <span>{r.snippet}</span>
                  </div>
                  <ChevronRight aria-hidden="true" />
                </button>
              ))}
            </div>
          ) : null}

          {q && !foodHits.length && !mapHits.length && !calHits.length && !remHits.length ? (
            <p className="muted">No matches for “{query}”.</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default function ChristmasDashboard({ data }: { data: TripGuideData }) {
  const photoMap = useMemo(
    () => Object.fromEntries(data.photos.map((p) => [p.id, p])),
    [data.photos],
  );

  const [tab, setTab] = useState<TabId>("home");
  const [dayId, setDayId] = useState<CalendarDay["id"]>("fri");
  const [activeEvent, setActiveEvent] = useState<CalendarEvent | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [today, setToday] = useState("");
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [snowOn, setSnowOn] = useState(true);
  const [soundOn, setSoundOn] = useState(true);
  const [burstKey, setBurstKey] = useState(0);
  const burstTimerRef = useRef<number | null>(null);

  // Food search, filters & sort
  const [foodQuery, setFoodQuery] = useState("");
  const [foodArea, setFoodArea] = useState<"all" | FoodArea>("all");
  const [foodGenre, setFoodGenre] = useState<"all" | FoodGenre>("all");
  const [foodSortClosest, setFoodSortClosest] = useState(false);

  // Map search, filters & sort
  const [mapQuery, setMapQuery] = useState("");
  const [mapArea, setMapArea] = useState<"all" | MapArea>("all");
  const [mapKind, setMapKind] = useState<"all" | MapKind>("all");
  const [mapSortClosest, setMapSortClosest] = useState(false);

  // Custom start/return cities (localStorage only)
  const [route, setRoute] = useState({ origin: "", returnDest: "" });

  useEffect(() => {
    const now = chicagoYmd();
    queueMicrotask(() => {
      setToday(now);
      if (YMD_TO_DAY[now]) setDayId(YMD_TO_DAY[now]);
      setRoute(readJson(ROUTE_KEY, { origin: "", returnDest: "" }));
      setSnowOn(readJson<boolean>(SNOW_KEY, true));
      setSoundOn(readJson<boolean>(SOUND_KEY, true));
    });
    return () => {
      if (burstTimerRef.current) window.clearTimeout(burstTimerRef.current);
    };
  }, []);

  const triggerSnowBurst = (withBlizzardChime = false) => {
    if (withBlizzardChime) {
      playChime("blizzard", soundOn);
    }
    setBurstKey((k) => k + 1);
    if (burstTimerRef.current) window.clearTimeout(burstTimerRef.current);
    burstTimerRef.current = window.setTimeout(() => setBurstKey(0), 1500);
  };

  const goTab = (next: TabId) => {
    playChime("tab", soundOn);
    triggerSnowBurst(false);
    setTab(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openDay = (id: CalendarDay["id"]) => {
    playChime("tab", soundOn);
    triggerSnowBurst(false);
    setDayId(id);
    setTab("calendar");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openEventSheet = (ev: CalendarEvent) => {
    playChime(ev.locked ? "boat" : "open", soundOn);
    setActiveEvent(ev);
  };

  const jumpToTarget = (targetTab: "map" | "food" | "reminders", targetId?: string) => {
    playChime("tab", soundOn);
    triggerSnowBurst(false);
    if (targetTab === "map") {
      setMapQuery("");
      setMapArea("all");
      setMapKind("all");
    } else if (targetTab === "food") {
      setFoodQuery("");
      setFoodArea("all");
      setFoodGenre("all");
    }
    setTab(targetTab);
    if (targetId) {
      setHighlightId(targetId);
      window.setTimeout(() => {
        document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 110);
      window.setTimeout(() => setHighlightId((cur) => (cur === targetId ? null : cur)), 2800);
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const toggleSnow = () => {
    const next = !snowOn;
    setSnowOn(next);
    writeJson(SNOW_KEY, next);
    playChime("snow", soundOn);
  };

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    writeJson(SOUND_KEY, next);
    if (next) playChime("open", true);
  };

  const lockApp = () => {
    try {
      window.localStorage.removeItem(ACCESS_KEY);
    } catch {
      /* ignore */
    }
    window.location.reload();
  };

  const updateRoute = (patch: Partial<typeof route>) => {
    const next = { ...route, ...patch };
    setRoute(next);
    writeJson(ROUTE_KEY, next);
  };

  const activeDay = data.days.find((d) => d.id === dayId) ?? data.days[0];

  const filteredFood = useMemo(() => {
    const q = foodQuery.trim().toLowerCase();
    const list = data.foodSpots.filter((f) => {
      if (foodArea !== "all" && f.area !== foodArea) return false;
      if (foodGenre !== "all" && f.genre !== foodGenre) return false;
      if (!q) return true;
      const hay = `${f.name} ${f.genre} ${f.kind} ${f.address} ${f.fromHotel} ${f.blurb} ${f.picks}`.toLowerCase();
      return hay.includes(q);
    });
    if (!foodSortClosest) return list;
    return [...list].sort((a, b) => parseProximity(a.fromHotel).sortMins - parseProximity(b.fromHotel).sortMins);
  }, [data.foodSpots, foodArea, foodGenre, foodQuery, foodSortClosest]);

  const filteredPlaces = useMemo(() => {
    const q = mapQuery.trim().toLowerCase();
    const list = data.mapPlaces.filter((p) => {
      if (mapArea !== "all" && p.area !== mapArea) return false;
      if (mapKind !== "all" && p.kind !== mapKind) return false;
      if (!q) return true;
      const hay = `${p.name} ${p.kind} ${p.location} ${p.address} ${p.fromHotel} ${p.blurb}`.toLowerCase();
      return hay.includes(q);
    });
    if (!mapSortClosest) return list;
    return [...list].sort((a, b) => parseProximity(a.fromHotel).sortMins - parseProximity(b.fromHotel).sortMins);
  }, [data.mapPlaces, mapArea, mapKind, mapQuery, mapSortClosest]);

  const hasFoodFilter = foodArea !== "all" || foodGenre !== "all" || foodQuery.trim().length > 0;
  const hasMapFilter = mapArea !== "all" || mapKind !== "all" || mapQuery.trim().length > 0;

  return (
    <div className="app">
      <a className="skip-link" href="#main-content">Skip to content</a>

      {snowOn ? (
        <div className="snow-layer" aria-hidden="true">
          {Array.from({ length: 28 }).map((_, i) => (
            <i key={i} className="snowflake" style={{ ["--i" as string]: i }}>
              {SNOW_GLYPHS[i % SNOW_GLYPHS.length]}
            </i>
          ))}
        </div>
      ) : null}

      {burstKey > 0 ? (
        <div key={burstKey} className="snow-burst" aria-hidden="true">
          {Array.from({ length: 34 }).map((_, i) => (
            <i
              key={i}
              className={`burst-flake ${i % 5 === 2 ? "is-star" : i % 7 === 4 ? "is-holly" : ""}`}
              style={{ ["--i" as string]: i }}
            >
              {BURST_GLYPHS[i % BURST_GLYPHS.length]}
            </i>
          ))}
        </div>
      ) : null}

      <header className="topbar">
        <div className="topbar-in">
          <button type="button" className="brand" onClick={() => goTab("home")}>
            <span className="brand-dot" aria-hidden="true"><Sparkles /></span>
            <span>
              <strong>NOLA + Pensacola</strong>
              <small>Christmas 2026</small>
            </span>
          </button>

          <nav className="desktop-nav" aria-label="Trip navigation">
            {TABS.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-current={tab === t.id ? "page" : undefined}
                  className={tab === t.id ? "is-active" : ""}
                  onClick={() => goTab(t.id)}
                >
                  <Icon aria-hidden="true" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="topbar-right">
            {today ? (
              <span className="countdown-chip">
                {countdownLabel(data.startDate, data.endDate, today)}
              </span>
            ) : null}
            <button type="button" className="ico-btn" onClick={() => { playChime("open", soundOn); setSearchOpen(true); }} aria-label="Search entire trip" title="Search">
              <Search aria-hidden="true" />
            </button>
            <button type="button" className={`ico-btn ${snowOn ? "is-on" : ""}`} onClick={toggleSnow} aria-label={snowOn ? "Turn off snow" : "Turn on snow"} title="Toggle snow">
              <Snowflake aria-hidden="true" />
            </button>
            <button type="button" className="ico-btn" onClick={() => playJingleMelody(true)} aria-label="Play holiday jingle" title="Play jingle">
              <Music aria-hidden="true" />
            </button>
            <button type="button" className={`ico-btn ${soundOn ? "is-on" : ""}`} onClick={toggleSound} aria-label={soundOn ? "Mute sounds" : "Unmute sounds"} title="Toggle sound">
              {soundOn ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
            </button>
            <button type="button" className="ico-btn" onClick={lockApp} aria-label="Lock roadbook" title="Lock">
              <Lock aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Twinkling Christmas string lights along topbar edge */}
        <div className="fairy-strand" aria-hidden="true">
          {LIGHT_BULBS.map((color, i) => (
            <span key={i} className={`bulb is-${color}`} style={{ ["--d" as string]: `${(i % 4) * 0.45}s` }} />
          ))}
        </div>
      </header>

      <main id="main-content" className="shell">
        {/* ==================== HOME ==================== */}
        {tab === "home" ? (
          <div key="home" className="stack view-in">
            {/* Festive Merry Christmas banner with instant blizzard button */}
            <div className="xmas-banner">
              <div className="xmas-banner-text">
                <span className="xmas-banner-ico" aria-hidden="true">🎄</span>
                <div>
                  <strong>Merry Christmas 2026!</strong>
                  <span>{today ? `${countdownLabel(data.startDate, data.endDate, today)} · ` : ""}{data.foodSpots.length} food spots · {data.mapPlaces.length} attractions &amp; stops</span>
                </div>
              </div>
              <button
                type="button"
                className="btn-snow"
                onClick={() => triggerSnowBurst(true)}
              >
                <Snowflake aria-hidden="true" /> Let it snow!
              </button>
            </div>

            {/* Instant tap-to-search bar right at top of Home */}
            <button
              type="button"
              className="home-search-trigger"
              onClick={() => { playChime("open", soundOn); setSearchOpen(true); }}
            >
              <Search aria-hidden="true" />
              <span>Search food, Indian, tacos, attractions, parking…</span>
            </button>

            <section className="hero">
              <div className="hero-text">
                <span className="kicker">🎄 Christmas Road Trip · 5 Travelers</span>
                <h1>{data.title}</h1>
                <p className="hero-sub">{data.subtitle} · {data.dateRange}</p>
                <p className="hero-desc">{data.heroSummary}</p>
                <div className="btn-row">
                  <button type="button" className="btn btn-primary" onClick={() => goTab("calendar")}>
                    <CalendarDays aria-hidden="true" /> Open Calendar
                  </button>
                  <button type="button" className="btn btn-pine" onClick={() => goTab("food")}>
                    <Utensils aria-hidden="true" /> Search Food
                  </button>
                </div>
              </div>

              <div className="hero-mosaic">
                <div className="mosaic-tile">
                  <Photo asset={photoMap["jackson-square"]} priority />
                  <span>New Orleans</span>
                </div>
                <div className="mosaic-tile">
                  <Photo asset={photoMap["pensacola-pier"]} priority />
                  <span>Pensacola Beach</span>
                </div>
                <div className="mosaic-tile">
                  <Photo asset={photoMap["celebration-oaks"]} />
                  <span>City Park Lights</span>
                </div>
                <div className="mosaic-tile">
                  <Photo asset={photoMap["steamboat-natchez"]} />
                  <span>Dec 26 · 2 PM</span>
                </div>
              </div>
            </section>

            {/* CONFIRMED NON-NEGOTIABLE ANCHOR */}
            <section className="anchor-card">
              <Photo asset={photoMap[data.confirmedAnchor.photoId]} className="anchor-photo" />
              <div className="anchor-body">
                <span className="pill pill-gold"><Anchor aria-hidden="true" /> {data.confirmedAnchor.badge}</span>
                <h2>{data.confirmedAnchor.title}</h2>
                <p className="anchor-when">{data.confirmedAnchor.when}</p>
                <p>{data.confirmedAnchor.where} · {data.confirmedAnchor.walkNote}</p>
                <div className="anchor-tips">
                  <span><Shirt aria-hidden="true" /> {data.confirmedAnchor.jacketTip}</span>
                  <span><Utensils aria-hidden="true" /> {data.confirmedAnchor.foodTip}</span>
                </div>
                <div className="btn-row">
                  <button type="button" className="btn btn-gold" onClick={() => openDay("sat")}>
                    View Sat Dec 26
                  </button>
                  <a className="btn btn-outline-light" href={mapsUrl(data.confirmedAnchor.mapQuery)} target="_blank" rel="noopener noreferrer">
                    <Navigation aria-hidden="true" /> Google Maps
                  </a>
                </div>
              </div>
            </section>

            {/* WEATHER & JACKETS */}
            <section className="section">
              <div className="sec-head">
                <h2><CloudSun aria-hidden="true" /> Weather &amp; jackets</h2>
                <button type="button" className="link-btn" onClick={() => goTab("reminders")}>
                  Reminders →
                </button>
              </div>
              <div className="grid-2">
                {data.weatherOutlooks.map((w) => (
                  <article key={w.id} className="wx-card">
                    <div className="wx-top">
                      <div>
                        <span className="eyebrow">{w.city}</span>
                        <h3>{w.liveSummary}</h3>
                        <p className="wx-label">{w.liveLabel} · Avg late Dec: {w.climateHigh} / {w.climateLow}</p>
                      </div>
                      <Wind className="wx-ico" aria-hidden="true" />
                    </div>
                    <p className="wx-extra">{w.extra}</p>
                    <p className="wx-wear"><Shirt aria-hidden="true" /> <span><strong>Pack:</strong> {w.wear}</span></p>
                  </article>
                ))}
              </div>
            </section>

            {/* 5-DAY JUMP STRIP */}
            <section className="section">
              <div className="sec-head">
                <h2>5 days</h2>
                <span className="muted">Tap to open in Calendar</span>
              </div>
              <div className="day-strip">
                {data.days.map((d) => (
                  <button key={d.id} type="button" className="day-poster" onClick={() => openDay(d.id)}>
                    <Photo asset={photoMap[d.photoId]} sizes="260px" />
                    <div className="day-poster-scrim" />
                    {d.badge ? <span className={`poster-badge ${d.id === "sat" ? "is-gold" : d.id === "fri" ? "is-cranberry" : ""}`}>{d.badge}</span> : null}
                    <div className="day-poster-text">
                      <strong>{d.weekday} · {d.shortDate}</strong>
                      <span>{d.fullTitle}</span>
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* HOTELS SNAPSHOT */}
            <section className="grid-2">
              {data.hotels.map((h) => (
                <button key={h.id} type="button" className="stay-snap" onClick={() => jumpToTarget("map", h.mapPlaceId)}>
                  <Photo asset={photoMap[h.photoId]} className="stay-snap-photo" />
                  <div className="stay-snap-body">
                    <span className="eyebrow">{h.stopBadge}</span>
                    <h3>{h.propertyName}</h3>
                    <p>{h.tagline}</p>
                    <span className="stay-snap-cta">Open in Map →</span>
                  </div>
                </button>
              ))}
            </section>
          </div>
        ) : null}

        {/* ==================== CALENDAR ==================== */}
        {tab === "calendar" ? (
          <div key="calendar" className="stack view-in">
            <div className="page-head-simple">
              <span className="kicker">Tap any event or link chip inside</span>
              <h1>Calendar</h1>
            </div>

            <div className="day-pills" role="tablist" aria-label="Choose trip day">
              {data.days.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  role="tab"
                  aria-selected={dayId === d.id}
                  className={dayId === d.id ? "is-active" : ""}
                  onClick={() => {
                    playChime("tab", soundOn);
                    triggerSnowBurst(false);
                    setDayId(d.id);
                  }}
                >
                  <strong>{d.weekday} {d.shortDate.replace("Dec ", "")}</strong>
                  <span>{d.badge ?? d.stop}</span>
                </button>
              ))}
            </div>

            <section key={activeDay.id} className="day-banner view-in">
              <Photo asset={photoMap[activeDay.photoId]} className="day-banner-photo" priority />
              <div className="day-banner-body">
                <span className="eyebrow">{activeDay.weekday}, {activeDay.shortDate}, 2026</span>
                <h2>{activeDay.fullTitle}</h2>
                <div className="wear-row">
                  <span className="wear-chip"><CloudSun aria-hidden="true" /> {activeDay.weatherLine}</span>
                  <span className="wear-chip is-accent"><Shirt aria-hidden="true" /> {activeDay.wearLine}</span>
                </div>
              </div>
            </section>

            {/* Google Calendar-style clickable rows with inline stop hyperlinks */}
            <section className="cal-list" aria-label={`${activeDay.fullTitle} events`}>
              {activeDay.items.map((ev) => (
                <div
                  key={ev.id}
                  role="button"
                  tabIndex={0}
                  className={`cal-row kind-${ev.kind} ${ev.locked ? "is-locked" : ""}`}
                  onClick={() => openEventSheet(ev)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      openEventSheet(ev);
                    }
                  }}
                >
                  <div className="cal-row-time">{ev.time}</div>
                  <div className="cal-row-body">
                    <div className="cal-row-head">
                      <strong>{ev.title}</strong>
                      {ev.statusBadge ? (
                        <span className={`pill ${ev.locked ? "pill-gold" : ev.kind === "exit" ? "pill-navy" : "pill-cranberry"}`}>
                          {ev.statusBadge}
                        </span>
                      ) : null}
                    </div>
                    <span className="cal-row-loc">
                      <MapPin aria-hidden="true" /> {ev.locationLabel}
                    </span>
                    {ev.relatedLinks.length ? (
                      <div className="qlink-row cal-inline-links">
                        {ev.relatedLinks.map((lk) => (
                          <QuickLinkChip
                            key={`${ev.id}:${lk.label}`}
                            link={lk}
                            onJump={jumpToTarget}
                            stopProp
                          />
                        ))}
                      </div>
                    ) : null}
                  </div>
                  <ChevronRight className="cal-row-arrow" aria-hidden="true" />
                </div>
              ))}
            </section>
          </div>
        ) : null}

        {/* ==================== FOOD ==================== */}
        {tab === "food" ? (
          <div key="food" className="stack view-in">
            <section className="page-head">
              <div>
                <span className="kicker">Egg-Free Vegetarian (Dairy OK · No Eggs)</span>
                <h1>Food ({data.foodSpots.length} spots)</h1>
                <p className="muted">Type below to search or pick a location + cuisine genre. Times clearly show distance from your hotel.</p>
              </div>
              <div className="food-hero-strip">
                <Photo asset={photoMap["paneer-naan"]} sizes="180px" />
                <Photo asset={photoMap["masala-dosa"]} sizes="180px" />
                <Photo asset={photoMap["indian-thali"]} sizes="180px" />
              </div>
            </section>

            <div className="filter-panel">
              <label className="search-label" htmlFor="food-search-input">Search food spots</label>
              <div className="search-wrap is-prominent">
                <Search aria-hidden="true" />
                <input
                  id="food-search-input"
                  type="search"
                  value={foodQuery}
                  onChange={(e) => setFoodQuery(e.target.value)}
                  placeholder="Type a restaurant, dish, Indian, tacos, dosa, pizza…"
                  aria-label="Search food spots"
                />
                {foodQuery ? (
                  <button type="button" className="search-clear" onClick={() => setFoodQuery("")} aria-label="Clear food search">
                    <X aria-hidden="true" />
                  </button>
                ) : null}
              </div>

              <div className="chip-bar" role="group" aria-label="Filter by location">
                {FOOD_AREAS.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    aria-pressed={foodArea === a.id}
                    className={`chip ${foodArea === a.id ? "is-active" : ""}`}
                    onClick={() => setFoodArea(a.id)}
                  >
                    {a.label}
                  </button>
                ))}
              </div>

              <div className="chip-bar" role="group" aria-label="Filter by cuisine genre">
                {FOOD_GENRES.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    aria-pressed={foodGenre === g.id}
                    className={`chip is-genre ${foodGenre === g.id ? "is-active" : ""}`}
                    onClick={() => setFoodGenre(g.id)}
                  >
                    {g.label}
                  </button>
                ))}
              </div>

              <div className="result-meta">
                <span>Showing {filteredFood.length} of {data.foodSpots.length}</span>
                <div className="meta-actions">
                  <button
                    type="button"
                    aria-pressed={foodSortClosest}
                    className={`sort-btn ${foodSortClosest ? "is-active" : ""}`}
                    onClick={() => setFoodSortClosest((s) => !s)}
                  >
                    <ArrowUpDown aria-hidden="true" /> Closest first
                  </button>
                  {hasFoodFilter ? (
                    <button
                      type="button"
                      className="link-btn"
                      onClick={() => {
                        setFoodQuery("");
                        setFoodArea("all");
                        setFoodGenre("all");
                      }}
                    >
                      Reset
                    </button>
                  ) : null}
                </div>
              </div>
            </div>

            {filteredFood.length ? (
              <section className="card-grid">
                {filteredFood.map((spot) => {
                  const prox = parseProximity(spot.fromHotel);
                  return (
                  <article
                    key={spot.id}
                    id={spot.id}
                    className={`place-card ${highlightId === spot.id ? "is-flash" : ""}`}
                  >
                    {spot.photoId ? (
                      <div className="place-media">
                        <Photo asset={photoMap[spot.photoId]} />
                        {spot.photoNote ? <span className="media-note">{spot.photoNote}</span> : null}
                      </div>
                    ) : null}
                    <div className="place-body">
                      <div className={`prox-strip is-${prox.tier}`}>
                        <span>{prox.badge}</span>
                        <small>{prox.hotelTag}</small>
                      </div>
                      <div className="pill-row">
                        <span className="pill pill-navy">{spot.genre}</span>
                        <span className={`pill ${spot.dietPill === "100% Vegan" || spot.dietPill === "Indian Veg" ? "pill-green" : "pill-soft"}`}>
                          {spot.dietPill}
                        </span>
                        <span className="pill pill-warm">{spot.statusPill}</span>
                      </div>
                      <h3>{spot.name}</h3>
                      <p className="dist-badge">
                        <Navigation aria-hidden="true" />
                        <span><strong>From hotel:</strong> {spot.fromHotel}</span>
                      </p>
                      <p>{spot.blurb}</p>
                      <p className="place-sub"><strong>Order:</strong> {spot.picks}</p>
                      <p className="place-sub"><strong>Hours:</strong> {spot.hours}</p>
                      <p className="ask-chip"><strong>Ask:</strong> {spot.ask}</p>
                      <div className="btn-row">
                        <a className="btn btn-primary" href={mapsUrl(spot.address)} target="_blank" rel="noopener noreferrer">
                          <Navigation aria-hidden="true" /> Maps
                        </a>
                        {spot.phone ? (
                          <a className="btn btn-soft" href={telHref(spot.phone)}>
                            <Phone aria-hidden="true" /> Call
                          </a>
                        ) : null}
                        {spot.sources[0] ? (
                          <a className="btn btn-soft" href={spot.sources[0].href} target="_blank" rel="noopener noreferrer">
                            Site <ExternalLink aria-hidden="true" />
                          </a>
                        ) : null}
                      </div>
                    </div>
                  </article>
                  );
                })}
              </section>
            ) : (
              <div className="empty-state">
                <p>No food spots match “{foodQuery}”.</p>
                <button
                  type="button"
                  className="btn btn-soft"
                  onClick={() => {
                    setFoodQuery("");
                    setFoodArea("all");
                    setFoodGenre("all");
                  }}
                >
                  Show all food spots
                </button>
              </div>
            )}
          </div>
        ) : null}

        {/* ==================== MAP ==================== */}
        {tab === "map" ? (
          <div key="map" className="stack view-in">
            <section className="page-head-simple">
              <span className="kicker">Routes, Attractions, Hotels &amp; Parking</span>
              <h1>Route &amp; Map ({data.mapPlaces.length} places)</h1>
            </section>

            {/* Transfer Day Route Hero */}
            <section className="route-card">
              <div>
                <span className="pill pill-gold">Transfer Day · I-10 East</span>
                <h2>{data.transfer.title}</h2>
                <p>{data.transfer.windowLine}</p>
                <p><strong>{data.transfer.osrmLine}</strong></p>
                <p className="route-toll">{data.transfer.tollNote}</p>
              </div>
              <a className="btn btn-gold" href={data.transfer.mapsUrl} target="_blank" rel="noopener noreferrer">
                <Navigation aria-hidden="true" /> Open Google Maps route
              </a>
            </section>

            {/* Search & filters */}
            <div className="filter-panel">
              <label className="search-label" htmlFor="map-search-input">Search map locations</label>
              <div className="search-wrap is-prominent">
                <Search aria-hidden="true" />
                <input
                  id="map-search-input"
                  type="search"
                  value={mapQuery}
                  onChange={(e) => setMapQuery(e.target.value)}
                  placeholder="Type a place, hotel, parking garage, pier, park…"
                  aria-label="Search map places"
                />
                {mapQuery ? (
                  <button type="button" className="search-clear" onClick={() => setMapQuery("")} aria-label="Clear map search">
                    <X aria-hidden="true" />
                  </button>
                ) : null}
              </div>

              <div className="chip-bar" role="group" aria-label="Filter places by area">
                {MAP_AREAS.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    aria-pressed={mapArea === a.id}
                    className={`chip ${mapArea === a.id ? "is-active" : ""}`}
                    onClick={() => setMapArea(a.id)}
                  >
                    {a.label}
                  </button>
                ))}
              </div>

              <div className="chip-bar" role="group" aria-label="Filter places by type">
                {MAP_KINDS.map((k) => (
                  <button
                    key={k.id}
                    type="button"
                    aria-pressed={mapKind === k.id}
                    className={`chip is-genre ${mapKind === k.id ? "is-active" : ""}`}
                    onClick={() => setMapKind(k.id)}
                  >
                    {k.label}
                  </button>
                ))}
              </div>

              <div className="result-meta">
                <span>Showing {filteredPlaces.length} of {data.mapPlaces.length}</span>
                <div className="meta-actions">
                  <button
                    type="button"
                    aria-pressed={mapSortClosest}
                    className={`sort-btn ${mapSortClosest ? "is-active" : ""}`}
                    onClick={() => setMapSortClosest((s) => !s)}
                  >
                    <ArrowUpDown aria-hidden="true" /> Closest first
                  </button>
                  {hasMapFilter ? (
                    <button
                      type="button"
                      className="link-btn"
                      onClick={() => {
                        setMapQuery("");
                        setMapArea("all");
                        setMapKind("all");
                      }}
                    >
                      Reset
                    </button>
                  ) : null}
                </div>
              </div>
            </div>

            {filteredPlaces.length ? (
              <section className="card-grid">
                {filteredPlaces.map((p) => {
                  const prox = parseProximity(p.fromHotel);
                  return (
                  <article
                    key={p.id}
                    id={p.id}
                    className={`place-card ${p.lockedAnchor ? "is-gold-ring" : ""} ${p.closedOnTrip ? "is-muted-card" : ""} ${highlightId === p.id ? "is-flash" : ""}`}
                  >
                    {p.photoId ? (
                      <div className="place-media">
                        <Photo asset={photoMap[p.photoId]} />
                        <span className={`media-pill ${p.lockedAnchor ? "pill-gold" : p.closedOnTrip ? "pill-red" : ""}`}>
                          {p.holidayPill}
                        </span>
                      </div>
                    ) : null}
                    <div className="place-body">
                      <div className={`prox-strip is-${prox.tier}`}>
                        <span>{prox.badge}</span>
                        <small>{prox.hotelTag}</small>
                      </div>
                      <div className="pill-row">
                        <span className="pill pill-navy">{p.kind}</span>
                        {!p.photoId ? (
                          <span className={`pill ${p.closedOnTrip ? "pill-red" : "pill-soft"}`}>{p.holidayPill}</span>
                        ) : null}
                      </div>
                      <h3>{p.name}</h3>
                      <div className="timing-stack">
                        <p className="dist-badge">
                          <Navigation aria-hidden="true" />
                          <span><strong>From hotel:</strong> {p.fromHotel}</span>
                        </p>
                        {p.stayTime ? (
                          <p className="dist-badge is-stay">
                            <Clock aria-hidden="true" />
                            <span><strong>Time there:</strong> {p.stayTime}</span>
                          </p>
                        ) : null}
                      </div>
                      <p className="place-sub"><MapPin className="ico-in" aria-hidden="true" /> {p.address}</p>
                      <p>{p.blurb}</p>
                      <div className="btn-row">
                        <a className="btn btn-primary" href={mapsUrl(p.mapQuery)} target="_blank" rel="noopener noreferrer">
                          <Navigation aria-hidden="true" /> Google Maps
                        </a>
                        <CopyBtn text={p.address} label="Copy" />
                        {p.phone ? (
                          <a className="btn btn-soft" href={telHref(p.phone)}>
                            <Phone aria-hidden="true" /> Call
                          </a>
                        ) : null}
                        {p.source ? (
                          <a className="btn btn-soft" href={p.source.href} target="_blank" rel="noopener noreferrer">
                            Info <ExternalLink aria-hidden="true" />
                          </a>
                        ) : null}
                      </div>
                    </div>
                  </article>
                  );
                })}
              </section>
            ) : (
              <div className="empty-state">
                <p>No locations match “{mapQuery}”.</p>
                <button
                  type="button"
                  className="btn btn-soft"
                  onClick={() => {
                    setMapQuery("");
                    setMapArea("all");
                    setMapKind("all");
                  }}
                >
                  Show all locations
                </button>
              </div>
            )}

            {/* Optional custom start/return directions */}
            <section className="info-card">
              <h3>Custom start / return directions</h3>
              <p className="muted">Optional — stays only in your browser.</p>
              <div className="grid-2">
                <label className="field">
                  <span>Start city</span>
                  <input
                    type="text"
                    value={route.origin}
                    onChange={(e) => updateRoute({ origin: e.target.value })}
                    placeholder="e.g., Houston, TX"
                  />
                  {route.origin.trim() ? (
                    <a className="btn btn-soft" href={dirUrl(route.origin.trim(), data.hotels[0].address)} target="_blank" rel="noopener noreferrer">
                      <Navigation aria-hidden="true" /> Route to Homewood NOLA
                    </a>
                  ) : null}
                </label>
                <label className="field">
                  <span>Return / onward city</span>
                  <input
                    type="text"
                    value={route.returnDest}
                    onChange={(e) => updateRoute({ returnDest: e.target.value })}
                    placeholder="e.g., Dallas, TX"
                  />
                  {route.returnDest.trim() ? (
                    <a className="btn btn-soft" href={dirUrl(data.hotels[1].address, route.returnDest.trim())} target="_blank" rel="noopener noreferrer">
                      <Navigation aria-hidden="true" /> Route from Hampton PNS
                    </a>
                  ) : null}
                </label>
              </div>
            </section>
          </div>
        ) : null}

        {/* ==================== REMINDERS ==================== */}
        {tab === "reminders" ? (
          <div key="reminders" className="stack view-in">
            <section className="page-head-simple">
              <span className="kicker">Clothes · Food · Steamboat · Leaving · Hotels</span>
              <h1>Reminders</h1>
              <p className="muted">Quick festive reference cards — no checklists or clutter.</p>
            </section>

            <section className="grid-2">
              {data.reminders.map((sec) => (
                <article
                  key={sec.id}
                  id={sec.id}
                  className={`rem-card tone-${sec.tone} ${highlightId === sec.id ? "is-flash" : ""}`}
                >
                  <div className="rem-head">
                    <span className={`pill pill-${sec.tone === "gold" ? "warm" : sec.tone === "teal" ? "green" : sec.tone === "navy" ? "navy" : "soft"}`}>
                      {sec.badge}
                    </span>
                    <h2>{sec.title}</h2>
                    <p>{sec.subtitle}</p>
                  </div>
                  <ul className="rem-list">
                    {sec.items.map((item) => (
                      <li key={item.title}>
                        <strong>{item.title}</strong>
                        <span>{item.detail}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </section>

            <section className="section">
              <div className="sec-head">
                <h2>Hotel quick info</h2>
              </div>
              <div className="grid-2">
                {data.hotels.map((h) => (
                  <article key={h.id} className="info-card">
                    <span className="eyebrow">{h.stopBadge} · {h.code}</span>
                    <h3>{h.propertyName}</h3>
                    <p className="place-sub"><MapPin className="ico-in" aria-hidden="true" /> {h.address}</p>
                    <p className="place-sub"><strong>In / Out:</strong> {h.checkIn} / {h.checkOut}</p>
                    <p className="place-sub"><strong>Parking:</strong> {h.parking}</p>
                    <p className="place-sub"><strong>Breakfast:</strong> {h.breakfast}</p>
                    <div className="btn-row">
                      <CopyBtn text={h.address} label="Copy address" />
                      <a className="btn btn-soft" href={mapsUrl(h.address)} target="_blank" rel="noopener noreferrer">
                        <Navigation aria-hidden="true" /> Maps
                      </a>
                      <a className="btn btn-soft" href={telHref(h.phone)}>
                        <Phone aria-hidden="true" /> Call
                      </a>
                      <a className="btn btn-soft" href={`mailto:${h.email}`}>
                        <Mail aria-hidden="true" /> Email
                      </a>
                      <a className="btn btn-primary" href={h.bookingUrl} target="_blank" rel="noopener noreferrer">
                        Hilton <ExternalLink aria-hidden="true" />
                      </a>
                    </div>
                    {h.notBookedNote ? (
                      <div className="note-box">
                        <strong>{h.notBookedNote.title}</strong>
                        <p>{h.notBookedNote.body}</p>
                      </div>
                    ) : null}
                    <details className="room-fold">
                      <summary>
                        <span>Booked rooms ({h.rooms.length}) &amp; notes</span>
                        <ChevronDown aria-hidden="true" />
                      </summary>
                      <div className="room-fold-body">
                        {h.rooms.map((r) => (
                          <p key={r.id}>
                            <strong>{r.label} — {r.nameAsBooked}:</strong> {r.beds}, {r.extraBed}. {r.view}, {r.balcony}. {r.kitchen}.
                            {r.caveat ? ` (${r.caveat})` : ""}
                          </p>
                        ))}
                        {h.goodToKnow.map((g) => <p key={g} className="muted">• {g}</p>)}
                      </div>
                    </details>
                  </article>
                ))}
              </div>
            </section>

            <details className="sources-fold">
              <summary>
                <span>Sources &amp; Wikimedia Commons credits (checked {data.lastChecked})</span>
                <ChevronDown aria-hidden="true" />
              </summary>
              <div className="sources-fold-body">
                <div className="grid-2">
                  {data.sources.map((g) => (
                    <div key={g.group}>
                      <h4>{g.group}</h4>
                      <ul className="src-links">
                        {g.links.map((l) => (
                          <li key={`${l.href}:${l.label}`}>
                            <a href={l.href} target="_blank" rel="noopener noreferrer">
                              {l.label} <ExternalLink aria-hidden="true" />
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
                <h4>Photo credits (illustrative Commons images)</h4>
                <ul className="credit-list">
                  {data.photos.map((p) => (
                    <li key={p.id}>
                      {p.alt} — {p.credit},{" "}
                      <a href={p.licenseHref} target="_blank" rel="noopener noreferrer">{p.license}</a>,{" "}
                      <a href={p.commonsHref} target="_blank" rel="noopener noreferrer">Commons</a>
                    </li>
                  ))}
                </ul>
              </div>
            </details>
          </div>
        ) : null}
      </main>

      {/* GOOGLE CALENDAR-STYLE EVENT DETAIL SHEET */}
      {activeEvent ? (
        <EventSheet
          event={activeEvent}
          dayLabel={`${activeDay.weekday} ${activeDay.shortDate}`}
          photo={activeEvent.photoId ? photoMap[activeEvent.photoId] : undefined}
          onClose={() => setActiveEvent(null)}
          onJump={jumpToTarget}
        />
      ) : null}

      {/* GLOBAL SEARCH MODAL */}
      {searchOpen ? (
        <GlobalSearchModal
          data={data}
          onClose={() => setSearchOpen(false)}
          onJumpPlace={jumpToTarget}
          onJumpEvent={(targetDay, ev) => {
            setDayId(targetDay);
            setTab("calendar");
            openEventSheet(ev);
          }}
        />
      ) : null}

      {/* MOBILE BOTTOM NAV */}
      <nav className="mobile-nav" aria-label="Trip navigation">
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              aria-current={tab === t.id ? "page" : undefined}
              className={tab === t.id ? "is-active" : ""}
              onClick={() => goTab(t.id)}
            >
              <Icon aria-hidden="true" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
