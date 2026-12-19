"use client";

import {
  BedDouble,
  Building2,
  CalendarDays,
  Check,
  CheckSquare,
  ChevronDown,
  ClipboardCheck,
  Coffee,
  Copy,
  ExternalLink,
  Flame,
  Info,
  Lock,
  Mail,
  MapPin,
  Navigation,
  NotebookPen,
  ParkingCircle,
  Phone,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Utensils,
  Wallet,
  Waves,
  X,
} from "lucide-react";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { CalendarGrid, CalendarLegend, formatRange } from "./CalendarGrid";
import type {
  ChecklistPhase,
  ChristmasTripData,
  ExpenseStatus,
  ExpenseTemplate,
  FeatureStatus,
  FoodArea,
  HotelRoom,
  HotelStop,
  RoomFilterKey,
  StopId,
} from "./christmas-types";
import type { ItineraryItem, PlacePhoto, SourceLink } from "./trip-types";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const ACCESS_KEY = "trip-roadbook-unlocked";
const SPAN_KEY = "trip-xmas26-span";
const SLEEP_KEY = "trip-xmas26-sleep";
const GROCERY_KEY = "trip-xmas26-grocery";
const ROUTE_KEY = "trip-xmas26-route";
const EXPENSE_KEY = "trip-xmas26-expenses";
const CHECKLIST_KEY = "trip-xmas26-checklist";
const NOTES_KEY = "trip-xmas26-notes";

type DashTab =
  | "overview"
  | "itinerary"
  | "hotels"
  | "rooms"
  | "food"
  | "route"
  | "expenses"
  | "checklist"
  | "notes";

type ScheduleSpan = "day" | "week";

type CustomChecklistItem = {
  id: string;
  text: string;
  phase: ChecklistPhase;
  dueLabel?: string;
};

type SavedChecklistState = {
  checked: Record<string, boolean>;
  custom: CustomChecklistItem[];
};

type SavedExpenseState = {
  vehicles: number;
  splitByTravelers: boolean;
  items: ExpenseTemplate[];
};

type SavedRouteState = {
  origin: string;
  returnDest: string;
};

const TABS: { id: DashTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "itinerary", label: "Itinerary" },
  { id: "hotels", label: "Hotels" },
  { id: "rooms", label: "Rooms" },
  { id: "food", label: "Food" },
  { id: "route", label: "Route & Map" },
  { id: "expenses", label: "Expenses" },
  { id: "checklist", label: "Checklist" },
  { id: "notes", label: "Notes" },
];

const ROOM_FILTERS: { id: RoomFilterKey; label: string }[] = [
  { id: "all", label: "All 4 rooms" },
  { id: "stovetop", label: "Stovetop" },
  { id: "balcony", label: "Balcony" },
  { id: "courtyard", label: "Courtyard view" },
  { id: "pool-view", label: "Pool view" },
  { id: "gulf-view", label: "Gulf view" },
  { id: "sleeper-sofa", label: "Sleeper sofa" },
  { id: "dishwasher", label: "Dishwasher" },
  { id: "breakfast", label: "Free breakfast" },
];

const YMD_TO_DAY: Record<string, string> = {
  "2026-12-25": "fri",
  "2026-12-26": "sat",
  "2026-12-27": "sun",
  "2026-12-28": "mon",
  "2026-12-29": "tue",
};

const EXPENSE_STATUSES: ExpenseStatus[] = ["Estimate", "Planned", "Pending", "Paid"];
const PHASE_LABELS: Record<"all" | ChecklistPhase, string> = {
  all: "All",
  "pre-trip": "Pre-trip",
  nola: "New Orleans",
  transfer: "Transfer",
  pensacola: "Pensacola",
  checkout: "Checkout",
};

function chicagoYmd(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Chicago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

function dayDiff(fromYmd: string, toYmd: string): number {
  const [fy, fm, fd] = fromYmd.split("-").map(Number);
  const [ty, tm, td] = toYmd.split("-").map(Number);
  const a = Date.UTC(fy, fm - 1, fd);
  const b = Date.UTC(ty, tm - 1, td);
  return Math.round((b - a) / 86400000);
}

function countdownText(startDate: string, endDate: string, todayYmd: string): string {
  const untilStart = dayDiff(todayYmd, startDate);
  if (untilStart > 1) return `${untilStart} days until check-in`;
  if (untilStart === 1) return "Check-in is tomorrow";
  const sinceStart = dayDiff(startDate, todayYmd);
  const untilEnd = dayDiff(todayYmd, endDate);
  if (untilEnd >= 0) return `Day ${sinceStart + 1} of 5 · trip underway`;
  return `Completed ${Math.abs(untilEnd)} day${Math.abs(untilEnd) === 1 ? "" : "s"} ago`;
}

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore storage quota / private mode */
  }
}

function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

function parseMoney(raw: string): number {
  const cleaned = raw.replace(/[^0-9.]/g, "");
  const n = Number.parseFloat(cleaned);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function telHref(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) return `tel:${digits}`;
  return `tel:+1${digits.replace(/^1/, "")}`;
}

function mapsDirUrl(from: string, to: string): string {
  return `https://www.google.com/maps/dir/${encodeURIComponent(from)}/${encodeURIComponent(to)}`;
}

function roomMatchesFilter(room: HotelRoom, filter: RoomFilterKey): boolean {
  switch (filter) {
    case "all":
      return true;
    case "stovetop":
      return room.hasStovetop;
    case "balcony":
      return room.hasBalcony;
    case "courtyard":
      return room.hasCourtyardView;
    case "pool-view":
      return room.hasPoolView;
    case "gulf-view":
      return room.hasGulfView;
    case "sleeper-sofa":
      return room.hasSleeperSofa;
    case "dishwasher":
      return room.hasDishwasher;
    case "breakfast":
      return room.hasBreakfast;
  }
}

function StatusPill({ status }: { status: FeatureStatus }) {
  const cls =
    status === "Included"
      ? "is-inc"
      : status === "Paid"
        ? "is-paid"
        : status === "Not included"
          ? "is-no"
          : status === "Seasonal"
            ? "is-season"
            : "is-tbd";
  return <span className={`xd-status ${cls}`}>{status}</span>;
}

function CopyAddressButton({ address }: { address: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button type="button" className="xd-btn xd-btn-ghost" onClick={handleCopy}>
      {copied ? <ClipboardCheck aria-hidden="true" /> : <Copy aria-hidden="true" />}
      {copied ? "Copied" : "Copy address"}
    </button>
  );
}

function SourcePills({ links }: { links: SourceLink[] }) {
  if (!links.length) return null;
  return (
    <ul className="xd-sources">
      {links.map((link) => (
        <li key={`${link.href}:${link.label}`}>
          <a href={link.href} target="_blank" rel="noopener noreferrer">
            {link.label}
            <ExternalLink aria-hidden="true" />
          </a>
        </li>
      ))}
    </ul>
  );
}

function PhotoFrame({
  photo,
  caption,
  aspect = "wide",
}: {
  photo?: PlacePhoto;
  caption?: string;
  aspect?: "wide" | "hero";
}) {
  if (!photo) return null;
  return (
    <figure className={`xd-photo xd-photo-${aspect}`}>
      <div className="xd-photo-box">
        <Image
          src={`${BASE_PATH}${photo.src}`}
          alt={photo.alt}
          fill
          sizes={aspect === "hero" ? "(max-width: 760px) 100vw, 560px" : "(max-width: 760px) 100vw, 480px"}
          unoptimized
        />
      </div>
      <figcaption className="xd-photo-cap">
        {caption ? <strong>{caption} </strong> : null}
        <span>
          Photo: {photo.credit} ({photo.license},{" "}
          <a href={photo.commonsHref} target="_blank" rel="noopener noreferrer">
            Wikimedia Commons
          </a>
          ).
        </span>
      </figcaption>
    </figure>
  );
}

