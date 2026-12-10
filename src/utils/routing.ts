import type { TicketJourney } from '../types/navigation';
import { buildRoutePoints } from './geo';

type LatLng = [number, number];

const osrmCache = new Map<string, LatLng[]>();
const railCache = new Map<string, LatLng[]>();

/**
 * Fallback railway corridor waypoints when live OSM rail routing is offline/unavailable.
 */
const RAIL_CORRIDOR_WAYPOINTS: Record<string, LatLng[]> = {
  'seoul-stn->busan-stn': [
    [37.4162, 126.8845],
    [36.7944, 127.1045],
    [36.6203, 127.3274],
    [36.3325, 127.4342],
    [36.1135, 128.1806],
    [35.8797, 128.6285],
    [35.7985, 129.1397],
    [35.5514, 129.1386],
  ],
  'suseo-stn->busan-stn': [
    [37.0789, 127.0865],
    [36.7944, 127.1045],
    [36.6203, 127.3274],
    [36.3325, 127.4342],
    [36.1135, 128.1806],
    [35.8797, 128.6285],
    [35.7985, 129.1397],
    [35.5514, 129.1386],
  ],
  'seoul-stn->daejeon-stn': [
    [37.4162, 126.8845],
    [37.2657, 127.0001],
    [36.8101, 127.1465],
  ],
  'seoul-stn->dongdaegu-stn': [
    [37.4162, 126.8845],
    [36.7944, 127.1045],
    [36.6203, 127.3274],
    [36.3325, 127.4342],
    [36.1135, 128.1806],
  ],
  'yongsan-stn->chuncheon-stn': [
    [37.5806, 127.0468],
    [37.5964, 127.0853],
    [37.6584, 127.2435],
    [37.8147, 127.5105],
  ],
  'seoul-stn->gangneung-stn': [
    [37.5806, 127.0468],
    [37.4864, 127.4918],
    [37.3728, 127.9437],
    [37.4932, 128.2215],
    [37.6486, 128.4316],
  ],
  'yongsan-stn->mokpo-stn': [
    [37.4162, 126.8845],
    [36.7944, 127.1045],
    [36.6203, 127.3274],
    [36.4534, 127.0955],
    [35.9403, 126.9462],
    [35.5653, 126.8548],
    [35.1375, 126.7911],
  ],
  'yongsan-stn->gwangju-stn': [
    [37.4162, 126.8845],
    [36.7944, 127.1045],
    [36.6203, 127.3274],
    [36.4534, 127.0955],
    [35.9403, 126.9462],
    [35.5653, 126.8548],
  ],
  'yongsan-stn->yeosu-stn': [
    [37.4162, 126.8845],
    [36.6203, 127.3274],
    [35.9403, 126.9462],
    [35.8498, 127.1618],
    [35.4114, 127.3614],
    [34.9462, 127.5034],
  ],
};

/**
 * Maritime waypoints to keep ferry routes over open water and around peninsulas/islands.
 */
const FERRY_CORRIDOR_WAYPOINTS: Record<string, LatLng[]> = {
  'mokpo-port->jeju-port': [
    [34.6205, 126.2550],
    [34.3350, 126.1850],
    [33.9600, 126.3000],
    [33.6600, 126.4600],
  ],
  'incheon-port->jeju-port': [
    [37.1800, 126.2200],
    [36.4500, 126.0500],
    [35.4500, 125.9500],
    [34.3000, 126.0500],
    [33.6600, 126.4200],
  ],
  'busan-port->jeju-port': [
    [34.8800, 128.9200],
    [34.4200, 128.2500],
    [33.9500, 127.3500],
    [33.6200, 126.6800],
  ],
  'busan-port->hakata-port': [
    [34.7200, 129.3200],
    [34.2200, 129.5500],
    [33.8500, 130.0500],
  ],
  'pohang-port->ulleung-port': [
    [36.1800, 129.6500],
    [36.8500, 130.2800],
  ],
};

function interpolatePolylineSegments(anchors: LatLng[], pointsPerSegment = 10): LatLng[] {
  if (anchors.length < 2) return anchors;
  const result: LatLng[] = [];

  for (let i = 0; i < anchors.length - 1; i++) {
    const [aLat, aLng] = anchors[i];
    const [bLat, bLng] = anchors[i + 1];
    for (let s = 0; s < pointsPerSegment; s++) {
      const t = s / pointsPerSegment;
      result.push([aLat + (bLat - aLat) * t, aLng + (bLng - aLng) * t]);
    }
  }
  result.push(anchors[anchors.length - 1]);
  return result;
}

function lookupCorridorWaypoints(
  table: Record<string, LatLng[]>,
  originId: string,
  destId: string
): LatLng[] | null {
  const forwardKey = `${originId}->${destId}`;
  if (table[forwardKey]) return table[forwardKey];

  const reverseKey = `${destId}->${originId}`;
  if (table[reverseKey]) return [...table[reverseKey]].reverse();

  return null;
}

