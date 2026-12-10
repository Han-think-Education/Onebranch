import { HUB_POINTS } from './hubs';
import type { TicketJourney, TransportMode, VehicleGradeId } from '../types/navigation';

export interface TimetableEntry {
  code: string;
  aliases: string[];
  mode: TransportMode;
  grade: VehicleGradeId;
  originId: string;
  destinationId: string;
  durationMin: number;
  label: string;
}

export const TIMETABLE_ENTRIES: TimetableEntry[] = [
  {
    code: 'KTX 101',
    aliases: ['ktx101', '101'],
    mode: 'train',
    grade: 'ktx_srt',
    originId: 'seoul-stn',
    destinationId: 'busan-stn',
    durationMin: 160,
    label: '서울역 → 부산역',
  },
  {
    code: 'KTX 102',
    aliases: ['ktx102', '102'],
    mode: 'train',
    grade: 'ktx_srt',
    originId: 'busan-stn',
    destinationId: 'seoul-stn',
    durationMin: 160,
    label: '부산역 → 서울역',
  },
  {
    code: 'SRT 301',
    aliases: ['srt301', '301'],
    mode: 'train',
    grade: 'ktx_srt',
    originId: 'suseo-stn',
    destinationId: 'busan-stn',
    durationMin: 145,
    label: '수서역 → 부산역',
  },
  {
    code: 'KTX 801',
    aliases: ['ktx801', '801'],
    mode: 'train',
    grade: 'ktx_srt',
    originId: 'seoul-stn',
    destinationId: 'gangneung-stn',
    durationMin: 115,
    label: '서울역 → 강릉역',
  },
  {
    code: 'ITX-청춘 2015',
    aliases: ['itx2015', '2015', 'itx-청춘2015'],
    mode: 'train',
    grade: 'itx',
    originId: 'yongsan-stn',
    destinationId: 'chuncheon-stn',
    durationMin: 75,
    label: '용산역 → 춘천역',
  },
  {
    code: '무궁화 1209',
    aliases: ['무궁화1209', '1209'],
    mode: 'train',
    grade: 'mugunghwa',
    originId: 'seoul-stn',
    destinationId: 'daejeon-stn',
    durationMin: 120,
    label: '서울역 → 대전역',
  },
  {
    code: 'KE 1205',
    aliases: ['ke1205', '1205'],
    mode: 'flight',
    grade: 'domestic_flight',
    originId: 'gmp-apt',
    destinationId: 'cju-apt',
    durationMin: 70,
    label: '김포공항 → 제주공항',
  },
  {
    code: 'OZ 102',
    aliases: ['oz102'],
    mode: 'flight',
    grade: 'intl_flight',
    originId: 'icn-apt',
    destinationId: 'nrt-apt',
    durationMin: 145,
    label: '인천공항 → 도쿄 나리타',
  },
  {
    code: '고속 4102',
    aliases: ['고속4102', '4102'],
    mode: 'bus',
    grade: 'express_bus',
    originId: 'seoul-exp',
    destinationId: 'gangneung-exp',
    durationMin: 160,
    label: '서울경부 → 강릉고속',
  },
  {
    code: '시외 701',
    aliases: ['시외701', '701'],
    mode: 'bus',
    grade: 'intercity_bus',
    originId: 'dongseoul-exp',
    destinationId: 'sokcho-bus',
    durationMin: 140,
    label: '동서울 → 속초시외',
  },
  {
    code: '퀸제누비아',
    aliases: ['제누비아', 'queen'],
    mode: 'ferry',
    grade: 'coastal_ferry',
    originId: 'mokpo-port',
    destinationId: 'jeju-port',
    durationMin: 270,
    label: '목포항 → 제주항',
  },
];

export function lookupByTicketCode(
  query: string,
  customDepartureTime?: string,
  now = new Date()
): TicketJourney | null {
  const normalized = query.replace(/\s+/g, '').toLowerCase();
  if (!normalized) return null;

  const entry = TIMETABLE_ENTRIES.find(
    (item) =>
      normalized.includes(item.code.replace(/\s+/g, '').toLowerCase()) ||
      item.aliases.some((alias) => normalized.includes(alias))
  );

  if (!entry) return null;

  const origin = HUB_POINTS.find((h) => h.id === entry.originId);
  const destination = HUB_POINTS.find((h) => h.id === entry.destinationId);
  if (!origin || !destination) return null;

  let depMs = now.getTime() - 20 * 60_000;
  if (customDepartureTime) {
    const match = customDepartureTime.match(/^(\d{1,2}):(\d{2})$/);
    if (match) {
      const d = new Date(now);
      d.setHours(Number(match[1]), Number(match[2]), 0, 0);
      depMs = d.getTime();
    }
  }

  return {
    id: `lookup-${entry.code}-${Date.now()}`,
    mode: entry.mode,
    grade: entry.grade,
    routeCode: entry.code,
    origin,
    destination,
    departureTime: new Date(depMs).toISOString(),
    arrivalTime: new Date(depMs + entry.durationMin * 60_000).toISOString(),
  };
}
