import { HUB_POINTS, getJourneyNominalSpeedKmh } from '../data/hubs';
import { lookupByTicketCode } from '../data/timetable';
import type { HubPoint, TicketJourney, TransportMode, VehicleGradeId } from '../types/navigation';

function detectModeAndGrade(text: string): { mode: TransportMode; grade: VehicleGradeId } {
  const lower = text.toLowerCase();

  if (/(ktx|srt)/.test(lower)) return { mode: 'train', grade: 'ktx_srt' };
  if (/(itx|새마을|청춘)/.test(lower)) return { mode: 'train', grade: 'itx' };
  if (/(무궁화|누리로)/.test(lower)) return { mode: 'train', grade: 'mugunghwa' };
  if (/(열차|기차|역)/.test(lower)) return { mode: 'train', grade: 'ktx_srt' };

  if (/(국제선|나리타|하네다|간사이|방콕|nrt|hnd|kix|bkk)/.test(lower)) {
    return { mode: 'flight', grade: 'intl_flight' };
  }
  if (/(항공|비행기|공항|ke\s?\d+|oz\s?\d+|7c\s?\d+|lj\s?\d+|tw\s?\d+|bx\s?\d+)/i.test(lower)) {
    return { mode: 'flight', grade: 'domestic_flight' };
  }

  if (/(쾌속선|엘도라도)/.test(lower)) return { mode: 'ferry', grade: 'fast_ferry' };
  if (/(여객선|페리|선박|항|배|크루즈|제누비아)/.test(lower)) {
    return { mode: 'ferry', grade: 'coastal_ferry' };
  }

  if (/(시외버스|시외|남부터미널|사상|속초)/.test(lower)) {
    return { mode: 'bus', grade: 'intercity_bus' };
  }
  if (/(고속버스|우등|프리미엄|터미널|버스)/.test(lower)) {
    return { mode: 'bus', grade: 'express_bus' };
  }

  return { mode: 'train', grade: 'ktx_srt' };
}

function findMatchingHubs(text: string, preferredMode: TransportMode): HubPoint[] {
  const normalized = text.replace(/\s+/g, '').toLowerCase();
  const matches: Array<{ hub: HubPoint; index: number }> = [];

  for (const hub of HUB_POINTS) {
    const shortName = hub.name
      .replace(
        /(역|국제공항|고속·시외터미널|고속버스터미널|종합버스터미널|시외버스터미널|종합터미널|복합터미널|여객터미널|연안여객터미널|국제여객터미널|\(SRT\)|\(ITX\)|\(시외\)|\(사상\))/g,
        ''
      )
      .trim();
    const candidates = [hub.name, shortName, hub.code ?? ''].filter(Boolean);

    for (const candidate of candidates) {
      const idx = normalized.indexOf(candidate.replace(/\s+/g, '').toLowerCase());
      if (idx !== -1) {
        matches.push({ hub, index: idx });
        break;
      }
    }
  }

  matches.sort((a, b) => {
    if (a.index !== b.index) return a.index - b.index;
    if (a.hub.mode === preferredMode && b.hub.mode !== preferredMode) return -1;
    if (b.hub.mode === preferredMode && a.hub.mode !== preferredMode) return 1;
    return 0;
  });

  const unique: HubPoint[] = [];
  for (const m of matches) {
    if (!unique.some((u) => u.id === m.hub.id)) {
      unique.push(m.hub);
    }
  }
  return unique;
}

/**
 * Parses freeform ticket text such as:
 * "ITX-청춘 용산 -> 춘천 14:00 ~ 15:15", "무궁화호 서울 대전", "시외버스 동서울 속초"
 */
export function parseTicketText(rawText: string, now = new Date()): TicketJourney | null {
  const text = rawText.trim();
  if (!text) return null;

  const timeMatches = [...text.matchAll(/\b(\d{1,2}):(\d{2})\b/g)];
  const toTodayIso = (h: number, m: number) => {
    const d = new Date(now);
    d.setHours(h, m, 0, 0);
    return d.toISOString();
  };

  const { mode, grade } = detectModeAndGrade(text);
  const hubs = findMatchingHubs(text, mode);

  // If user entered only a ticket/train/flight code (e.g. "KTX 101" or "KE1205 14:30")
  if (hubs.length < 2) {
    const firstTime = timeMatches[0] ? `${timeMatches[0][1]}:${timeMatches[0][2]}` : undefined;
    const lookedUp = lookupByTicketCode(text, firstTime, now);
    if (lookedUp) {
      if (timeMatches.length >= 2) {
        lookedUp.departureTime = toTodayIso(Number(timeMatches[0][1]), Number(timeMatches[0][2]));
        lookedUp.arrivalTime = toTodayIso(Number(timeMatches[1][1]), Number(timeMatches[1][2]));
      }
      return lookedUp;
    }
    return null;
  }

  const origin = hubs[0];
  const destination = hubs[1];
  const effectiveMode = origin.mode === destination.mode ? origin.mode : mode;

  const codeMatch = text.match(
    /\b([A-Z]{2,3}\s?\d{2,4}|KTX\s?\d+|SRT\s?\d+|ITX(?:-[가-힣]+)?\s?\d*|무궁화호?\s?\d*|누리로\s?\d*|우등\s?\d*|고속\s?\d*|시외\s?\d*)\b/i
  );
  const routeCode = codeMatch ? codeMatch[1].toUpperCase() : `${effectiveMode.toUpperCase()} 01`;

  let departureTime = new Date(now.getTime() - 15 * 60_000).toISOString();
  const draftJourney: TicketJourney = {
    id: `ticket-${Date.now()}`,
    mode: effectiveMode,
    grade,
    routeCode,
    origin,
    destination,
    departureTime,
    arrivalTime: now.toISOString(),
  };

  const nominalSpeed = getJourneyNominalSpeedKmh(draftJourney);
  const defaultDurationMin = Math.max(40, Math.round((220 / nominalSpeed) * 60));

  let arrivalTime = new Date(now.getTime() + defaultDurationMin * 60_000).toISOString();

  if (timeMatches.length >= 2) {
    departureTime = toTodayIso(Number(timeMatches[0][1]), Number(timeMatches[0][2]));
    arrivalTime = toTodayIso(Number(timeMatches[1][1]), Number(timeMatches[1][2]));
  } else if (timeMatches.length === 1) {
    departureTime = toTodayIso(Number(timeMatches[0][1]), Number(timeMatches[0][2]));
    arrivalTime = new Date(
      new Date(departureTime).getTime() + defaultDurationMin * 60_000
    ).toISOString();
  }

  return {
    ...draftJourney,
    departureTime,
    arrivalTime,
  };
}