function ItinerarySheet({
  item,
  photo,
  onClose,
}: {
  item: ItineraryItem;
  photo?: PlacePhoto;
  onClose: () => void;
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

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div
        className="sheet xd-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="xd-sheet-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="sheet-close" onClick={onClose} aria-label="Close details">
          <X aria-hidden="true" />
        </button>
        {photo ? <PhotoFrame photo={photo} /> : null}
        <div className="sheet-kicker">
          <span className={`kind-tag kind-${item.kind}`}>{item.kind}</span>
          <span>{formatRange(item)}</span>
          {item.optional ? <span className="optional-flag">Optional</span> : null}
        </div>
        <h2 id="xd-sheet-title">{item.title}</h2>
        {item.unverified ? (
          <div className="badge-unverified">
            UNVERIFIED
            {item.unverifiedReason ? <span className="badge-reason">{item.unverifiedReason}</span> : null}
          </div>
        ) : null}
        {item.address ? <p className="muted">{item.address}</p> : null}
        {item.hoursNote ? <p className="window-note">{item.hoursNote}</p> : null}
        {item.windowNote ? <p className="window-note">{item.windowNote}</p> : null}
        <p>{item.body}</p>
        {item.callToConfirm ? <p className="call-line">{item.callToConfirm}</p> : null}
        {item.options?.length ? (
          <div className="option-list">
            {item.options.map((opt) => (
              <article key={opt.id} className="option-card">
                <h3>{opt.title}</h3>
                <p className="muted">{opt.time}</p>
                {opt.unverified ? (
                  <div className="badge-unverified">
                    UNVERIFIED
                    {opt.unverifiedReason ? <span className="badge-reason">{opt.unverifiedReason}</span> : null}
                  </div>
                ) : null}
                {opt.hoursNote ? <p className="window-note">{opt.hoursNote}</p> : null}
                <p>{opt.body}</p>
                <SourcePills links={opt.sources} />
              </article>
            ))}
          </div>
        ) : null}
        <div className="xd-sheet-sources">
          <SourcePills links={item.sources} />
        </div>
      </div>
    </div>
  );
}

function RoomAccordionCard({
  room,
  defaultOpen,
}: {
  room: HotelRoom;
  defaultOpen?: boolean;
}) {
  return (
    <details className={`xd-room-card xd-theme-${room.stopId}`} open={defaultOpen}>
      <summary className="xd-room-summary">
        <div>
          <span className="xd-room-tag">Room {room.roomNumber}</span>
          <h4>{room.nameAsBooked}</h4>
          <p>{room.regularBeds} · {room.view}</p>
        </div>
        <ChevronDown className="xd-chevron" aria-hidden="true" />
      </summary>
      <div className="xd-room-body">
        <div className="xd-room-facts">
          <div><span>Public category</span><strong>{room.publicCategoryName}</strong></div>
          <div><span>Layout</span><strong>{room.layout}</strong></div>
          <div><span>Regular beds</span><strong>{room.regularBeds}</strong></div>
          <div><span>Sleeper sofa</span><strong>{room.sofaBed}</strong></div>
          <div><span>View</span><strong>{room.view}</strong></div>
          <div><span>Balcony / patio</span><strong>{room.balcony}</strong></div>
          <div><span>Approx. size</span><strong>{room.approxSize}</strong></div>
          <div><span>Public max / Registered</span><strong>{room.publicMaxOccupancy} · {room.registeredOccupancy}</strong></div>
          <div><span>Suggested split</span><strong>{room.suggestedOccupancy}</strong></div>
        </div>

        <p className="xd-sofa-note">{room.sofaNote}</p>

        <h5>Kitchen &amp; room amenities</h5>
        <ul className="xd-appliance-list">
          {room.appliances.map((app) => (
            <li key={app.label}>
              <div>
                <strong>{app.label}</strong>
                <span>{app.detail}</span>
              </div>
              <StatusPill status={app.status} />
            </li>
          ))}
        </ul>

        <div className="xd-prov-grid">
          <div className="xd-prov-box">
            <h6>From reservation details</h6>
            <ul>{room.reservationNotes.map((n) => <li key={n}>{n}</li>)}</ul>
          </div>
          <div className="xd-prov-box">
            <h6>From public hotel listings</h6>
            <ul>{room.publicNotes.map((n) => <li key={n}>{n}</li>)}</ul>
          </div>
        </div>

        <SourcePills links={room.sources} />
      </div>
    </details>
  );
}

function HotelSection({
  stop,
  photo,
}: {
  stop: HotelStop;
  photo?: PlacePhoto;
}) {
  return (
    <section id={`hotel-${stop.id}`} className={`xd-hotel-panel xd-theme-${stop.id}`}>
      <div className="xd-hotel-hero">
        <PhotoFrame photo={photo} caption={stop.photoDisclaimer} aspect="wide" />
        <div className="xd-hotel-head">
          <span className="xd-stop-chip">{stop.label} · {stop.propertyCode}</span>
          <h2>{stop.propertyName}</h2>
          <p className="xd-hotel-dates">{stop.dateRange} · {stop.nights} nights · {stop.roomCount} rooms</p>
          <p className="xd-muted">{stop.description}</p>

          <dl className="xd-kv">
            <div><dt>Address</dt><dd>{stop.address}</dd></div>
            <div><dt>Check-in</dt><dd>{stop.checkInDisplay}</dd></div>
            <div><dt>Check-out</dt><dd>{stop.checkOutDisplay}</dd></div>
            <div><dt>Parking</dt><dd>{stop.parkingType} — {stop.parkingRateLabel}</dd></div>
            <div><dt>Breakfast</dt><dd>{stop.breakfastHours}</dd></div>
          </dl>

          <div className="xd-action-row">
            <a className="xd-btn xd-btn-primary" href={stop.bookingUrl} target="_blank" rel="noopener noreferrer">
              Official Hilton page <ExternalLink aria-hidden="true" />
            </a>
            <a className="xd-btn xd-btn-ghost" href={stop.roomsUrl} target="_blank" rel="noopener noreferrer">
              Official rooms <ExternalLink aria-hidden="true" />
            </a>
            <CopyAddressButton address={stop.address} />
            <a className="xd-btn xd-btn-ghost" href={telHref(stop.phone)}>
              <Phone aria-hidden="true" /> {stop.phone}
            </a>
            <a className="xd-btn xd-btn-ghost" href={`mailto:${stop.email}`}>
              <Mail aria-hidden="true" /> Email front desk
            </a>
          </div>
        </div>
      </div>

      <div className="xd-two-col">
        <div className="xd-card">
          <h3>Included with stay</h3>
          <ul className="xd-clean-list">
            {stop.includedItems.map((line) => (
              <li key={line}><Check aria-hidden="true" /> {line}</li>
            ))}
          </ul>
        </div>
        <div className="xd-card">
          <h3>Paid separately / not included</h3>
          <ul className="xd-clean-list is-paid">
            {stop.paidItems.map((line) => (
              <li key={line}><Wallet aria-hidden="true" /> {line}</li>
            ))}
          </ul>
        </div>
      </div>

      {stop.notBookedCallout ? (
        <div className="xd-callout is-warn">
          <strong>{stop.notBookedCallout.title}</strong>
          <p>{stop.notBookedCallout.body}</p>
          <a href={stop.notBookedCallout.source.href} target="_blank" rel="noopener noreferrer">
            {stop.notBookedCallout.source.label} <ExternalLink aria-hidden="true" />
          </a>
        </div>
      ) : null}

      <div className="xd-subhead">
        <h3>Booked rooms ({stop.roomCount})</h3>
        <p className="xd-muted">Expand each card to review bed layout, appliances, and public vs. reservation details.</p>
      </div>
      <div className="xd-room-stack">
        {stop.rooms.map((room) => (
          <RoomAccordionCard key={room.id} room={room} defaultOpen />
        ))}
      </div>

      <div className="xd-subhead">
        <h3>Important to know</h3>
      </div>
      <div className="xd-alert-grid">
        {stop.importantToKnow.map((item) => (
          <article key={item.title} className={`xd-callout ${item.tone === "warn" ? "is-warn" : "is-info"}`}>
            <strong>{item.title}</strong>
            <p>{item.body}</p>
          </article>
        ))}
      </div>

      <div className="xd-card xd-mt">
        <h3>Sources for {stop.city}</h3>
        <SourcePills links={stop.sources} />
      </div>
    </section>
  );
}

