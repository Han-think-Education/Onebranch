export type TransportMode = 'train' | 'flight' | 'bus' | 'ferry';

export type VehicleGradeId =
  | 'ktx_srt'
  | 'itx'
  | 'mugunghwa'
  | 'domestic_flight'
  | 'intl_flight'
  | 'express_bus'
  | 'intercity_bus'
  | 'coastal_ferry'
  | 'fast_ferry';

export interface VehicleGradeMeta {
  id: VehicleGradeId;
  mode: TransportMode;
  label: string;
  avgSpeedKmh: number;
  sampleCode: string;
}

export interface HubPoint {
  id: string;
  name: string;
  code?: string;
  lat: number;
  lng: number;
  mode: TransportMode;
  region?: string;
}

export interface TicketJourney {
  id: string;
  mode: TransportMode;
  grade?: VehicleGradeId;
  routeCode: string;
  origin: HubPoint;
  destination: HubPoint;
  departureTime: string; // ISO string
  arrivalTime: string;   // ISO string
}

export type TelemetrySource = 'gps' | 'schedule' | 'simulation';

export interface NavTelemetry {
  source: TelemetrySource;
  currentLat: number;
  currentLng: number;
  speedKmh: number;
  remainingKm: number;
  totalKm: number;
  traveledKm: number;
  progressPercent: number;
  remainingMinutes: number;
  etaLabel: string;
  bearingDeg: number;
  statusText: string;
}

export interface ModeMeta {
  id: TransportMode;
  label: string;
  englishLabel: string;
  color: string;
  accentBg: string;
  defaultSpeedKmh: number;
  speedUnit: string;
}