async function fetchWithTimeout(
  url: string,
  timeoutMs: number,
  signal?: AbortSignal
): Promise<Response | null> {
  const timeoutController = new AbortController();
  const timeoutId = window.setTimeout(() => timeoutController.abort(), timeoutMs);
  const onAbort = () => timeoutController.abort();
  signal?.addEventListener('abort', onAbort);

  try {
    return await fetch(url, { signal: timeoutController.signal });
  } catch {
    return null;
  } finally {
    window.clearTimeout(timeoutId);
    signal?.removeEventListener('abort', onAbort);
  }
}

async function fetchOsrmDrivingRoute(
  origin: { lat: number; lng: number },
  destination: { lat: number; lng: number },
  signal?: AbortSignal
): Promise<LatLng[] | null> {
  const cacheKey = `${origin.lat.toFixed(4)},${origin.lng.toFixed(4)}->${destination.lat.toFixed(4)},${destination.lng.toFixed(4)}`;
  const cached = osrmCache.get(cacheKey);
  if (cached) return cached;

  const url = `https://router.project-osrm.org/route/v1/driving/${origin.lng},${origin.lat};${destination.lng},${destination.lat}?overview=full&geometries=geojson`;
  const res = await fetchWithTimeout(url, 10_000, signal);
  if (!res || !res.ok) return null;

  try {
    const data = await res.json();
    const coords: Array<[number, number]> | undefined = data?.routes?.[0]?.geometry?.coordinates;
    if (!coords || coords.length < 2) return null;

    const latLngs: LatLng[] = coords.map(([lng, lat]) => [lat, lng]);
    osrmCache.set(cacheKey, latLngs);
    return latLngs;
  } catch {
    return null;
  }
}

async function fetchBrouterRailRoute(
  origin: { lat: number; lng: number },
  destination: { lat: number; lng: number },
  signal?: AbortSignal
): Promise<LatLng[] | null> {
  const cacheKey = `${origin.lat.toFixed(4)},${origin.lng.toFixed(4)}->${destination.lat.toFixed(4)},${destination.lng.toFixed(4)}`;
  const cached = railCache.get(cacheKey);
  if (cached) return cached;

  const url = `https://brouter.de/brouter?lonlats=${origin.lng},${origin.lat}|${destination.lng},${destination.lat}&profile=rail&alternativeidx=0&format=geojson`;
  const res = await fetchWithTimeout(url, 12_000, signal);
  if (!res || !res.ok) return null;

  try {
    const data = await res.json();
    const coords: Array<number[]> | undefined = data?.features?.[0]?.geometry?.coordinates;
    if (!coords || coords.length < 2) return null;

    // GeoJSON from BRouter is [lng, lat, elevation?]
    const latLngs: LatLng[] = coords.map(([lng, lat]) => [lat, lng]);
    railCache.set(cacheKey, latLngs);
    return latLngs;
  } catch {
    return null;
  }
}

/**
 * Resolves the best available physical corridor for the journey:
 * - Bus: Real highway/road geometry via OSRM
 * - Train: Real OSM railway geometry via BRouter rail profile (with station-corridor fallback)
 * - Ferry: Maritime waypoints avoiding islands/peninsulas
 * - Flight: Curved great-circle air corridor
 */
export async function resolveJourneyRoute(
  journey: TicketJourney,
  signal?: AbortSignal
): Promise<{ points: LatLng[]; routeSource: string }> {
  const originPt: LatLng = [journey.origin.lat, journey.origin.lng];
  const destPt: LatLng = [journey.destination.lat, journey.destination.lng];

  if (journey.mode === 'bus') {
    const osrmPoints = await fetchOsrmDrivingRoute(journey.origin, journey.destination, signal);
    if (osrmPoints) {
      return { points: osrmPoints, routeSource: '실제 도로망(OSRM) 매칭' };
    }
    return {
      points: buildRoutePoints(journey.origin, journey.destination, 'bus', 48),
      routeSource: '기본 도로 경로 (폴백)',
    };
  }

  if (journey.mode === 'train') {
    const railPoints = await fetchBrouterRailRoute(journey.origin, journey.destination, signal);
    if (railPoints) {
      return { points: railPoints, routeSource: '실제 철도 선로(OSM) 매칭' };
    }
    const waypoints = lookupCorridorWaypoints(
      RAIL_CORRIDOR_WAYPOINTS,
      journey.origin.id,
      journey.destination.id
    );
    if (waypoints) {
      return {
        points: interpolatePolylineSegments([originPt, ...waypoints, destPt], 8),
        routeSource: '철도 간선 경유역 노선 (폴백)',
      };
    }
    return {
      points: buildRoutePoints(journey.origin, journey.destination, 'train', 48),
      routeSource: '철도 직선 보간 노선',
    };
  }

  if (journey.mode === 'ferry') {
    const waypoints = lookupCorridorWaypoints(
      FERRY_CORRIDOR_WAYPOINTS,
      journey.origin.id,
      journey.destination.id
    );
    if (waypoints) {
      return {
        points: interpolatePolylineSegments([originPt, ...waypoints, destPt], 10),
        routeSource: '해상 항로(육지 회피) 노선',
      };
    }
    return {
      points: buildRoutePoints(journey.origin, journey.destination, 'ferry', 48),
      routeSource: '해상 직선 항로',
    };
  }

  return {
    points: buildRoutePoints(journey.origin, journey.destination, 'flight', 64),
    routeSource: '항공 대권 항로',
  };
}