export default function ChristmasDashboard({ data }: { data: ChristmasTripData }) {
  const { meta, stops, photos } = data;
  const photoMap = useMemo(
    () => Object.fromEntries(photos.map((p) => [p.id, p])),
    [photos],
  );
  const allRooms = useMemo(() => stops.flatMap((s) => s.rooms), [stops]);

  const [tab, setTab] = useState<DashTab>("overview");
  const [hotelFocus, setHotelFocus] = useState<StopId>("nola");
  const [todayYmd, setTodayYmd] = useState<string>("");
  const [dayId, setDayId] = useState<string>(data.days[0]?.id ?? "fri");
  const [phone, setPhone] = useState(true);
  const [span, setSpan] = useState<ScheduleSpan>("week");
  const [openItem, setOpenItem] = useState<ItineraryItem | null>(null);
  const [roomFilter, setRoomFilter] = useState<RoomFilterKey>("all");
  const [foodArea, setFoodArea] = useState<"all" | FoodArea>("all");
  const [ckPhase, setCkPhase] = useState<"all" | ChecklistPhase>("all");
  const [newCkText, setNewCkText] = useState("");
  const [newCkPhase, setNewCkPhase] = useState<ChecklistPhase>("pre-trip");
  const [newExpDesc, setNewExpDesc] = useState("");
  const [newExpCat, setNewExpCat] = useState("Dining & Snacks");

  const [sleepMap, setSleepMap] = useState<Record<string, string>>({});
  const [groceryChecked, setGroceryChecked] = useState<Record<string, boolean>>({});
  const [routeState, setRouteState] = useState<SavedRouteState>({ origin: "", returnDest: "" });
  const [expenseState, setExpenseState] = useState<SavedExpenseState>(() => ({
    vehicles: 1,
    splitByTravelers: false,
    items: data.expensesSeed,
  }));
  const [ckState, setCkState] = useState<SavedChecklistState>({ checked: {}, custom: [] });
  const [notesText, setNotesText] = useState("");

  useEffect(() => {
    const nowYmd = chicagoYmd();
    const mappedDay = YMD_TO_DAY[nowYmd];
    const mq = window.matchMedia("(max-width: 759px)");

    queueMicrotask(() => {
      setTodayYmd(nowYmd);
      if (mappedDay) {
        setDayId(mappedDay);
        setSpan("day");
      }
      setPhone(mq.matches);
      try {
        const storedSpan = window.sessionStorage.getItem(SPAN_KEY);
        if (storedSpan === "day" || storedSpan === "week") setSpan(storedSpan);
      } catch {
        /* ignore */
      }
      setSleepMap(readStorage<Record<string, string>>(SLEEP_KEY, {}));
      setGroceryChecked(readStorage<Record<string, boolean>>(GROCERY_KEY, {}));
      setRouteState(readStorage<SavedRouteState>(ROUTE_KEY, { origin: "", returnDest: "" }));
      setExpenseState(
        readStorage<SavedExpenseState>(EXPENSE_KEY, {
          vehicles: 1,
          splitByTravelers: false,
          items: data.expensesSeed,
        }),
      );
      setCkState(readStorage<SavedChecklistState>(CHECKLIST_KEY, { checked: {}, custom: [] }));
      setNotesText(readStorage<string>(NOTES_KEY, ""));
    });

    const syncMq = () => setPhone(mq.matches);
    mq.addEventListener("change", syncMq);
    return () => mq.removeEventListener("change", syncMq);
  }, [data.expensesSeed]);

  const chooseSpan = (next: ScheduleSpan) => {
    setSpan(next);
    try {
      window.sessionStorage.setItem(SPAN_KEY, next);
    } catch {
      /* ignore */
    }
  };

  const lockSession = () => {
    try {
      window.sessionStorage.removeItem(ACCESS_KEY);
    } catch {
      /* ignore */
    }
    window.location.reload();
  };

  const jumpToHotel = (stopId: StopId) => {
    setHotelFocus(stopId);
    setTab("hotels");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const jumpToDay = (id: string) => {
    setDayId(id);
    setTab("itinerary");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const updateSleepSlot = (key: string, val: string) => {
    const next = { ...sleepMap, [key]: val };
    setSleepMap(next);
    writeStorage(SLEEP_KEY, next);
  };

  const toggleGrocery = (key: string) => {
    const next = { ...groceryChecked, [key]: !groceryChecked[key] };
    setGroceryChecked(next);
    writeStorage(GROCERY_KEY, next);
  };

  const updateRoute = (patch: Partial<SavedRouteState>) => {
    const next = { ...routeState, ...patch };
    setRouteState(next);
    writeStorage(ROUTE_KEY, next);
  };

  const updateVehicles = (count: number) => {
    const nextItems = expenseState.items.map((item) => {
      if (item.parkingRole === "nola") {
        return { ...item, estimatedAmount: String(130 * count) };
      }
      if (item.parkingRole === "pensacola") {
        return { ...item, estimatedAmount: String(30 * count) };
      }
      return item;
    });
    const next: SavedExpenseState = { ...expenseState, vehicles: count, items: nextItems };
    setExpenseState(next);
    writeStorage(EXPENSE_KEY, next);
  };

  const updateExpenseItem = (id: string, patch: Partial<ExpenseTemplate>) => {
    const next: SavedExpenseState = {
      ...expenseState,
      items: expenseState.items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    };
    setExpenseState(next);
    writeStorage(EXPENSE_KEY, next);
  };

  const addCustomExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const desc = newExpDesc.trim();
    if (!desc) return;
    const item: ExpenseTemplate = {
      id: `ex-custom-${Date.now()}`,
      category: newExpCat,
      description: desc,
      estimatedAmount: "",
      actualAmount: "",
      status: "Planned",
      date: "",
    };
    const next: SavedExpenseState = { ...expenseState, items: [...expenseState.items, item] };
    setExpenseState(next);
    writeStorage(EXPENSE_KEY, next);
    setNewExpDesc("");
  };

  const removeCustomExpense = (id: string) => {
    const next: SavedExpenseState = {
      ...expenseState,
      items: expenseState.items.filter((i) => i.id !== id),
    };
    setExpenseState(next);
    writeStorage(EXPENSE_KEY, next);
  };

  const resetExpenses = () => {
    const next: SavedExpenseState = {
      vehicles: 1,
      splitByTravelers: false,
      items: data.expensesSeed,
    };
    setExpenseState(next);
    writeStorage(EXPENSE_KEY, next);
  };

  const toggleSplit = () => {
    const next: SavedExpenseState = {
      ...expenseState,
      splitByTravelers: !expenseState.splitByTravelers,
    };
    setExpenseState(next);
    writeStorage(EXPENSE_KEY, next);
  };

  const allChecklistItems = useMemo(
    () => [...data.checklistSeed, ...ckState.custom],
    [data.checklistSeed, ckState.custom],
  );

  const toggleChecklist = (id: string) => {
    const next: SavedChecklistState = {
      ...ckState,
      checked: { ...ckState.checked, [id]: !ckState.checked[id] },
    };
    setCkState(next);
    writeStorage(CHECKLIST_KEY, next);
  };

  const addChecklistItem = (e: React.FormEvent) => {
    e.preventDefault();
    const text = newCkText.trim();
    if (!text) return;
    const next: SavedChecklistState = {
      ...ckState,
      custom: [
        ...ckState.custom,
        { id: `ck-c-${Date.now()}`, text, phase: newCkPhase, dueLabel: "Custom" },
      ],
    };
    setCkState(next);
    writeStorage(CHECKLIST_KEY, next);
    setNewCkText("");
  };

  const removeCustomChecklist = (id: string) => {
    const nextChecked = { ...ckState.checked };
    delete nextChecked[id];
    const next: SavedChecklistState = {
      checked: nextChecked,
      custom: ckState.custom.filter((c) => c.id !== id),
    };
    setCkState(next);
    writeStorage(CHECKLIST_KEY, next);
  };

  const resetChecklist = () => {
    const next: SavedChecklistState = { checked: {}, custom: [] };
    setCkState(next);
    writeStorage(CHECKLIST_KEY, next);
  };

  const updateNotes = (val: string) => {
    setNotesText(val);
    writeStorage(NOTES_KEY, val);
  };

  const expenseTotals = useMemo(() => {
    let est = 0;
    let act = 0;
    let paid = 0;
    let outstanding = 0;
    for (const item of expenseState.items) {
      const eVal = parseMoney(item.estimatedAmount);
      const aVal = parseMoney(item.actualAmount);
      est += eVal;
      act += aVal;
      const basis = aVal > 0 ? aVal : eVal;
      if (item.status === "Paid") paid += basis;
      else outstanding += basis;
    }
    return { est, act, paid, outstanding };
  }, [expenseState.items]);

  const completedChecklistCount = allChecklistItems.filter((i) => ckState.checked[i.id]).length;
  const activeDay = data.days.find((d) => d.id === dayId) ?? data.days[0];
  const scheduleMode: ScheduleSpan = phone ? "day" : span;
  const activeStop = stops.find((s) => s.id === hotelFocus) ?? stops[0];

  const filteredRooms = useMemo(
    () => allRooms.filter((r) => roomMatchesFilter(r, roomFilter)),
    [allRooms, roomFilter],
  );

  const filteredFood = useMemo(
    () => (foodArea === "all" ? data.foodSpots : data.foodSpots.filter((f) => f.area === foodArea)),
    [data.foodSpots, foodArea],
  );

  const filteredChecklist = useMemo(
    () => (ckPhase === "all" ? allChecklistItems : allChecklistItems.filter((c) => c.phase === ckPhase)),
    [allChecklistItems, ckPhase],
  );

  return (
    <div className="xd-shell">
      <a className="skip-link" href="#xd-main">
        Skip to trip content
      </a>

      <header className="xd-header">
        <div className="xd-header-top">
          <div className="xd-brand">
            <span className="xd-brand-mark" aria-hidden="true">
              <Sparkles />
            </span>
            <div>
              <strong>{meta.title}</strong>
              <span>{meta.dateRange} · Central Time</span>
            </div>
          </div>
          <div className="xd-header-right">
            {todayYmd ? (
              <span className="xd-countdown">
                <CalendarDays aria-hidden="true" />
                {countdownText(meta.startDate, meta.endDate, todayYmd)}
              </span>
            ) : null}
            <button type="button" className="xd-lock-btn" onClick={lockSession} title="Lock roadbook">
              <Lock aria-hidden="true" />
              <span>Lock</span>
            </button>
          </div>
        </div>

        <nav className="xd-nav" aria-label="Trip sections">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              className={tab === item.id ? "is-active" : ""}
              onClick={() => setTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {tab === "itinerary" ? (
          <div className="xd-subnav">
            <div className="day-switcher xd-day-switcher" role="tablist" aria-label="Day" style={{ ["--day-count" as string]: String(data.days.length) }}>
              {data.days.map((day) => (
                <button
                  key={day.id}
                  type="button"
                  role="tab"
                  aria-selected={day.id === dayId}
                  className={day.id === dayId ? "is-active" : ""}
                  onClick={() => setDayId(day.id)}
                >
                  {day.weekday}
                  <span>{day.short.replace(/^[A-Za-z]+ /, "")}</span>
                </button>
              ))}
            </div>
            {phone ? null : (
              <div className="span-toggle" role="group" aria-label="Schedule span">
                <button
                  type="button"
                  aria-pressed={span === "day"}
                  className={span === "day" ? "is-active" : ""}
                  onClick={() => chooseSpan("day")}
                >
                  Day
                </button>
                <button
                  type="button"
                  aria-pressed={span === "week"}
                  className={span === "week" ? "is-active" : ""}
                  onClick={() => chooseSpan("week")}
                >
                  5 days
                </button>
              </div>
            )}
          </div>
        ) : null}
      </header>

      <main id="xd-main" className="xd-main">
        {/* ================= 1. OVERVIEW ================= */}
        {tab === "overview" ? (
          <div className="xd-stack">
            <section className="xd-hero">
              <div className="xd-hero-copy">
                <span className="xd-eyebrow">New Orleans, LA + Pensacola Beach, FL</span>
                <h1>{meta.title}</h1>
                <p className="xd-subtitle">{meta.subtitle}</p>
                <p className="xd-hero-desc">{meta.description}</p>
                <div className="xd-action-row">
                  <button type="button" className="xd-btn xd-btn-primary" onClick={() => setTab("itinerary")}>
                    <CalendarDays aria-hidden="true" /> Open daily itinerary
                  </button>
                  <button type="button" className="xd-btn xd-btn-ghost" onClick={() => setTab("rooms")}>
                    <BedDouble aria-hidden="true" /> Compare all 4 rooms
                  </button>
                </div>
                <p className="xd-checked-stamp">Last hotel &amp; research check: {meta.lastChecked} · {meta.timeZoneNote}</p>
              </div>
              <div className="xd-hero-pair">
                <PhotoFrame photo={photoMap["jackson-square"]} caption="New Orleans · French Quarter." aspect="hero" />
                <PhotoFrame photo={photoMap["pensacola-pier"]} caption="Pensacola Beach · Gulf Pier." aspect="hero" />
              </div>
            </section>

            <section className="xd-kpi-row" aria-label="Trip summary numbers">
              <div className="xd-kpi"><strong>{meta.travelerCount}</strong><span>Travelers</span></div>
              <div className="xd-kpi"><strong>{meta.stopCount}</strong><span>Destinations</span></div>
              <div className="xd-kpi"><strong>{meta.nightCount}</strong><span>Nights (5 days)</span></div>
              <div className="xd-kpi"><strong>{meta.roomsPerStop}</strong><span>Rooms / stop ({meta.totalRoomNights} rm-nts)</span></div>
              <div className="xd-kpi"><strong>$160</strong><span>Est. parking (1 car)</span></div>
            </section>

            <section className="xd-diff-banner">
              <Flame aria-hidden="true" />
              <div>
                <h2>{meta.keyDifferenceTitle}</h2>
                <p>{meta.keyDifferenceBody}</p>
              </div>
            </section>

            <section className="xd-two-col" aria-label="Destinations">
              {stops.map((stop) => (
                <article key={stop.id} className={`xd-dest-card xd-theme-${stop.id}`}>
                  <div className="xd-dest-top">
                    <span className="xd-stop-chip">{stop.label}</span>
                    <span className="xd-code">{stop.propertyCode}</span>
                  </div>
                  <h2>{stop.propertyName}</h2>
                  <p className="xd-hotel-dates">{stop.dateRange} · In 4:00 PM / Out 11:00 AM CT</p>
                  <p>{stop.summary}</p>
                  <ul className="xd-dest-rooms">
                    {stop.rooms.map((room) => (
                      <li key={room.id}>
                        <strong>{room.nameAsBooked}</strong>
                        <span>{room.regularBeds} · {room.hasStovetop ? "2-burner kitchen" : "No stovetop"}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="xd-action-row">
                    <button type="button" className="xd-btn xd-btn-primary" onClick={() => jumpToHotel(stop.id)}>
                      <Building2 aria-hidden="true" /> View hotel
                    </button>
                    <a className="xd-btn xd-btn-ghost" href={stop.bookingUrl} target="_blank" rel="noopener noreferrer">
                      Hilton <ExternalLink aria-hidden="true" />
                    </a>
                    <a className="xd-btn xd-btn-ghost" href={telHref(stop.phone)}>
                      <Phone aria-hidden="true" /> Call
                    </a>
                  </div>
                </article>
              ))}
            </section>

            <section className="xd-card">
              <div className="xd-card-head">
                <div>
                  <h2>5-day trip timeline</h2>
                  <p className="xd-muted">Click any day to open its full time-grid schedule.</p>
                </div>
                <span className="xd-pill"><Waves aria-hidden="true" /> Dec 27 transfer day</span>
              </div>
              <ol className="xd-timeline">
                {data.overviewTimeline.map((row) => (
                  <li key={row.dayId} className={`xd-tl-item is-${row.stop}`}>
                    <button type="button" onClick={() => jumpToDay(row.dayId)}>
                      <div className="xd-tl-date">
                        <strong>{row.dateLabel}</strong>
                        <span>{row.weekday}</span>
                      </div>
                      <div className="xd-tl-copy">
                        <h3>{row.title}</h3>
                        <p>{row.summary}</p>
                        <div className="xd-tag-row">
                          {row.badges.map((b) => <span key={b} className="xd-mini-tag">{b}</span>)}
                        </div>
                      </div>
                    </button>
                  </li>
                ))}
              </ol>
            </section>

            <section className="xd-two-col">
              <article className="xd-card">
                <h2><Sparkles aria-hidden="true" /> Weather snapshot (NWS)</h2>
                <p className="xd-muted">{data.weather.updated}</p>
                <p>{data.weather.takeaway}</p>
                <SourcePills links={[data.weather.nolaSource, data.weather.pensacolaSource]} />
              </article>
              <article className="xd-card">
                <h2><Coffee aria-hidden="true" /> Breakfast &amp; dietary note</h2>
                <p>{meta.breakfastOpportunitySummary}</p>
                <p className="xd-muted"><strong>{data.diet.title}:</strong> {data.diet.eggFreeNote}</p>
                <button type="button" className="xd-btn xd-btn-ghost xd-mt-sm" onClick={() => setTab("food")}>
                  <Utensils aria-hidden="true" /> Open Food &amp; Cooking
                </button>
              </article>
            </section>
          </div>
        ) : null}

        {/* ================= 2. ITINERARY ================= */}
        {tab === "itinerary" ? (
          <div className="xd-stack">
            <div className="xd-card xd-tight">
              {scheduleMode === "day" && activeDay ? (
                <p className="xd-day-wx">
                  <strong>{activeDay.date}:</strong> {activeDay.weather.sky}, {activeDay.weather.high}
                  {activeDay.weather.low ? ` / ${activeDay.weather.low}` : ""} — {activeDay.title}
                </p>
              ) : (
                <ul className="wx-inline">
                  {data.weather.days.map((d) => (
                    <li key={d.id}>
                      <strong>{d.label}</strong> {d.sky} {d.high}{d.low ? ` / ${d.low}` : ""}
                    </li>
                  ))}
                </ul>
              )}
              <CalendarLegend />
            </div>

            <CalendarGrid
              days={data.days}
              activeDayId={dayId}
              mode={scheduleMode}
              rich={scheduleMode === "day" && !phone}
              onSelectDay={setDayId}
              onOpen={(item, id) => {
                setDayId(id);
                setOpenItem(item);
              }}
            />

            <details className="fold xd-fold" open>
              <summary>Weather, holiday closures &amp; important alerts</summary>
              <div className="xd-alert-grid xd-mt-sm">
                {data.calendarAlerts.map((al) => (
                  <article key={al.id} className={`xd-callout ${al.tone === "warn" ? "is-warn" : "is-info"}`}>
                    <strong>{al.title}</strong>
                    <p>{al.body}</p>
                    <SourcePills links={al.sources} />
                  </article>
                ))}
              </div>
              <h3 className="xd-mt">Key dated events (Dec 25–29 + nearby context)</h3>
              <div className="xd-grid-3">
                {data.events.map((ev) => (
                  <article key={ev.id} className="xd-mini-card">
                    <span className="xd-event-when">{ev.when}</span>
                    <h4>{ev.title}</h4>
                    <p className="xd-muted">{ev.where}</p>
                    <p>{ev.detail}</p>
                    <SourcePills links={ev.sources} />
                  </article>
                ))}
              </div>
            </details>
          </div>
        ) : null}

        {/* ================= 3. HOTELS ================= */}
        {tab === "hotels" ? (
          <div className="xd-stack">
            <div className="xd-hotel-switch" role="tablist" aria-label="Choose hotel stop">
              {stops.map((stop) => (
                <button
                  key={stop.id}
                  type="button"
                  role="tab"
                  aria-selected={hotelFocus === stop.id}
                  className={`xd-hotel-tab xd-theme-${stop.id} ${hotelFocus === stop.id ? "is-active" : ""}`}
                  onClick={() => setHotelFocus(stop.id)}
                >
                  <strong>{stop.label}</strong>
                  <span>{stop.propertyName} · {stop.dateRange}</span>
                </button>
              ))}
            </div>
            <HotelSection stop={activeStop} photo={photoMap[activeStop.heroPhotoId]} />
          </div>
        ) : null}

        {/* ================= 4. ROOMS & AMENITIES ================= */}
        {tab === "rooms" ? (
          <div className="xd-stack">
            <section className="xd-card">
              <h1>Rooms &amp; Amenities Comparison</h1>
              <p className="xd-muted">
                Filter all four booked rooms by feature. Explicit labels distinguish what is Included, Paid, Not included, Not confirmed, or Seasonal.
              </p>
              <div className="xd-chip-row" role="group" aria-label="Filter rooms by feature">
                {ROOM_FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    aria-pressed={roomFilter === f.id}
                    className={`xd-chip ${roomFilter === f.id ? "is-active" : ""}`}
                    onClick={() => setRoomFilter(f.id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </section>

            <section className="xd-room-compare-grid">
              {filteredRooms.length ? (
                filteredRooms.map((room) => (
                  <article key={room.id} className={`xd-card xd-theme-${room.stopId} xd-cmp-card`}>
                    <div className="xd-dest-top">
                      <span className="xd-stop-chip">{room.shortLabel}</span>
                      <StatusPill status={room.hasStovetop ? "Included" : "Not included"} />
                    </div>
                    <h3>{room.nameAsBooked}</h3>
                    <p className="xd-muted">{room.kitchenSummary}</p>
                    <dl className="xd-mini-dl">
                      <div><dt>Regular beds</dt><dd>{room.regularBeds}</dd></div>
                      <div><dt>Sleeper sofa</dt><dd>{room.sofaBed}</dd></div>
                      <div><dt>Public max occ.</dt><dd>{room.publicMaxOccupancy}</dd></div>
                      <div><dt>View</dt><dd>{room.view}</dd></div>
                      <div><dt>Balcony / patio</dt><dd>{room.balcony}</dd></div>
                      <div><dt>Stovetop</dt><dd><StatusPill status={room.hasStovetop ? "Included" : "Not included"} /></dd></div>
                      <div><dt>Dishwasher</dt><dd><StatusPill status={room.hasDishwasher ? "Included" : "Not included"} /></dd></div>
                      <div><dt>Hot breakfast</dt><dd><StatusPill status="Included" /></dd></div>
                    </dl>
                  </article>
                ))
              ) : (
                <p className="xd-card xd-muted">No rooms match that filter.</p>
              )}
            </section>

            <section className="xd-card">
              <h2>Property side-by-side comparison</h2>
              <div className="xd-table-wrap">
                <table className="xd-table">
                  <thead>
                    <tr>
                      <th>Feature</th>
                      <th>New Orleans · Homewood Suites</th>
                      <th>Pensacola Beach · Hampton Inn</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.comparisonRows.map((row) => (
                      <tr key={row.feature} className={row.highlight ? "is-highlight" : ""}>
                        <th>{row.feature}</th>
                        <td>{row.nola}</td>
                        <td>{row.pensacola}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="xd-card">
              <h2>Optional sleeping-plan scratchpad</h2>
              <p className="xd-muted">
                Defaults to Unassigned so no personal names are committed to the repo. Entries save only in this browser.
              </p>
              <div className="xd-two-col">
                {allRooms.map((room) => (
                  <div key={room.id} className={`xd-sleep-box xd-theme-${room.stopId}`}>
                    <h4>{room.shortLabel} · {room.nameAsBooked}</h4>
                    <p className="xd-muted">{room.suggestedOccupancy}</p>
                    <div className="xd-sleep-slots">
                      {room.sleepingSlotLabels.map((slotLabel, idx) => {
                        const fieldKey = `${room.id}:${idx}`;
                        return (
                          <label key={fieldKey} className="xd-field">
                            <span>{slotLabel}</span>
                            <input
                              type="text"
                              value={sleepMap[fieldKey] ?? ""}
                              onChange={(e) => updateSleepSlot(fieldKey, e.target.value)}
                              placeholder="Unassigned"
                            />
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        ) : null}

        {/* ================= 5. FOOD & COOKING ================= */}
        {tab === "food" ? (
          <div className="xd-stack">
            <section className="xd-callout is-warn">
              <strong><Utensils aria-hidden="true" /> {data.diet.title}</strong>
              <p>{data.diet.summary}</p>
              <p>{data.diet.eggFreeNote}</p>
              <p>{data.diet.coconutNote}</p>
              <SourcePills links={data.diet.sources} />
            </section>

            <section className="xd-card">
              <h2>Complimentary breakfasts ({meta.breakfastOpportunitySummary})</h2>
              <div className="xd-two-col">
                {stops.map((stop) => (
                  <div key={stop.id} className={`xd-prov-box xd-theme-${stop.id}`}>
                    <h3>{stop.city} · {stop.propertyName.replace(" by Hilton", "")}</h3>
                    <p><strong>{stop.breakfastHours}</strong></p>
                    <ul>
                      {stop.breakfastMornings.map((m) => <li key={m}>{m}</li>)}
                      {stop.breakfastNotes.map((n) => <li key={n}>{n}</li>)}
                    </ul>
                  </div>
                ))}
              </div>
            </section>

            <section className="xd-two-col">
              <article className="xd-card xd-theme-nola">
                <span className="xd-stop-chip">New Orleans · 2-burner kitchens</span>
                <h2>Studio cooking grocery list</h2>
                <p className="xd-muted">Rouses Market, Whole Foods &amp; Trader Joe’s are closed Christmas Day — shop before arriving or on Sat Dec 26.</p>
                {data.nolaGroceryList.map((group) => (
                  <div key={group.group} className="xd-grocery-group">
                    <h4>{group.group}</h4>
                    {group.items.map((item) => {
                      const k = `nola:${item}`;
                      return (
                        <label key={k} className={`xd-check-line ${groceryChecked[k] ? "is-done" : ""}`}>
                          <input type="checkbox" checked={Boolean(groceryChecked[k])} onChange={() => toggleGrocery(k)} />
                          <span>{item}</span>
                        </label>
                      );
                    })}
                  </div>
                ))}
                <h4 className="xd-mt">Easy 2-burner meal ideas</h4>
                <ul className="xd-clean-list">
                  {data.nolaMealIdeas.map((m) => (
                    <li key={m.title}>
                      <Flame aria-hidden="true" />
                      <div><strong>{m.title}:</strong> {m.detail}</div>
                    </li>
                  ))}
                </ul>
              </article>

              <article className="xd-card xd-theme-pensacola">
                <span className="xd-stop-chip">Pensacola Beach · Microwave + fridge only</span>
                <h2>No-stove food list</h2>
                <p className="xd-muted">Booked rooms have NO stovetop or oven. Plan microwave/ready-to-eat foods or dine out.</p>
                {data.pensacolaGroceryList.map((group) => (
                  <div key={group.group} className="xd-grocery-group">
                    <h4>{group.group}</h4>
                    {group.items.map((item) => {
                      const k = `pns:${item}`;
                      return (
                        <label key={k} className={`xd-check-line ${groceryChecked[k] ? "is-done" : ""}`}>
                          <input type="checkbox" checked={Boolean(groceryChecked[k])} onChange={() => toggleGrocery(k)} />
                          <span>{item}</span>
                        </label>
                      );
                    })}
                  </div>
                ))}
                <h4 className="xd-mt">Skip / watch out for</h4>
                <ul className="xd-warn-list">
                  {data.weakerFoodLines.map((line) => <li key={line}>{line}</li>)}
                </ul>
              </article>
            </section>

            <section className="xd-card">
              <div className="xd-card-head">
                <div>
                  <h2>Researched restaurants &amp; groceries</h2>
                  <p className="xd-muted">Always confirm holiday hours and egg-free ingredients directly before going.</p>
                </div>
              </div>
              <div className="xd-chip-row" role="group" aria-label="Filter food spots">
                {(
                  [
                    ["all", "All"],
                    ["nola", "New Orleans"],
                    ["en-route", "En route (I-10)"],
                    ["pensacola", "Pensacola"],
                    ["groceries", "Groceries"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={foodArea === id}
                    className={`xd-chip ${foodArea === id ? "is-active" : ""}`}
                    onClick={() => setFoodArea(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="xd-grid-2 xd-mt-sm">
                {filteredFood.map((spot) => (
                  <article key={spot.id} className="xd-food-card">
                    {spot.imageId ? <PhotoFrame photo={photoMap[spot.imageId]} /> : null}
                    <div className="xd-food-body">
                      <div className="xd-tag-row">
                        <span className={`xd-status ${spot.dietFit === "100% Vegan" || spot.dietFit === "Strong Veg" ? "is-inc" : spot.dietFit === "Grocery" ? "is-season" : "is-tbd"}`}>
                          {spot.dietFit}
                        </span>
                        <span className={`xd-status ${spot.holidayStatus === "Open (verify)" ? "is-inc" : "is-paid"}`}>
                          {spot.holidayStatus}
                        </span>
                      </div>
                      <h3>{spot.name}</h3>
                      <p className="xd-muted">{spot.kind} · {spot.address}</p>
                      <p className="xd-hours"><strong>{spot.hours}</strong></p>
                      {spot.phone ? (
                        <a className="xd-tel-inline" href={telHref(spot.phone)}>
                          <Phone aria-hidden="true" /> {spot.phone}
                        </a>
                      ) : null}
                      <p>{spot.blurb}</p>
                      <ul className="xd-bullet-sm">
                        {spot.items.map((it) => <li key={it}>{it}</li>)}
                      </ul>
                      <p className="xd-ask-line"><strong>Ask:</strong> {spot.ask.join(" · ")}</p>
                      <SourcePills links={spot.sources} />
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </div>
        ) : null}

        {/* ================= 6. ROUTE & MAP ================= */}
        {tab === "route" ? (
          <div className="xd-stack">
            <section className="xd-card">
              <h1>Route &amp; Map</h1>
              <p className="xd-muted">
                Start/return origins stay blank until you enter them (saved in this browser only — no home address is committed publicly).
              </p>
              <div className="xd-two-col">
                <label className="xd-field">
                  <span>Optional departure city / start point</span>
                  <input
                    type="text"
                    value={routeState.origin}
                    onChange={(e) => updateRoute({ origin: e.target.value })}
                    placeholder="e.g., Houston, TX"
                  />
                  {routeState.origin.trim() ? (
                    <a
                      className="xd-btn xd-btn-ghost xd-mt-xs"
                      href={mapsDirUrl(routeState.origin.trim(), stops[0].address)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Navigation aria-hidden="true" /> Directions to Homewood NOLA
                    </a>
                  ) : null}
                </label>
                <label className="xd-field">
                  <span>Optional return / onward destination</span>
                  <input
                    type="text"
                    value={routeState.returnDest}
                    onChange={(e) => updateRoute({ returnDest: e.target.value })}
                    placeholder="e.g., Atlanta, GA"
                  />
                  {routeState.returnDest.trim() ? (
                    <a
                      className="xd-btn xd-btn-ghost xd-mt-xs"
                      href={mapsDirUrl(stops[1].address, routeState.returnDest.trim())}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Navigation aria-hidden="true" /> Directions from Hampton PNS
                    </a>
                  ) : null}
                </label>
              </div>
            </section>

            <section className="xd-card xd-transfer-hero">
              <div>
                <span className="xd-stop-chip">{data.transfer.dateLabel}</span>
                <h2>Transfer Day: New Orleans → Pensacola Beach</h2>
                <p>
                  <strong>Checkout:</strong> {data.transfer.nolaCheckout} · <strong>Check-in:</strong> {data.transfer.pensacolaCheckIn} ({data.transfer.windowHours}-hour scheduling window)
                </p>
                <p><strong>OSRM no-traffic estimate ({data.transfer.osrmComputedDate}):</strong> {data.transfer.osrmSummary}</p>
                <div className="xd-action-row">
                  <a className="xd-btn xd-btn-primary" href={data.transfer.mapsRouteUrl} target="_blank" rel="noopener noreferrer">
                    <Navigation aria-hidden="true" /> Live Google Maps route
                  </a>
                </div>
              </div>
              <div className="xd-callout is-warn">
                <strong>{data.transfer.tollTitle}</strong>
                <p>{data.transfer.tollBody}</p>
              </div>
              <SourcePills links={data.transfer.sources} />
            </section>

            <section className="xd-two-col">
              {stops.map((stop) => (
                <article key={stop.id} className={`xd-card xd-theme-${stop.id}`}>
                  <span className="xd-stop-chip">{stop.label}</span>
                  <h3>{stop.propertyName}</h3>
                  <p><MapPin className="xd-inline-ico" aria-hidden="true" /> {stop.address}</p>
                  <div className="xd-action-row">
                    <CopyAddressButton address={stop.address} />
                    <a
                      className="xd-btn xd-btn-ghost"
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(stop.address)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Open in Maps <ExternalLink aria-hidden="true" />
                    </a>
                  </div>
                </article>
              ))}
            </section>

            <section className="xd-card">
              <h2>I-10 en-route stops (Sun Dec 27)</h2>
              <div className="xd-grid-3">
                {data.enRouteStops.map((s) => (
                  <article key={s.id} className="xd-mini-card">
                    {s.imageId ? <PhotoFrame photo={photoMap[s.imageId]} /> : null}
                    <h4>{s.name}</h4>
                    <p className="xd-muted">{s.location}</p>
                    <p><strong>From NOLA:</strong> {s.driveFromNola}</p>
                    <p><strong>To PNS:</strong> {s.driveToPensacola}</p>
                    <p className="xd-muted">{s.detourNote} · {s.hours}</p>
                    <p><strong>Cost:</strong> {s.cost}</p>
                    <p>{s.summary}</p>
                    <SourcePills links={s.sources} />
                  </article>
                ))}
              </div>
            </section>

            <section className="xd-two-col">
              <article className="xd-card xd-theme-nola">
                <h2><ParkingCircle aria-hidden="true" /> Nearby NOLA self-park alternatives</h2>
                <p className="xd-muted">Homewood Suites is valet-only ($65/night standard). Compare nearby garages/lots before deciding (note many lack in/out privileges and max clearance ~6’6”).</p>
                <ul className="xd-clean-list is-stack">
                  {data.nolaParkingAlternatives.map((p) => (
                    <li key={p.id}>
                      <div>
                        <strong>{p.name}</strong> — {p.address} ({p.distance})
                        <p className="xd-muted">{p.details}</p>
                        <SourcePills links={p.sources} />
                      </div>
                    </li>
                  ))}
                </ul>
              </article>

              <article className="xd-card xd-theme-pensacola">
                <h2>Drives from Hampton Inn Pensacola Beach</h2>
                <p className="xd-muted">OSRM no-traffic estimates computed Dec 18, 2026.</p>
                <ul className="xd-appliance-list">
                  {data.pensacolaDistances.map((d) => (
                    <li key={d.place}>
                      <div>
                        <strong>{d.place}</strong>
                        <span>{d.note}</span>
                      </div>
                      <span className="xd-mini-tag">{d.drive}</span>
                    </li>
                  ))}
                </ul>
              </article>
            </section>
          </div>
        ) : null}

        {/* ================= 7. EXPENSES ================= */}
        {tab === "expenses" ? (
          <div className="xd-stack">
            <section className="xd-card">
              <div className="xd-card-head">
                <div>
                  <h1>Trip Expenses (USD)</h1>
                  <p className="xd-muted">
                    Room prices, taxes, and booking totals were not supplied — only the known parking estimate (${160 * expenseState.vehicles} for {expenseState.vehicles} car{expenseState.vehicles > 1 ? "s" : ""}) and Bob Sikes toll ($1) are pre-filled as editable estimates. Saved locally in this browser.
                  </p>
                </div>
                <button type="button" className="xd-btn xd-btn-ghost" onClick={resetExpenses}>
                  <RotateCcw aria-hidden="true" /> Reset
                </button>
              </div>

              <div className="xd-controls-bar">
                <div className="xd-seg">
                  <span>Standard vehicles:</span>
                  {[1, 2, 3].map((n) => (
                    <button
                      key={n}
                      type="button"
                      aria-pressed={expenseState.vehicles === n}
                      className={expenseState.vehicles === n ? "is-active" : ""}
                      onClick={() => updateVehicles(n)}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <label className="xd-check-inline">
                  <input type="checkbox" checked={expenseState.splitByTravelers} onChange={toggleSplit} />
                  <span>Show optional ÷5 per traveler (equal split not assumed)</span>
                </label>
              </div>

              <div className="xd-kpi-row xd-mt-sm">
                <div className="xd-kpi">
                  <strong>{formatUsd(expenseTotals.est)}</strong>
                  <span>Estimated total</span>
                  {expenseState.splitByTravelers ? <small>{formatUsd(expenseTotals.est / meta.travelerCount)} / person</small> : null}
                </div>
                <div className="xd-kpi">
                  <strong>{formatUsd(expenseTotals.act)}</strong>
                  <span>Actual entered</span>
                  {expenseState.splitByTravelers ? <small>{formatUsd(expenseTotals.act / meta.travelerCount)} / person</small> : null}
                </div>
                <div className="xd-kpi">
                  <strong>{formatUsd(expenseTotals.paid)}</strong>
                  <span>Marked Paid</span>
                </div>
                <div className="xd-kpi">
                  <strong>{formatUsd(expenseTotals.outstanding)}</strong>
                  <span>Outstanding / est.</span>
                </div>
              </div>
            </section>

            <section className="xd-card">
              <div className="xd-table-wrap">
                <table className="xd-table xd-exp-table">
                  <thead>
                    <tr>
                      <th>Category</th>
                      <th>Description</th>
                      <th>Est. (USD)</th>
                      <th>Actual (USD)</th>
                      <th>Status</th>
                      <th aria-label="Remove" />
                    </tr>
                  </thead>
                  <tbody>
                    {expenseState.items.map((item) => {
                      const isCustom = item.id.startsWith("ex-custom-");
                      return (
                        <tr key={item.id}>
                          <td><span className="xd-mini-tag">{item.category}</span></td>
                          <td>{item.description}</td>
                          <td>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              inputMode="decimal"
                              className="xd-num-input"
                              value={item.estimatedAmount}
                              onChange={(e) => updateExpenseItem(item.id, { estimatedAmount: e.target.value })}
                              placeholder="0.00"
                              aria-label={`Estimated USD for ${item.description}`}
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              inputMode="decimal"
                              className="xd-num-input"
                              value={item.actualAmount}
                              onChange={(e) => updateExpenseItem(item.id, { actualAmount: e.target.value })}
                              placeholder="—"
                              aria-label={`Actual USD for ${item.description}`}
                            />
                          </td>
                          <td>
                            <select
                              className="xd-select"
                              value={item.status}
                              onChange={(e) => updateExpenseItem(item.id, { status: e.target.value as ExpenseStatus })}
                              aria-label={`Status for ${item.description}`}
                            >
                              {EXPENSE_STATUSES.map((st) => (
                                <option key={st} value={st}>{st}</option>
                              ))}
                            </select>
                          </td>
                          <td>
                            {isCustom ? (
                              <button
                                type="button"
                                className="xd-icon-btn"
                                onClick={() => removeCustomExpense(item.id)}
                                aria-label={`Delete ${item.description}`}
                              >
                                <Trash2 aria-hidden="true" />
                              </button>
                            ) : null}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <form className="xd-add-form" onSubmit={addCustomExpense}>
                <select value={newExpCat} onChange={(e) => setNewExpCat(e.target.value)} className="xd-select" aria-label="Expense category">
                  {["Hotel Rooms", "Taxes & Fees", "Parking", "Fuel", "Tolls", "Groceries", "Dining & Snacks", "Attractions", "Shopping", "Miscellaneous"].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <input
                  type="text"
                  value={newExpDesc}
                  onChange={(e) => setNewExpDesc(e.target.value)}
                  placeholder="Add custom expense item…"
                />
                <button type="submit" className="xd-btn xd-btn-primary">
                  <Plus aria-hidden="true" /> Add
                </button>
              </form>
            </section>
          </div>
        ) : null}

        {/* ================= 8. CHECKLIST ================= */}
        {tab === "checklist" ? (
          <div className="xd-stack">
            <section className="xd-card">
              <div className="xd-card-head">
                <div>
                  <h1>Trip Checklist</h1>
                  <p className="xd-muted">
                    {completedChecklistCount} of {allChecklistItems.length} complete · saved in this browser only.
                  </p>
                </div>
                <button type="button" className="xd-btn xd-btn-ghost" onClick={resetChecklist}>
                  <RotateCcw aria-hidden="true" /> Reset
                </button>
              </div>
              <div className="xd-progress" role="progressbar" aria-valuenow={completedChecklistCount} aria-valuemin={0} aria-valuemax={allChecklistItems.length}>
                <div style={{ width: `${allChecklistItems.length ? (completedChecklistCount / allChecklistItems.length) * 100 : 0}%` }} />
              </div>
              <div className="xd-chip-row xd-mt-sm" role="group" aria-label="Filter checklist by phase">
                {(Object.keys(PHASE_LABELS) as ("all" | ChecklistPhase)[]).map((ph) => (
                  <button
                    key={ph}
                    type="button"
                    aria-pressed={ckPhase === ph}
                    className={`xd-chip ${ckPhase === ph ? "is-active" : ""}`}
                    onClick={() => setCkPhase(ph)}
                  >
                    {PHASE_LABELS[ph]}
                  </button>
                ))}
              </div>
              <ul className="xd-checklist">
                {filteredChecklist.map((item) => {
                  const isCustom = item.id.startsWith("ck-c-");
                  return (
                    <li key={item.id} className={ckState.checked[item.id] ? "is-done" : ""}>
                      <label>
                        <input
                          type="checkbox"
                          checked={Boolean(ckState.checked[item.id])}
                          onChange={() => toggleChecklist(item.id)}
                        />
                        <span>{item.text}</span>
                      </label>
                      <div className="xd-ck-meta">
                        <span className="xd-mini-tag">{PHASE_LABELS[item.phase]}</span>
                        {item.dueLabel ? <span className="xd-muted">{item.dueLabel}</span> : null}
                        {isCustom ? (
                          <button
                            type="button"
                            className="xd-icon-btn"
                            onClick={() => removeCustomChecklist(item.id)}
                            aria-label={`Remove ${item.text}`}
                          >
                            <Trash2 aria-hidden="true" />
                          </button>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ul>
              <form className="xd-add-form" onSubmit={addChecklistItem}>
                <select value={newCkPhase} onChange={(e) => setNewCkPhase(e.target.value as ChecklistPhase)} className="xd-select" aria-label="Checklist phase">
                  {(["pre-trip", "nola", "transfer", "pensacola", "checkout"] as ChecklistPhase[]).map((ph) => (
                    <option key={ph} value={ph}>{PHASE_LABELS[ph]}</option>
                  ))}
                </select>
                <input
                  type="text"
                  value={newCkText}
                  onChange={(e) => setNewCkText(e.target.value)}
                  placeholder="Add a custom checklist item…"
                />
                <button type="submit" className="xd-btn xd-btn-primary">
                  <Plus aria-hidden="true" /> Add
                </button>
              </form>
            </section>
          </div>
        ) : null}

        {/* ================= 9. NOTES & SOURCES ================= */}
        {tab === "notes" ? (
          <div className="xd-stack">
            <section className="xd-card">
              <h1><NotebookPen aria-hidden="true" /> Trip notes (local only)</h1>
              <p className="xd-muted">
                Saved only in this browser. Do not paste card numbers, passwords, or private reservation IDs.
              </p>
              <textarea
                className="xd-textarea"
                rows={5}
                value={notesText}
                onChange={(e) => updateNotes(e.target.value)}
                placeholder="Jot down confirmation reminders, restaurant calls, parking choices, or packing notes…"
              />
            </section>

            <section className="xd-card">
              <h2>Fact-checking &amp; verification status</h2>
              <div className="xd-grid-3">
                <div className="xd-prov-box">
                  <h3><CheckSquare aria-hidden="true" /> Traveler-provided</h3>
                  <ul>{data.verification.travelerProvided.map((l) => <li key={l}>{l}</li>)}</ul>
                </div>
                <div className="xd-prov-box">
                  <h3><ShieldCheck aria-hidden="true" /> Verified public facts</h3>
                  <ul>{data.verification.publicVerified.map((l) => <li key={l}>{l}</li>)}</ul>
                </div>
                <div className="xd-prov-box">
                  <h3><Info aria-hidden="true" /> Not verified / confirm</h3>
                  <ul>{data.verification.notVerified.map((l) => <li key={l}>{l}</li>)}</ul>
                </div>
              </div>
            </section>

            <section className="xd-card">
              <h2>Sources (checked {meta.lastChecked})</h2>
              <div className="xd-grid-2">
                {data.sourceCategories.map((cat) => (
                  <div key={cat.title} className="xd-prov-box">
                    <h3>{cat.title}</h3>
                    <p className="xd-muted">Checked {cat.checkedDate}</p>
                    <SourcePills links={cat.links} />
                  </div>
                ))}
              </div>
            </section>

            <section className="xd-card">
              <h2>Photo credits &amp; gaps</h2>
              <p className="xd-muted">All photos are reusable Wikimedia Commons files stored locally in the app and are illustrative — not photos of the exact assigned hotel rooms.</p>
              <ul className="xd-credit-list">
                {photos.map((p) => (
                  <li key={p.id}>
                    <strong>{p.alt}</strong> — {p.credit},{" "}
                    <a href={p.licenseHref} target="_blank" rel="noopener noreferrer">{p.license}</a>,{" "}
                    <a href={p.commonsHref} target="_blank" rel="noopener noreferrer">Wikimedia Commons</a>
                  </li>
                ))}
              </ul>
              <h3 className="xd-mt">Places without a reusable Commons photo</h3>
              <ul className="xd-bullet-sm">
                {data.photoGaps.map((g) => <li key={g}>{g}</li>)}
              </ul>
            </section>

            <section className="xd-callout is-info">
              <strong>Privacy notice</strong>
              <p>{meta.privacyNote}</p>
            </section>
          </div>
        ) : null}
      </main>

      {openItem ? (
        <ItinerarySheet
          item={openItem}
          photo={openItem.imageId ? photoMap[openItem.imageId] : undefined}
          onClose={() => setOpenItem(null)}
        />
      ) : null}
    </div>
  );
}
