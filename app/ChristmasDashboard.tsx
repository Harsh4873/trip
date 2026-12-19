"use client";

import {
  Anchor,
  Backpack,
  CalendarDays,
  Check,
  ChevronDown,
  ClipboardCheck,
  CloudSun,
  Compass,
  Copy,
  DoorOpen,
  ExternalLink,
  Flame,
  Home,
  Lock,
  Mail,
  MapPin,
  Navigation,
  Phone,
  RotateCcw,
  Shirt,
  Sparkles,
  Utensils,
  Waves,
  Wind,
} from "lucide-react";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import type {
  AttractionCategory,
  FoodCategory,
  PhotoAsset,
  PlanDay,
  TripGuideData,
} from "./christmas-types";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const ACCESS_KEY = "trip-roadbook-unlocked";
const PACK_KEY = "trip-xmas26-pack";
const EXIT_KEY = "trip-xmas26-exit";
const ROUTE_KEY = "trip-xmas26-route";

type TabId = "home" | "plan" | "eat" | "explore" | "stays";

const TABS: { id: TabId; label: string; icon: typeof Home }[] = [
  { id: "home", label: "Home", icon: Home },
  { id: "plan", label: "Plan", icon: CalendarDays },
  { id: "eat", label: "Eat", icon: Utensils },
  { id: "explore", label: "Explore", icon: Compass },
  { id: "stays", label: "Stays & Pack", icon: Backpack },
];

