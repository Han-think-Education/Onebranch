import { getJourneyNominalSpeedKmh } from '../data/hubs';
import type { NavTelemetry, TelemetrySource, TicketJourney, TransportMode } from '../types/navigation';

const EARTH_RADIUS_KM = 6371;

const toRad = (deg: number) => (deg * Math.PI) / 180;
const toDeg = (rad: number) => (rad * 180) / Math.PI;

export function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

export function bearingDeg(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const phi1 = toRad(lat1);
  const phi2 = toRad(lat2);
  const dLambda = toRad(lng2 - lng1);
  const y = Math.sin(dLambda) * Math.cos(phi2);
  const x =
    Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLambda);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

/**
 * Generates an interpolated route polyline between origin and destination.
 * Flights use a slight great-circle/arc curve; surface modes use smooth segments.
 */
export function buildRoutePoints(
  origin: { lat: number; lng: number },
  destination: { lat: number; lng: number },
  mode: TransportMode,
  steps = 48
): Array<[number, number]> {
  const points: Array<[number, number]> = [];
  const dLat = destination.lat - origin.lat;
  const dLng = destination.lng - origin.lng;
  const dist = Math.hypot(dLat, dLng);

  // Subtle visual arc for flights so the route reads clearly as an air corridor
  const arcOffset = mode === 'flight' ? Math.min(dist * 0.14, 1.8) : 0;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const baseLat = origin.lat + dLat * t;
    const baseLng = origin.lng + dLng * t;

    if (arcOffset > 0 && dist > 0) {
      const perpLat = -dLng / dist;
      const perpLng = dLat / dist;
      const curve = Math.sin(Math.PI * t) * arcOffset;
      points.push([baseLat + perpLat * curve, baseLng + perpLng * curve]);
    } else {
      points.push([baseLat, baseLng]);
    }
  }

  return points;
}

export function routeTotalDistanceKm(route: Array<[number, number]>): number {
  let total = 0;
  for (let i = 1; i < route.length; i++) {
    total += distanceKm(route[i - 1][0], route[i - 1][1], route[i][0], route[i][1]);
  }
  return total;
}

/**
 * Projects a GPS coordinate onto the closest segment of the route polyline
 * and returns traveled/remaining distances along the route.
 */
export function projectPointOnRoute(
  lat: number,
  lng: number,
  route: Array<[number, number]>
): {
  snappedLat: number;
  snappedLng: number;
  distanceFromRouteKm: number;
  traveledKm: number;
  remainingKm: number;
  totalKm: number;
  progress: number;
} {
  const totalKm = routeTotalDistanceKm(route);
  if (route.length < 2 || totalKm === 0) {
    return {
      snappedLat: lat,
      snappedLng: lng,
      distanceFromRouteKm: 0,
      traveledKm: 0,
      remainingKm: 0,
      totalKm: 0,
      progress: 0,
    };
  }

  let bestDist = Infinity;
  let bestLat = route[0][0];
  let bestLng = route[0][1];
  let bestTraveled = 0;
  let cumulative = 0;

  for (let i = 0; i < route.length - 1; i++) {
    const [aLat, aLng] = route[i];
    const [bLat, bLng] = route[i + 1];
    const segLen = distanceKm(aLat, aLng, bLat, bLng);

    const dx = bLng - aLng;
    const dy = bLat - aLat;
    const lenSq = dx * dx + dy * dy;
    const t =
      lenSq > 0 ? Math.max(0, Math.min(1, ((lng - aLng) * dx + (lat - aLat) * dy) / lenSq)) : 0;

    const projLat = aLat + t * dy;
    const projLng = aLng + t * dx;
    const d = distanceKm(lat, lng, projLat, projLng);

    if (d < bestDist) {
      bestDist = d;
      bestLat = projLat;
      bestLng = projLng;
      bestTraveled = cumulative + segLen * t;
    }

    cumulative += segLen;
  }

  const remainingKm = Math.max(0, totalKm - bestTraveled);
  const progress = Math.max(0, Math.min(1, bestTraveled / totalKm));

  return {
    snappedLat: bestLat,
    snappedLng: bestLng,
    distanceFromRouteKm: bestDist,
    traveledKm: bestTraveled,
    remainingKm,
    totalKm,
    progress,
  };
}

export function interpolateAlongRoute(
  route: Array<[number, number]>,
  progress: number
): { lat: number; lng: number; bearing: number } {
  const clamped = Math.max(0, Math.min(1, progress));
  if (route.length === 0) return { lat: 37.5665, lng: 126.978, bearing: 0 };
  if (route.length === 1) return { lat: route[0][0], lng: route[0][1], bearing: 0 };

  const totalKm = routeTotalDistanceKm(route);
  const targetKm = totalKm * clamped;
  let cumulative = 0;

  for (let i = 0; i < route.length - 1; i++) {
    const [aLat, aLng] = route[i];
    const [bLat, bLng] = route[i + 1];
    const segLen = distanceKm(aLat, aLng, bLat, bLng);

    if (cumulative + segLen >= targetKm || i === route.length - 2) {
      const localT = segLen > 0 ? Math.max(0, Math.min(1, (targetKm - cumulative) / segLen)) : 0;
      const lat = aLat + (bLat - aLat) * localT;
      const lng = aLng + (bLng - aLng) * localT;
      return {
        lat,
        lng,
        bearing: bearingDeg(aLat, aLng, bLat, bLng),
      };
    }
    cumulative += segLen;
  }

  const last = route[route.length - 1];
  return { lat: last[0], lng: last[1], bearing: 0 };
}

