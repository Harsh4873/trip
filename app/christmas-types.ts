export type SourceLink = {
  href: string;
  label: string;
};

export type PhotoAsset = {
  id: string;
  src: string;
  alt: string;
  credit: string;
  license: string;
  licenseHref: string;
  commonsHref: string;
  illustrative?: boolean;
};

export type StopId = "nola" | "pensacola";

export type HotelRoomCard = {
  id: string;
  label: string;
  nameAsBooked: string;
  beds: string;
  extraBed: string;
  view: string;
  balcony: string;
  kitchen: string;
  sizeAndOcc: string;
  highlights: string[];
  caveat?: string;
};

export type HotelInfo = {
  id: StopId;
  stopBadge: string;
  city: string;
  propertyName: string;
  code: string;
  address: string;
  phone: string;
  email: string;
  bookingUrl: string;
  roomsUrl: string;
  dates: string;
  checkIn: string;
  checkOut: string;
  photoId: string;
  photoNote: string;
  tagline: string;
  breakfast: string;
  parking: string;
  included: string[];
  goodToKnow: string[];
  notBookedNote?: { title: string; body: string; source: SourceLink };
  rooms: HotelRoomCard[];
};

export type PlanItem = {
  id: string;
  time: string;
  title: string;
  kind: "anchor" | "exit" | "drive" | "food" | "fun" | "hotel" | "pack";
  statusBadge?: string;
  locked?: boolean;
  summary: string;
  tips?: string[];
  address?: string;
  phone?: string;
  photoId?: string;
  mapQuery?: string;
  link?: SourceLink;
};

export type PlanDay = {
  id: "fri" | "sat" | "sun" | "mon" | "tue";
  shortDate: string;
  weekday: string;
  fullTitle: string;
  stop: StopId | "transfer";
  badge?: string;
  photoId: string;
  weatherLine: string;
  wearLine: string;
  items: PlanItem[];
};

export type FoodCategory = "indian" | "vegan" | "nola" | "en-route" | "pensacola" | "groceries";

export type FoodSpot = {
  id: string;
  name: string;
  area: "nola" | "en-route" | "pensacola" | "groceries";
  isIndian?: boolean;
  isVegan?: boolean;
  kind: string;
  address: string;
  phone?: string;
  hours: string;
  statusPill: string;
  dietPill: "100% Vegan" | "Indian Veg" | "Veg Friendly" | "Check Eggs" | "Grocery";
  blurb: string;
  picks: string;
  ask: string;
  photoId?: string;
  photoNote?: string;
  sources: SourceLink[];
};

export type AttractionCategory = "nola" | "river" | "pensacola" | "drive";

export type AttractionSpot = {
  id: string;
  name: string;
  category: AttractionCategory;
  location: string;
  distanceNote: string;
  timeNeeded: string;
  holidayPill: string;
  closedOnTrip?: boolean;
  lockedAnchor?: boolean;
  blurb: string;
  photoId?: string;
  mapQuery: string;
  source: SourceLink;
};

export type PackCategory = {
  id: string;
  title: string;
  badge: string;
  items: { id: string; text: string; priority?: boolean }[];
};

export type ExitSweep = {
  id: StopId;
  title: string;
  when: string;
  routeNote: string;
  steps: { id: string; text: string }[];
};

export type WeatherOutlook = {
  id: string;
  city: string;
  liveLabel: string;
  liveSummary: string;
  climateHigh: string;
  climateLow: string;
  extra: string;
  wear: string;
  source: SourceLink;
};

export type TripGuideData = {
  title: string;
  subtitle: string;
  dateRange: string;
  startDate: string;
  endDate: string;
  timeZone: string;
  lastChecked: string;
  heroSummary: string;
  confirmedAnchor: {
    badge: string;
    title: string;
    when: string;
    where: string;
    walkNote: string;
    vesselTip: string;
    jacketTip: string;
    foodTip: string;
    photoId: string;
    mapQuery: string;
    source: SourceLink;
  };
  weatherOutlooks: WeatherOutlook[];
  packingCategories: PackCategory[];
  exitSweeps: ExitSweep[];
  hotels: HotelInfo[];
  days: PlanDay[];
  nolaQuickMeals: string[];
  pensacolaQuickSnacks: string[];
  foodSpots: FoodSpot[];
  attractions: AttractionSpot[];
  nolaGarages: { name: string; address: string; walk: string; note: string }[];
  photos: PhotoAsset[];
  sources: { group: string; links: SourceLink[] }[];
};