const YMD_TO_DAY: Record<string, PlanDay["id"]> = {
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
  if (left > 1) return `${left} days to go`;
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

function CopyBtn({ text, label = "Copy" }: { text: string; label?: string }) {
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
  sizes = "(max-width: 720px) 100vw, 520px",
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

export default function ChristmasDashboard({ data }: { data: TripGuideData }) {
  const photoMap = useMemo(
    () => Object.fromEntries(data.photos.map((p) => [p.id, p])),
    [data.photos],
  );

  const [tab, setTab] = useState<TabId>("home");
  const [dayId, setDayId] = useState<PlanDay["id"]>("fri");
  const [foodCat, setFoodCat] = useState<"all" | FoodCategory>("all");
  const [expCat, setExpCat] = useState<"all" | AttractionCategory>("all");
  const [today, setToday] = useState("");
  const [packed, setPacked] = useState<Record<string, boolean>>({});
  const [exited, setExited] = useState<Record<string, boolean>>({});
  const [route, setRoute] = useState({ origin: "", returnDest: "" });

  useEffect(() => {
    const now = chicagoYmd();
    queueMicrotask(() => {
      setToday(now);
      if (YMD_TO_DAY[now]) setDayId(YMD_TO_DAY[now]);
      setPacked(readJson<Record<string, boolean>>(PACK_KEY, {}));
      setExited(readJson<Record<string, boolean>>(EXIT_KEY, {}));
      setRoute(readJson(ROUTE_KEY, { origin: "", returnDest: "" }));
    });
  }, []);

  const goTab = (next: TabId) => {
    setTab(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openDay = (id: PlanDay["id"]) => {
    setDayId(id);
    goTab("plan");
  };

  const lockApp = () => {
    try {
      window.localStorage.removeItem(ACCESS_KEY);
    } catch {
      /* ignore */
    }
    window.location.reload();
  };

  const togglePack = (id: string) => {
    const next = { ...packed, [id]: !packed[id] };
    setPacked(next);
    writeJson(PACK_KEY, next);
  };

  const toggleExit = (id: string) => {
    const next = { ...exited, [id]: !exited[id] };
    setExited(next);
    writeJson(EXIT_KEY, next);
  };

  const updateRoute = (patch: Partial<typeof route>) => {
    const next = { ...route, ...patch };
    setRoute(next);
    writeJson(ROUTE_KEY, next);
  };

  const activeDay = data.days.find((d) => d.id === dayId) ?? data.days[0];

  const filteredFood = useMemo(() => {
    if (foodCat === "all") return data.foodSpots;
    if (foodCat === "indian") return data.foodSpots.filter((f) => f.isIndian);
    if (foodCat === "vegan") return data.foodSpots.filter((f) => f.isVegan);
    return data.foodSpots.filter((f) => f.area === foodCat);
  }, [data.foodSpots, foodCat]);

  const filteredAttractions = useMemo(() => {
    if (expCat === "all") return data.attractions;
    return data.attractions.filter((a) => a.category === expCat);
  }, [data.attractions, expCat]);

  const totalPackItems = data.packingCategories.reduce((sum, c) => sum + c.items.length, 0);
  const donePackItems = data.packingCategories.reduce(
    (sum, c) => sum + c.items.filter((i) => packed[i.id]).length,
    0,
  );

  return (
    <div className="app">
      <a className="skip-link" href="#main-content">Skip to content</a>

      <header className="topbar">
        <div className="topbar-in">
          <button type="button" className="brand" onClick={() => goTab("home")}>
            <span className="brand-dot" aria-hidden="true"><Sparkles /></span>
            <span>
              <strong>NOLA + Pensacola</strong>
              <small>Dec 25–29, 2026</small>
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
            <button type="button" className="lock-btn" onClick={lockApp} title="Lock roadbook">
              <Lock aria-hidden="true" />
              <span>Lock</span>
            </button>
          </div>
        </div>
      </header>

      <main id="main-content" className="shell">
        {/* ==================== HOME ==================== */}
        {tab === "home" ? (
          <div className="stack">
            <section className="hero">
              <div className="hero-text">
                <span className="kicker">Christmas Road Trip · 5 Travelers</span>
                <h1>{data.title}</h1>
                <p className="hero-sub">{data.subtitle} · {data.dateRange}</p>
                <p className="hero-desc">{data.heroSummary}</p>
                <div className="btn-row">
                  <button type="button" className="btn btn-primary" onClick={() => goTab("plan")}>
                    <CalendarDays aria-hidden="true" /> See the 5-day plan
                  </button>
                  <button type="button" className="btn btn-soft" onClick={() => goTab("eat")}>
                    <Utensils aria-hidden="true" /> Indian &amp; veg food
                  </button>
                </div>
              </div>

              <div className="hero-mosaic">
                <div className="mosaic-tile is-tall">
                  <Photo asset={photoMap["jackson-square"]} priority />
                  <span>New Orleans</span>
                </div>
                <div className="mosaic-tile is-tall">
                  <Photo asset={photoMap["pensacola-pier"]} priority />
                  <span>Pensacola Beach</span>
                </div>
                <div className="mosaic-tile">
                  <Photo asset={photoMap["celebration-oaks"]} />
                  <span>City Park Lights</span>
                </div>
                <div className="mosaic-tile">
                  <Photo asset={photoMap["steamboat-natchez"]} />
                  <span>Dec 26 · 2 PM Boat</span>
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
                    View Sat Dec 26 plan
                  </button>
                  <a className="btn btn-outline-light" href={mapsUrl(data.confirmedAnchor.mapQuery)} target="_blank" rel="noopener noreferrer">
                    <MapPin aria-hidden="true" /> Wharf map
                  </a>
                </div>
              </div>
            </section>

            {/* WEATHER & JACKETS PRIORITY STRIP */}
            <section className="section">
              <div className="sec-head">
                <h2><CloudSun aria-hidden="true" /> Weather &amp; what to wear</h2>
                <button type="button" className="link-btn" onClick={() => goTab("stays")}>
                  Open packing list →
                </button>
              </div>
              <div className="grid-2">
                {data.weatherOutlooks.map((w) => (
                  <article key={w.id} className="wx-card">
                    <div className="wx-top">
                      <div>
                        <span className="eyebrow">{w.city}</span>
                        <h3>{w.liveSummary}</h3>
                        <p className="wx-label">{w.liveLabel} · Typical late Dec: {w.climateHigh} / {w.climateLow}</p>
                      </div>
                      <Wind className="wx-ico" aria-hidden="true" />
                    </div>
                    <p className="wx-extra">{w.extra}</p>
                    <p className="wx-wear"><Shirt aria-hidden="true" /> <strong>Pack:</strong> {w.wear}</p>
                  </article>
                ))}
              </div>
            </section>

            {/* 5-DAY PHOTO JUMP STRIP */}
            <section className="section">
              <div className="sec-head">
                <h2>5 days at a glance</h2>
                <span className="muted">Tap any day to jump right in</span>
              </div>
              <div className="day-strip">
                {data.days.map((d) => (
                  <button key={d.id} type="button" className="day-poster" onClick={() => openDay(d.id)}>
                    <Photo asset={photoMap[d.photoId]} sizes="260px" />
                    <div className="day-poster-scrim" />
                    {d.badge ? <span className={`poster-badge ${d.id === "sat" ? "is-gold" : ""}`}>{d.badge}</span> : null}
                    <div className="day-poster-text">
                      <strong>{d.weekday} · {d.shortDate}</strong>
                      <span>{d.fullTitle}</span>
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* TWO HOTELS QUICK SNAP */}
            <section className="grid-2">
              {data.hotels.map((h) => (
                <button key={h.id} type="button" className={`stay-snap is-${h.id}`} onClick={() => goTab("stays")}>
                  <Photo asset={photoMap[h.photoId]} className="stay-snap-photo" />
                  <div className="stay-snap-body">
                    <span className="eyebrow">{h.stopBadge}</span>
                    <h3>{h.propertyName}</h3>
                    <p>{h.tagline}</p>
                    <span className="stay-snap-cta">Rooms, check-in &amp; exit checklist →</span>
                  </div>
                </button>
              ))}
            </section>
          </div>
        ) : null}

        {/* ==================== PLAN ==================== */}
        {tab === "plan" ? (
          <div className="stack">
            <div className="day-pills" role="tablist" aria-label="Choose trip day">
              {data.days.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  role="tab"
                  aria-selected={dayId === d.id}
                  className={dayId === d.id ? "is-active" : ""}
                  onClick={() => setDayId(d.id)}
                >
                  <strong>{d.weekday} {d.shortDate.replace("Dec ", "")}</strong>
                  <span>{d.badge ?? d.stop}</span>
                </button>
              ))}
            </div>

            <section className={`day-banner is-${activeDay.stop}`}>
              <Photo asset={photoMap[activeDay.photoId]} className="day-banner-photo" priority />
              <div className="day-banner-body">
                <span className="eyebrow">{activeDay.weekday}, {activeDay.shortDate}, 2026</span>
                <h1>{activeDay.fullTitle}</h1>
                <div className="wear-row">
                  <span className="wear-chip"><CloudSun aria-hidden="true" /> {activeDay.weatherLine}</span>
                  <span className="wear-chip is-accent"><Shirt aria-hidden="true" /> {activeDay.wearLine}</span>
                </div>
              </div>
            </section>

            <section className="timeline">
              {activeDay.items.map((item) => (
                <article
                  key={item.id}
                  className={`tl-card kind-${item.kind} ${item.locked ? "is-locked" : ""}`}
                >
                  <div className="tl-time">
                    <span>{item.time}</span>
                    {item.statusBadge ? (
                      <span className={`pill ${item.locked ? "pill-gold" : item.kind === "exit" ? "pill-navy" : "pill-soft"}`}>
                        {item.statusBadge}
                      </span>
                    ) : null}
                  </div>

                  <div className="tl-main">
                    {item.photoId ? <Photo asset={photoMap[item.photoId]} className="tl-photo" /> : null}
                    <div className="tl-copy">
                      <h2>{item.title}</h2>
                      <p>{item.summary}</p>
                      {item.tips?.length ? (
                        <ul className="tl-tips">
                          {item.tips.map((tip) => <li key={tip}>{tip}</li>)}
                        </ul>
                      ) : null}
                      {item.address ? <p className="addr-line"><MapPin aria-hidden="true" /> {item.address}</p> : null}
                      <div className="btn-row">
                        {item.mapQuery ? (
                          <a className="btn btn-soft" href={mapsUrl(item.mapQuery)} target="_blank" rel="noopener noreferrer">
                            <Navigation aria-hidden="true" /> Maps
                          </a>
                        ) : null}
                        {item.phone ? (
                          <a className="btn btn-soft" href={telHref(item.phone)}>
                            <Phone aria-hidden="true" /> Call
                          </a>
                        ) : null}
                        {item.link ? (
                          <a className="btn btn-soft" href={item.link.href} target="_blank" rel="noopener noreferrer">
                            {item.link.label} <ExternalLink aria-hidden="true" />
                          </a>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </section>
          </div>
        ) : null}

        {/* ==================== EAT ==================== */}
        {tab === "eat" ? (
          <div className="stack">
            <section className="page-head">
              <div>
                <span className="kicker">Egg-Free Vegetarian (Dairy OK · No Eggs)</span>
                <h1>Indian, Vegan &amp; Veg Food</h1>
                <p className="muted">7 New Orleans Indian spots, 3 Pensacola Indian spots, I-10 stops &amp; groceries. Always ask about egg in naan, waffles, beignets &amp; sauces.</p>
              </div>
              <div className="food-hero-strip">
                <Photo asset={photoMap["paneer-naan"]} />
                <Photo asset={photoMap["masala-dosa"]} />
                <Photo asset={photoMap["indian-thali"]} />
              </div>
            </section>

            <div className="chip-bar" role="group" aria-label="Filter food spots">
              {(
                [
                  ["all", "All spots"],
                  ["indian", "Indian"],
                  ["vegan", "100% Vegan"],
                  ["nola", "New Orleans"],
                  ["en-route", "En route (I-10)"],
                  ["pensacola", "Pensacola"],
                  ["groceries", "Groceries"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={foodCat === id}
                  className={`chip ${foodCat === id ? "is-active" : ""}`}
                  onClick={() => setFoodCat(id)}
                >
                  {label}
                </button>
              ))}
            </div>

            <section className="card-grid">
              {filteredFood.map((spot) => (
                <article key={spot.id} className="place-card">
                  {spot.photoId ? (
                    <div className="place-media">
                      <Photo asset={photoMap[spot.photoId]} />
                      {spot.photoNote ? <span className="media-note">{spot.photoNote}</span> : null}
                    </div>
                  ) : null}
                  <div className="place-body">
                    <div className="pill-row">
                      <span className={`pill ${spot.dietPill === "100% Vegan" || spot.dietPill === "Indian Veg" ? "pill-green" : "pill-soft"}`}>
                        {spot.dietPill}
                      </span>
                      <span className="pill pill-warm">{spot.statusPill}</span>
                    </div>
                    <h3>{spot.name}</h3>
                    <p className="place-meta">{spot.kind}</p>
                    <p>{spot.blurb}</p>
                    <p className="place-sub"><strong>Order:</strong> {spot.picks}</p>
                    <p className="place-sub"><strong>Hours:</strong> {spot.hours}</p>
                    <p className="ask-chip"><strong>Ask:</strong> {spot.ask}</p>
                    <div className="btn-row">
                      <a className="btn btn-soft" href={mapsUrl(spot.address)} target="_blank" rel="noopener noreferrer">
                        <MapPin aria-hidden="true" /> Maps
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
              ))}
            </section>

            <section className="grid-2">
              <article className="info-card is-nola">
                <h3><Flame aria-hidden="true" /> NOLA 2-burner studio meals</h3>
                <ul className="simple-list">
                  {data.nolaQuickMeals.map((m) => <li key={m}>{m}</li>)}
                </ul>
              </article>
              <article className="info-card is-pensacola">
                <h3><Waves aria-hidden="true" /> Pensacola microwave/fridge only</h3>
                <ul className="simple-list">
                  {data.pensacolaQuickSnacks.map((m) => <li key={m}>{m}</li>)}
                </ul>
              </article>
            </section>
          </div>
        ) : null}

        {/* ==================== EXPLORE ==================== */}
        {tab === "explore" ? (
          <div className="stack">
            <section className="page-head-simple">
              <span className="kicker">Sights, Lights, Water &amp; Fun</span>
              <h1>Explore &amp; Attractions</h1>
              <p className="muted">Dec 25 closures, Dec 26 Steamboat &amp; reopenings, Pensacola beaches, museums &amp; I-10 stops.</p>
            </section>

            <div className="chip-bar" role="group" aria-label="Filter attractions">
              {(
                [
                  ["all", "All places"],
                  ["river", "Steamboat & River"],
                  ["nola", "New Orleans"],
                  ["pensacola", "Pensacola Beach"],
                  ["drive", "I-10 Drive Stops"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={expCat === id}
                  className={`chip ${expCat === id ? "is-active" : ""}`}
                  onClick={() => setExpCat(id)}
                >
                  {label}
                </button>
              ))}
            </div>

            <section className="card-grid">
              {filteredAttractions.map((a) => (
                <article
                  key={a.id}
                  className={`place-card ${a.lockedAnchor ? "is-gold-ring" : ""} ${a.closedOnTrip ? "is-muted-card" : ""}`}
                >
                  {a.photoId ? (
                    <div className="place-media">
                      <Photo asset={photoMap[a.photoId]} />
                      <span className={`media-pill ${a.lockedAnchor ? "pill-gold" : a.closedOnTrip ? "pill-red" : ""}`}>
                        {a.holidayPill}
                      </span>
                    </div>
                  ) : null}
                  <div className="place-body">
                    {!a.photoId ? (
                      <div className="pill-row">
                        <span className={`pill ${a.closedOnTrip ? "pill-red" : "pill-soft"}`}>{a.holidayPill}</span>
                      </div>
                    ) : null}
                    <h3>{a.name}</h3>
                    <p className="place-meta">{a.location} · {a.distanceNote} · {a.timeNeeded}</p>
                    <p>{a.blurb}</p>
                    <div className="btn-row">
                      <a className="btn btn-soft" href={mapsUrl(a.mapQuery)} target="_blank" rel="noopener noreferrer">
                        <Navigation aria-hidden="true" /> Maps
                      </a>
                      <a className="btn btn-soft" href={a.source.href} target="_blank" rel="noopener noreferrer">
                        Details <ExternalLink aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                </article>
              ))}
            </section>
          </div>
        ) : null}

        {/* ==================== STAYS & PACK ==================== */}
        {tab === "stays" ? (
          <div className="stack">
            <section className="page-head-simple">
              <span className="kicker">Hotels · Packing · Leaving &amp; Exiting</span>
              <h1>Stays &amp; Pack</h1>
              <p className="muted">Check-in 4:00 PM · Check-out 11:00 AM CT at both hotels. Checklists save right in this browser.</p>
            </section>

            {/* HOTELS */}
            <section className="grid-2">
              {data.hotels.map((h) => (
                <article key={h.id} className={`hotel-card is-${h.id}`}>
                  <div className="place-media">
                    <Photo asset={photoMap[h.photoId]} />
                    <span className="media-pill">{h.stopBadge}</span>
                  </div>
                  <div className="place-body">
                    <span className="code-tag">{h.code} · {h.dates}</span>
                    <h2>{h.propertyName}</h2>
                    <p className="place-sub"><MapPin aria-hidden="true" className="ico-in" /> {h.address}</p>
                    <p className="place-sub"><strong>In / Out:</strong> {h.checkIn} / {h.checkOut}</p>
                    <p className="place-sub"><strong>Parking:</strong> {h.parking}</p>
                    <p className="place-sub"><strong>Breakfast:</strong> {h.breakfast}</p>

                    <div className="btn-row">
                      <CopyBtn text={h.address} label="Copy address" />
                      <a className="btn btn-soft" href={telHref(h.phone)}><Phone aria-hidden="true" /> Call</a>
                      <a className="btn btn-soft" href={`mailto:${h.email}`}><Mail aria-hidden="true" /> Email</a>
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

                    <div className="room-mini-list">
                      {h.rooms.map((r) => (
                        <details key={r.id} className="room-fold" open>
                          <summary>
                            <span><strong>{r.label}:</strong> {r.nameAsBooked}</span>
                            <ChevronDown aria-hidden="true" />
                          </summary>
                          <div className="room-fold-body">
                            <p><strong>Beds:</strong> {r.beds} · <strong>Extra:</strong> {r.extraBed}</p>
                            <p><strong>View / Balcony:</strong> {r.view} · {r.balcony}</p>
                            <p><strong>Kitchen:</strong> {r.kitchen}</p>
                            <p className="muted">{r.sizeAndOcc}</p>
                            {r.caveat ? <p className="caveat-line">{r.caveat}</p> : null}
                          </div>
                        </details>
                      ))}
                    </div>

                    <details className="room-fold">
                      <summary>
                        <span>Good to know &amp; included perks</span>
                        <ChevronDown aria-hidden="true" />
                      </summary>
                      <div className="room-fold-body">
                        <ul className="simple-list">
                          {h.included.map((line) => <li key={line}><Check className="ico-ok" aria-hidden="true" /> {line}</li>)}
                          {h.goodToKnow.map((line) => <li key={line}>{line}</li>)}
                        </ul>
                      </div>
                    </details>
                  </div>
                </article>
              ))}
            </section>

            {/* LEAVING & EXITING PLAYBOOKS */}
            <section className="section">
              <div className="sec-head">
                <h2><DoorOpen aria-hidden="true" /> Leaving &amp; exiting checklists</h2>
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => {
                    setExited({});
                    writeJson(EXIT_KEY, {});
                  }}
                >
                  <RotateCcw aria-hidden="true" /> Reset
                </button>
              </div>
              <div className="grid-2">
                {data.exitSweeps.map((sw) => (
                  <article key={sw.id} className={`info-card is-${sw.id}`}>
                    <span className="eyebrow">{sw.when}</span>
                    <h3>{sw.title}</h3>
                    <p className="muted">{sw.routeNote}</p>
                    <ul className="check-list">
                      {sw.steps.map((s) => (
                        <li key={s.id} className={exited[s.id] ? "is-done" : ""}>
                          <label>
                            <input type="checkbox" checked={Boolean(exited[s.id])} onChange={() => toggleExit(s.id)} />
                            <span>{s.text}</span>
                          </label>
                        </li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
            </section>

            {/* PACKING LIST (JACKETS FIRST) */}
            <section className="section">
              <div className="sec-head">
                <div>
                  <h2><Backpack aria-hidden="true" /> Packing list ({donePackItems}/{totalPackItems})</h2>
                  <p className="muted">Jackets &amp; cold-weather layers are first because Dec 25 is ~51°F sunny / 37°F night!</p>
                </div>
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => {
                    setPacked({});
                    writeJson(PACK_KEY, {});
                  }}
                >
                  <RotateCcw aria-hidden="true" /> Reset
                </button>
              </div>
              <div className="progress-track" aria-hidden="true">
                <div style={{ width: `${totalPackItems ? (donePackItems / totalPackItems) * 100 : 0}%` }} />
              </div>
              <div className="grid-2 mt-sm">
                {data.packingCategories.map((cat) => (
                  <article key={cat.id} className="info-card">
                    <span className={`pill ${cat.id === "pk-jackets" ? "pill-gold" : "pill-soft"}`}>{cat.badge}</span>
                    <h3>{cat.title}</h3>
                    <ul className="check-list">
                      {cat.items.map((item) => (
                        <li key={item.id} className={packed[item.id] ? "is-done" : ""}>
                          <label>
                            <input type="checkbox" checked={Boolean(packed[item.id])} onChange={() => togglePack(item.id)} />
                            <span>{item.text}</span>
                          </label>
                        </li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
            </section>

            {/* QUICK ROUTE HELPER + NOLA GARAGES */}
            <section className="grid-2">
              <article className="info-card">
                <h3><Navigation aria-hidden="true" /> Custom start / return Maps links</h3>
                <p className="muted">Blank by default (stored in this browser only).</p>
                <div className="field-stack">
                  <label className="field">
                    <span>Departure city</span>
                    <input
                      type="text"
                      value={route.origin}
                      onChange={(e) => updateRoute({ origin: e.target.value })}
                      placeholder="e.g., Houston, TX"
                    />
                  </label>
                  {route.origin.trim() ? (
                    <a className="btn btn-soft" href={dirUrl(route.origin.trim(), data.hotels[0].address)} target="_blank" rel="noopener noreferrer">
                      Route to Homewood NOLA <ExternalLink aria-hidden="true" />
                    </a>
                  ) : null}
                  <label className="field">
                    <span>Return / onward city</span>
                    <input
                      type="text"
                      value={route.returnDest}
                      onChange={(e) => updateRoute({ returnDest: e.target.value })}
                      placeholder="e.g., Dallas, TX"
                    />
                  </label>
                  {route.returnDest.trim() ? (
                    <a className="btn btn-soft" href={dirUrl(data.hotels[1].address, route.returnDest.trim())} target="_blank" rel="noopener noreferrer">
                      Route from Hampton PNS <ExternalLink aria-hidden="true" />
                    </a>
                  ) : null}
                </div>
              </article>

              <article className="info-card">
                <h3>Nearby NOLA self-parking garages</h3>
                <p className="muted">Homewood Suites is valet-only; alternatives near 317 N Rampart St:</p>
                <ul className="simple-list">
                  {data.nolaGarages.map((g) => (
                    <li key={g.name}><strong>{g.name}</strong> ({g.address}, {g.walk}) — {g.note}</li>
                  ))}
                </ul>
              </article>
            </section>

            {/* COLLAPSIBLE SOURCES & PHOTO CREDITS */}
            <details className="sources-fold">
              <summary>
                <span>Sources, fact-check notes &amp; photo credits (checked {data.lastChecked})</span>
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
                <h4>Wikimedia Commons photo credits (illustrative, not exact hotel rooms)</h4>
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