export function formatEta(minutes: number): string {
  if (minutes <= 0) return '도착';
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  if (hrs === 0) return `${mins}분 남음`;
  if (mins === 0) return `${hrs}시간 남음`;
  return `${hrs}시간 ${mins}분 남음`;
}

export function computeTelemetry(params: {
  journey: TicketJourney;
  route: Array<[number, number]>;
  gpsPosition: { lat: number; lng: number; speedMps: number | null } | null;
  preferSchedule: boolean;
  simulationProgress: number | null;
  now?: Date;
}): NavTelemetry {
  const { journey, route, gpsPosition, preferSchedule, simulationProgress, now = new Date() } =
    params;
  const nominalSpeedKmh = getJourneyNominalSpeedKmh(journey);
  const totalKm = routeTotalDistanceKm(route);

  const depMs = new Date(journey.departureTime).getTime();
  const arrMs = new Date(journey.arrivalTime).getTime();
  const durationMs = Math.max(60_000, arrMs - depMs);
  const scheduleProgress = Math.max(0, Math.min(1, (now.getTime() - depMs) / durationMs));
  const scheduleRemainingMin = Math.max(0, (arrMs - now.getTime()) / 60_000);

  let source: TelemetrySource = 'schedule';
  let progress = scheduleProgress;
  let currentLat = journey.origin.lat;
  let currentLng = journey.origin.lng;
  let speedKmh = nominalSpeedKmh;
  let remainingKm = totalKm * (1 - progress);
  let traveledKm = totalKm * progress;
  let remainingMinutes = scheduleRemainingMin;
  let bearing = bearingDeg(
    journey.origin.lat,
    journey.origin.lng,
    journey.destination.lat,
    journey.destination.lng
  );
  let statusText = '티켓 시간표 기반 위치 추정 중';

  if (simulationProgress !== null) {
    source = 'simulation';
    progress = Math.max(0, Math.min(1, simulationProgress));
    const pt = interpolateAlongRoute(route, progress);
    currentLat = pt.lat;
    currentLng = pt.lng;
    bearing = pt.bearing;
    traveledKm = totalKm * progress;
    remainingKm = Math.max(0, totalKm - traveledKm);
    speedKmh = nominalSpeedKmh;
    remainingMinutes = (remainingKm / Math.max(10, speedKmh)) * 60;
    statusText = '데모 시뮬레이션 주행 중';
  } else if (gpsPosition && !preferSchedule) {
    const proj = projectPointOnRoute(gpsPosition.lat, gpsPosition.lng, route);
    // If GPS is > 50km off the corridor (e.g. testing from home or indoor drift), fall back to schedule tracking
    if (proj.distanceFromRouteKm <= 50) {
      source = 'gps';
      currentLat = proj.snappedLat;
      currentLng = proj.snappedLng;
      traveledKm = proj.traveledKm;
      remainingKm = proj.remainingKm;
      progress = proj.progress;
      bearing = bearingDeg(
        currentLat,
        currentLng,
        journey.destination.lat,
        journey.destination.lng
      );

      const liveSpeed =
        gpsPosition.speedMps !== null && gpsPosition.speedMps > 1
          ? gpsPosition.speedMps * 3.6
          : null;
      speedKmh = liveSpeed ?? Math.round((totalKm / (durationMs / 3_600_000)) * 10) / 10;

      if (liveSpeed && liveSpeed > 8) {
        remainingMinutes = (remainingKm / liveSpeed) * 60;
        statusText = '실시간 GPS + 노선 매칭 활성';
      } else {
        remainingMinutes = scheduleRemainingMin;
        statusText = 'GPS 연결됨 (정차/저속 — 시간표 ETA 병행)';
      }
    } else {
      const pt = interpolateAlongRoute(route, scheduleProgress);
      currentLat = pt.lat;
      currentLng = pt.lng;
      bearing = pt.bearing;
      speedKmh = Math.round((totalKm / (durationMs / 3_600_000)) * 10) / 10;
      statusText = `노선 외곽(${Math.round(proj.distanceFromRouteKm)}km) — 티켓 시간표 기준 추적 중`;
    }
  } else {
    const pt = interpolateAlongRoute(route, scheduleProgress);
    currentLat = pt.lat;
    currentLng = pt.lng;
    bearing = pt.bearing;
    speedKmh = Math.round((totalKm / (durationMs / 3_600_000)) * 10) / 10;
    statusText =
      now.getTime() < depMs
        ? '출발 대기 중 (티켓 스케줄 연동)'
        : now.getTime() >= arrMs
          ? '도착 예정 시각 경과'
          : 'GPS 음영/오프라인 대응 — 스케줄 보간 중';
  }

  return {
    source,
    currentLat,
    currentLng,
    speedKmh: Math.round(speedKmh),
    remainingKm: Math.round(remainingKm * 10) / 10,
    totalKm: Math.round(totalKm * 10) / 10,
    traveledKm: Math.round(traveledKm * 10) / 10,
    progressPercent: Math.round(progress * 1000) / 10,
    remainingMinutes: Math.round(remainingMinutes),
    etaLabel: formatEta(remainingMinutes),
    bearingDeg: Math.round(bearing),
    statusText,
  };
}
