import type { DayPlan, PlacePhoto, SourceLink, TripEvent, WeatherDay } from "./trip-types";

export type FeatureStatus =
  | "Included"
  | "Paid"
  | "Not included"
  | "Not confirmed"
  | "Seasonal";

export type RoomFilterKey =
  | "all"
  | "stovetop"
  | "balcony"
  | "courtyard"
  | "pool-view"
  | "gulf-view"
  | "sleeper-sofa"
  | "dishwasher"
  | "breakfast";

export type StopId = "nola" | "pensacola";

export type ChecklistPhase =
  | "pre-trip"
  | "nola"
  | "transfer"
  | "pensacola"
  | "checkout";

export type ExpenseStatus = "Estimate" | "Planned" | "Paid" | "Pending";

export type FoodArea = "nola" | "en-route" | "pensacola" | "groceries";

export type HotelRoom = {
  id: string;
  stopId: StopId;
  roomNumber: 1 | 2;
  shortLabel: string;
  nameAsBooked: string;
  publicCategoryName: string;
  layout: string;
  regularBeds: string;
  sofaBed: string;
  sofaNote: string;
  view: string;
  balcony: string;
  approxSize: string;
  publicMaxOccupancy: string;
  registeredOccupancy: string;
  suggestedOccupancy: string;
  kitchenSummary: string;
  appliances: { label: string; status: FeatureStatus; detail: string }[];
  fullKitchen: boolean;
  hasStovetop: boolean;
  hasBalcony: boolean;
  hasCourtyardView: boolean;
  hasPoolView: boolean;
  hasGulfView: boolean;
  hasSleeperSofa: boolean;
  hasDishwasher: boolean;
  hasBreakfast: boolean;
  sleepingSlotLabels: string[];
  publicNotes: string[];
  reservationNotes: string[];
  sources: SourceLink[];
};

export type HotelStop = {
  id: StopId;
  label: string;
  city: string;
  state: string;
  propertyName: string;
  propertyCode: string;
  address: string;
  phone: string;
  email: string;
  bookingUrl: string;
  roomsUrl: string;
  checkInIso: string;
  checkOutIso: string;
  checkInDisplay: string;
  checkOutDisplay: string;
  dateRange: string;
  nights: number;
  roomCount: number;
  roomNights: number;
  summary: string;
  description: string;
  heroPhotoId: string;
  photoDisclaimer: string;
  breakfastHours: string;
  breakfastMornings: string[];
  breakfastNotes: string[];
  parkingType: string;
  parkingRateLabel: string;
  parkingPerNightUsd: number;
  parkingEstimateNote: string;
  includedItems: string[];
  paidItems: string[];
  importantToKnow: { title: string; body: string; tone: "warn" | "info" }[];
  notBookedCallout?: {
    title: string;
    body: string;
    source: SourceLink;
  };
  rooms: HotelRoom[];
  sources: SourceLink[];
};

export type ComparisonRow = {
  feature: string;
  nola: string;
  pensacola: string;
  highlight?: boolean;
};

export type FoodSpot = {
  id: string;
  name: string;
  area: FoodArea;
  kind: string;
  address: string;
  phone?: string;
  hours: string;
  holidayStatus: "Open (verify)" | "Closed Dec 25" | "Closed Mondays" | "Call ahead";
  dietFit: "100% Vegan" | "Strong Veg" | "Egg-Free Caution" | "Limited Veg" | "Grocery";
  blurb: string;
  items: string[];
  ask: string[];
  imageId?: string;
  sources: SourceLink[];
};

export type RouteStop = {
  id: string;
  name: string;
  location: string;
  driveFromNola: string;
  driveToPensacola: string;
  detourNote: string;
  hours: string;
  cost: string;
  summary: string;
  imageId?: string;
  sources: SourceLink[];
};

export type ParkingAlt = {
  id: string;
  name: string;
  address: string;
  distance: string;
  details: string;
  sources: SourceLink[];
};

export type ExpenseTemplate = {
  id: string;
  category: string;
  description: string;
  estimatedAmount: string;
  actualAmount: string;
  status: ExpenseStatus;
  date: string;
  parkingRole?: "nola" | "pensacola";
};

export type ChecklistTemplate = {
  id: string;
  text: string;
  phase: ChecklistPhase;
  dueLabel?: string;
};

export type SourceCategory = {
  title: string;
  checkedDate: string;
  links: (SourceLink & { note?: string })[];
};

export type ChristmasTripData = {
  meta: {
    tripId: "nola";
    title: string;
    subtitle: string;
    dateRange: string;
    startDate: string;
    endDate: string;
    startIso: string;
    endIso: string;
    timeZone: string;
    timeZoneNote: string;
    lastChecked: string;
    travelerCount: number;
    stopCount: number;
    nightCount: number;
    roomsPerStop: number;
    totalRoomStays: number;
    totalRoomNights: number;
    description: string;
    keyDifferenceTitle: string;
    keyDifferenceBody: string;
    breakfastOpportunitySummary: string;
    privacyNote: string;
  };
  stops: HotelStop[];
  comparisonRows: ComparisonRow[];
  overviewTimeline: {
    dayId: string;
    dateLabel: string;
    weekday: string;
    title: string;
    stop: StopId | "transfer";
    summary: string;
    badges: string[];
  }[];
  weather: {
    updated: string;
    takeaway: string;
    nolaSource: SourceLink;
    pensacolaSource: SourceLink;
    days: WeatherDay[];
  };
  diet: {
    title: string;
    summary: string;
    eggFreeNote: string;
    coconutNote: string;
    sources: SourceLink[];
  };
  days: DayPlan[];
  events: TripEvent[];
  nolaGroceryList: { group: string; items: string[] }[];
  nolaMealIdeas: { title: string; detail: string }[];
  pensacolaGroceryList: { group: string; items: string[] }[];
  foodSpots: FoodSpot[];
  weakerFoodLines: string[];
  transfer: {
    dateLabel: string;
    nolaCheckout: string;
    pensacolaCheckIn: string;
    windowHours: number;
    osrmSummary: string;
    osrmComputedDate: string;
    tollTitle: string;
    tollBody: string;
    mapsRouteUrl: string;
    sources: SourceLink[];
  };
  enRouteStops: RouteStop[];
  pensacolaDistances: { place: string; drive: string; note: string }[];
  nolaParkingAlternatives: ParkingAlt[];
  expensesSeed: ExpenseTemplate[];
  checklistSeed: ChecklistTemplate[];
  verification: {
    travelerProvided: string[];
    publicVerified: string[];
    notVerified: string[];
  };
  sourceCategories: SourceCategory[];
  photos: PlacePhoto[];
  photoGaps: string[];
  calendarAlerts: {
    id: string;
    tone: "warn" | "info";
    title: string;
    body: string;
    sources: SourceLink[];
  }[];
};
