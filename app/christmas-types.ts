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
  caveat?: string;
};

export type HotelInfo = {
  id: StopId;
  mapPlaceId: string;
  stopBadge: string;
  city: string;
  propertyName: string;
  code: string;
  address: string;
  phone: string;
  email?: string;
  bookingUrl: string;
  bookingLabel?: string;
  dates: string;
  checkIn: string;
  checkOut: string;
  photoId: string;
  tagline: string;
  breakfast: string;
  parking: string;
  goodToKnow: string[];
  notBookedNote?: { title: string; body: string; source: SourceLink };
  rooms: HotelRoomCard[];
};

export type EventQuickLink = {
  label: string;
  /** Either an internal app jump OR an external URL (Google Maps / website) */
  targetTab?: "map" | "food" | "reminders";
  targetId?: string;
  href?: string;
  kind?: "place" | "food" | "maps" | "site";
};

export type CalendarEvent = {
  id: string;
  time: string;
  title: string;
  locationLabel: string;
  kind: "anchor" | "exit" | "drive" | "food" | "fun" | "hotel" | "prep";
  statusBadge?: string;
  locked?: boolean;
  summary: string;
  tips?: string[];
  address?: string;
  phone?: string;
  photoId?: string;
  mapQuery?: string;
  link?: SourceLink;
  targetTab?: "map" | "food" | "reminders";
  targetId?: string;
  /** Explicit hyperlinks for every stop mentioned in this calendar item */
  relatedLinks: EventQuickLink[];
};

export type CalendarDay = {
  id: "fri" | "sat" | "sun" | "mon" | "tue";
  shortDate: string;
  weekday: string;
  fullTitle: string;
  stop: StopId | "transfer";
  badge?: string;
  photoId: string;
  weatherLine: string;
  wearLine: string;
  items: CalendarEvent[];
};

export type FoodArea = "nola" | "en-route" | "pensacola" | "groceries";
export type FoodGenre =
  | "Indian"
  | "Mexican"
  | "Italian"
  | "Vegan"
  | "Mediterranean"
  | "Ethiopian"
  | "Asian"
  | "Pizza"
  | "Cafe"
  | "Grocery"
  | "Road Stop";

export type FoodSpot = {
  id: string;
  name: string;
  area: FoodArea;
  genre: FoodGenre;
  kind: string;
  address: string;
  /** Explicitly labeled distance/time from that stop's hotel */
  fromHotel: string;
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

export type MapArea = "nola" | "river" | "pensacola" | "drive";
export type MapKind = "Attraction" | "Hotel" | "Parking" | "Beach & Park" | "Museum" | "River";

export type MapPlace = {
  id: string;
  name: string;
  area: MapArea;
  kind: MapKind;
  location: string;
  address: string;
  /** Explicitly labeled distance/time from the hotel (or NOLA origin for I-10 stops) */
  fromHotel: string;
  /** Explicitly labeled time to budget at the stop itself */
  stayTime?: string;
  holidayPill: string;
  closedOnTrip?: boolean;
  lockedAnchor?: boolean;
  blurb: string;
  photoId?: string;
  mapQuery: string;
  phone?: string;
  source?: SourceLink;
};

export type ReminderSection = {
  id: string;
  title: string;
  badge: string;
  tone: "gold" | "ocean" | "navy" | "teal";
  subtitle: string;
  items: { title: string; detail: string }[];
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
  hotels: HotelInfo[];
  days: CalendarDay[];
  foodSpots: FoodSpot[];
  mapPlaces: MapPlace[];
  reminders: ReminderSection[];
  transfer: {
    title: string;
    windowLine: string;
    osrmLine: string;
    tollNote: string;
    mapsUrl: string;
  };
  photos: PhotoAsset[];
  sources: { group: string; links: SourceLink[] }[];
};
