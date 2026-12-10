import type { TicketJourney } from '../types/navigation';
import { buildRoutePoints } from './geo';

type LatLng = [number, number];

const osrmCache = new Map<string, LatLng[]>();

/**
 * Curated railway corridor waypoints so Korean rail journeys follow
 * real trunk lines instead of cutting straight across mountains/sea.
 */
const RAIL_CORRIDOR_WAYPOINTS: Record<string, LatLng[]> = {
  // 경부선 / 경부고속선 축
  'seoul-stn->busan-stn': [
    [37.4162, 126.8845], // 광명
    [36.7944, 127.1045], // 천안아산
    [36.6203, 127.3274], // 오송
    [36.3325, 127.4342], // 대전
    [36.1135, 128.1806], // 김천구미
    [35.8797, 128.6285], // 동대구
    [35.7985, 129.1397], // 경주
    [35.5514, 129.1386], // 울산
  ],
  'suseo-stn->busan-stn': [
    [37.0789, 127.0865], // 평택지제
    [36.7944, 127.1045], // 천안아산
    [36.6203, 127.3274], // 오송
    [36.3325, 127.4342], // 대전
    [36.1135, 128.1806], // 김천구미
    [35.8797, 128.6285], // 동대구
    [35.7985, 129.1397], // 경주
    [35.5514, 129.1386], // 울산
  ],
  'seoul-stn->daejeon-stn': [
    [37.4162, 126.8845], // 광명
    [37.2657, 127.0001], // 수원
    [36.8101, 127.1465], // 천안
  ],
  'seoul-stn->dongdaegu-stn': [
    [37.4162, 126.8845],
    [36.7944, 127.1045],
    [36.6203, 127.3274],
    [36.3325, 127.4342],
    [36.1135, 128.1806],
  ],
  // 경춘선 (용산 -> 춘천)
  'yongsan-stn->chuncheon-stn': [
    [37.5806, 127.0468], // 청량리
    [37.5964, 127.0853], // 상봉
    [37.6584, 127.2435], // 평내호평
    [37.8147, 127.5105], // 가평
  ],
  // 강릉선 KTX (서울 -> 강릉)
  'seoul-stn->gangneung-stn': [
    [37.5806, 127.0468], // 청량리
    [37.4864, 127.4918], // 양평
    [37.3728, 127.9437], // 서원주/원주
    [37.4932, 128.2215], // 횡성/둔내
    [37.6486, 128.4316], // 평창
  ],
  // 호남선 (용산 -> 목포 / 광주송정)
  'yongsan-stn->mokpo-stn': [
    [37.4162, 126.8845], // 광명
    [36.7944, 127.1045], // 천안아산
    [36.6203, 127.3274], // 오송
    [36.4534, 127.0955], // 공주
    [35.9403, 126.9462], // 익산
    [35.5653, 126.8548], // 정읍
    [35.1375, 126.7911], // 광주송정
  ],
  'yongsan-stn->gwangju-stn': [
    [37.4162, 126.8845],
    [36.7944, 127.1045],
    [36.6203, 127.3274],
    [36.4534, 127.0955],
    [35.9403, 126.9462],
    [35.5653, 126.8548],
  ],
  // 전라선 (용산 -> 여수엑스포)
  'yongsan-stn->yeosu-stn': [
    [37.4162, 126.8845],
    [36.6203, 127.3274],
    [35.9403, 126.9462], // 익산
    [35.8498, 127.1618], // 전주
    [35.4114, 127.3614], // 남원
    [34.9462, 127.5034], // 순천
  ],
};

/**
 * Maritime waypoints to keep ferry routes over open water and around peninsulas/islands.
 */
const FERRY_CORRIDOR_WAYPOINTS: Record<string, LatLng[]> = {
  'mokpo-port->jeju-port': [
    [34.6205, 126.2550], // 목포 외항/진도 북단 수로
    [34.3350, 126.1850], // 진도 서남 해역
    [33.9600, 126.3000], // 추자도 인근 해역
    [33.6600, 126.4600], // 제주 북부 진입 항로
  ],
  'incheon-port->jeju-port': [
    [37.1800, 126.2200], // 덕적도 남쪽 수로
    [36.4500, 126.0500], // 서해 외해 항로
    [35.4500, 125.9500], // 흑산/신안 외해
    [34.3000, 126.0500], // 진도 외해
    [33.6600, 126.4200], // 제주 북부 진입
  ],
  'busan-port->jeju-port': [
    [34.8800, 128.9200], // 거제 동남 외해
    [34.4200, 128.2500], // 남해 외해
    [33.9500, 127.3500], // 여수/거문도 외해
    [33.6200, 126.6800], // 제주 동북 진입
  ],
  'busan-port->hakata-port': [
    [34.7200, 129.3200], // 대한해협 서수도
    [34.2200, 129.5500], // 쓰시마 동측 해협
    [33.8500, 130.0500], // 겐카이나다 진입
  ],
  'pohang-port->ulleung-port': [
    [36.1800, 129.6500], // 영일만 외해
    [36.8500, 130.2800], // 동해 항로 중간점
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

async function fetchOsrmDrivingRoute(
  origin: { lat: number; lng: number },
  destination: { lat: number; lng: number },
  signal?: AbortSignal
): Promise<LatLng[] | null> {
  const cacheKey = `${origin.lat.toFixed(4)},${origin.lng.toFixed(4)}->${destination.lat.toFixed(4)},${destination.lng.toFixed(4)}`;
  const cached = osrmCache.get(cacheKey);
  if (cached) return cached;

  const url = `https://router.project-osrm.org/route/v1/driving/${origin.lng},${origin.lat};${destination.lng},${destination.lat}?overview=full&geometries=geojson`;

  const timeoutController = new AbortController();
  const timeoutId = window.setTimeout(() => timeoutController.abort(), 4500);

  const onAbort = () => timeoutController.abort();
  signal?.addEventListener('abort', onAbort);

  try {
    const res = await fetch(url, { signal: timeoutController.signal });
    if (!res.ok) return null;
    const data = await res.json();
    const coords: Array<[number, number]> | undefined = data?.routes?.[0]?.geometry?.coordinates;
    if (!coords || coords.length < 2) return null;

    // GeoJSON is [lng, lat] -> convert to [lat, lng]
    const latLngs: LatLng[] = coords.map(([lng, lat]) => [lat, lng]);
    osrmCache.set(cacheKey, latLngs);
    return latLngs;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timeoutId);
    signal?.removeEventListener('abort', onAbort);
  }
}

/**
 * Resolves the best available physical corridor for the journey:
 * - Bus: Real highway/road geometry via OSRM (falls back to straight line if offline)
 * - Train: Curated rail corridor waypoints along major trunk lines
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
      routeSource: '기본 경로 (오프라인 폴백)',
    };
  }

  if (journey.mode === 'train') {
    const waypoints = lookupCorridorWaypoints(
      RAIL_CORRIDOR_WAYPOINTS,
      journey.origin.id,
      journey.destination.id
    );
    if (waypoints) {
      return {
        points: interpolatePolylineSegments([originPt, ...waypoints, destPt], 8),
        routeSource: '철도 간선 경유역 노선',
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
