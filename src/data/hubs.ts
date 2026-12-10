import type {
  HubPoint,
  ModeMeta,
  TicketJourney,
  TransportMode,
  VehicleGradeId,
  VehicleGradeMeta,
} from '../types/navigation';

export const MODE_META: Record<TransportMode, ModeMeta> = {
  train: {
    id: 'train',
    label: '기차 (KTX·ITX·무궁화)',
    englishLabel: 'Rail',
    color: '#2563eb',
    accentBg: 'rgba(37, 99, 235, 0.14)',
    defaultSpeedKmh: 240,
    speedUnit: 'km/h',
  },
  flight: {
    id: 'flight',
    label: '비행기',
    englishLabel: 'Flight',
    color: '#0284c7',
    accentBg: 'rgba(2, 132, 199, 0.14)',
    defaultSpeedKmh: 820,
    speedUnit: 'km/h',
  },
  bus: {
    id: 'bus',
    label: '고속·시외버스',
    englishLabel: 'Bus',
    color: '#16a34a',
    accentBg: 'rgba(22, 163, 74, 0.14)',
    defaultSpeedKmh: 95,
    speedUnit: 'km/h',
  },
  ferry: {
    id: 'ferry',
    label: '여객선 / 배',
    englishLabel: 'Ferry',
    color: '#7c3aed',
    accentBg: 'rgba(124, 58, 237, 0.14)',
    defaultSpeedKmh: 42,
    speedUnit: 'km/h',
  },
};

export const VEHICLE_GRADES: Record<VehicleGradeId, VehicleGradeMeta> = {
  ktx_srt: {
    id: 'ktx_srt',
    mode: 'train',
    label: 'KTX / SRT',
    avgSpeedKmh: 265,
    sampleCode: 'KTX 101',
  },
  itx: {
    id: 'itx',
    mode: 'train',
    label: 'ITX-새마을 / 청춘',
    avgSpeedKmh: 145,
    sampleCode: 'ITX 2015',
  },
  mugunghwa: {
    id: 'mugunghwa',
    mode: 'train',
    label: '무궁화호 / 누리로',
    avgSpeedKmh: 105,
    sampleCode: '무궁화 1209',
  },
  domestic_flight: {
    id: 'domestic_flight',
    mode: 'flight',
    label: '국내선 항공',
    avgSpeedKmh: 760,
    sampleCode: 'KE 1205',
  },
  intl_flight: {
    id: 'intl_flight',
    mode: 'flight',
    label: '국제선 항공',
    avgSpeedKmh: 860,
    sampleCode: 'OZ 102',
  },
  express_bus: {
    id: 'express_bus',
    mode: 'bus',
    label: '고속버스 (우등·프리미엄)',
    avgSpeedKmh: 95,
    sampleCode: '고속 4102',
  },
  intercity_bus: {
    id: 'intercity_bus',
    mode: 'bus',
    label: '시외버스',
    avgSpeedKmh: 76,
    sampleCode: '시외 701',
  },
  coastal_ferry: {
    id: 'coastal_ferry',
    mode: 'ferry',
    label: '연안여객선 / 카페리',
    avgSpeedKmh: 38,
    sampleCode: '퀸제누비아',
  },
  fast_ferry: {
    id: 'fast_ferry',
    mode: 'ferry',
    label: '쾌속선',
    avgSpeedKmh: 65,
    sampleCode: '엘도라도',
  },
};

export function getGradesForMode(mode: TransportMode): VehicleGradeMeta[] {
  return Object.values(VEHICLE_GRADES).filter((g) => g.mode === mode);
}

export function getJourneyNominalSpeedKmh(journey: TicketJourney): number {
  if (journey.grade && VEHICLE_GRADES[journey.grade]) {
    return VEHICLE_GRADES[journey.grade].avgSpeedKmh;
  }
  return MODE_META[journey.mode].defaultSpeedKmh;
}

export const HUB_POINTS: HubPoint[] = [
  // Train stations (KTX / SRT / ITX / 무궁화)
  { id: 'seoul-stn', name: '서울역', code: 'SEO', lat: 37.5547, lng: 126.9707, mode: 'train', region: '서울' },
  { id: 'yongsan-stn', name: '용산역', code: 'YGS', lat: 37.5299, lng: 126.9648, mode: 'train', region: '서울' },
  { id: 'cheongnyangni-stn', name: '청량리역', code: 'CNL', lat: 37.5806, lng: 127.0468, mode: 'train', region: '서울' },
  { id: 'suseo-stn', name: '수서역 (SRT)', code: 'SSR', lat: 37.4875, lng: 127.1014, mode: 'train', region: '서울' },
  { id: 'gwangmyeong-stn', name: '광명역', code: 'GMG', lat: 37.4162, lng: 126.8845, mode: 'train', region: '경기' },
  { id: 'suwon-stn', name: '수원역', code: 'SWN', lat: 37.2657, lng: 127.0001, mode: 'train', region: '경기' },
  { id: 'cheonan-asan-stn', name: '천안아산역', code: 'CAA', lat: 36.7944, lng: 127.1045, mode: 'train', region: '충남' },
  { id: 'osong-stn', name: '오송역', code: 'OSG', lat: 36.6203, lng: 127.3274, mode: 'train', region: '충북' },
  { id: 'daejeon-stn', name: '대전역', code: 'DJN', lat: 36.3325, lng: 127.4342, mode: 'train', region: '대전' },
  { id: 'seodaejeon-stn', name: '서대전역', code: 'SDJ', lat: 36.3223, lng: 127.4036, mode: 'train', region: '대전' },
  { id: 'gimcheon-gumi-stn', name: '김천구미역', code: 'KCG', lat: 36.1135, lng: 128.1806, mode: 'train', region: '경북' },
  { id: 'dongdaegu-stn', name: '동대구역', code: 'DDG', lat: 35.8797, lng: 128.6285, mode: 'train', region: '대구' },
  { id: 'gyeongju-stn', name: '경주역', code: 'GYJ', lat: 35.7985, lng: 129.1397, mode: 'train', region: '경북' },
  { id: 'pohang-stn', name: '포항역', code: 'PHG', lat: 36.0717, lng: 129.3422, mode: 'train', region: '경북' },
  { id: 'ulsan-stn', name: '울산역', code: 'USN', lat: 35.5514, lng: 129.1386, mode: 'train', region: '울산' },
  { id: 'busan-stn', name: '부산역', code: 'BSN', lat: 35.1152, lng: 129.0422, mode: 'train', region: '부산' },
  { id: 'iksan-stn', name: '익산역', code: 'IKS', lat: 35.9403, lng: 126.9462, mode: 'train', region: '전북' },
  { id: 'jeonju-stn', name: '전주역', code: 'JNJ', lat: 35.8498, lng: 127.1618, mode: 'train', region: '전북' },
  { id: 'gwangju-stn', name: '광주송정역', code: 'GSJ', lat: 35.1375, lng: 126.7911, mode: 'train', region: '광주' },
  { id: 'mokpo-stn', name: '목포역', code: 'MPK', lat: 34.7912, lng: 126.3866, mode: 'train', region: '전남' },
  { id: 'yeosu-stn', name: '여수엑스포역', code: 'YSE', lat: 34.7529, lng: 127.7485, mode: 'train', region: '전남' },
  { id: 'wonju-stn', name: '원주역', code: 'WNJ', lat: 37.3728, lng: 127.9437, mode: 'train', region: '강원' },
  { id: 'chuncheon-stn', name: '춘천역 (ITX)', code: 'CHC', lat: 37.8849, lng: 127.7171, mode: 'train', region: '강원' },
  { id: 'gangneung-stn', name: '강릉역', code: 'GNG', lat: 37.7638, lng: 128.8992, mode: 'train', region: '강원' },
  { id: 'tokyo-stn', name: '도쿄역', code: 'TYO', lat: 35.6812, lng: 139.7671, mode: 'train', region: '일본' },

  // Airports
  { id: 'icn-apt', name: '인천국제공항', code: 'ICN', lat: 37.4602, lng: 126.4407, mode: 'flight', region: '인천' },
  { id: 'gmp-apt', name: '김포국제공항', code: 'GMP', lat: 37.5587, lng: 126.7945, mode: 'flight', region: '서울' },
  { id: 'cju-apt', name: '제주국제공항', code: 'CJU', lat: 33.5113, lng: 126.4930, mode: 'flight', region: '제주' },
  { id: 'pus-apt', name: '김해국제공항', code: 'PUS', lat: 35.1796, lng: 128.9382, mode: 'flight', region: '부산' },
  { id: 'cjj-apt', name: '청주국제공항', code: 'CJJ', lat: 36.7170, lng: 127.4991, mode: 'flight', region: '충북' },
  { id: 'tae-apt', name: '대구국제공항', code: 'TAE', lat: 35.8941, lng: 128.6589, mode: 'flight', region: '대구' },
  { id: 'nrt-apt', name: '도쿄 나리타공항', code: 'NRT', lat: 35.7720, lng: 140.3929, mode: 'flight', region: '일본' },
  { id: 'hnd-apt', name: '도쿄 하네다공항', code: 'HND', lat: 35.5494, lng: 139.7798, mode: 'flight', region: '일본' },
  { id: 'kix-apt', name: '오사카 간사이공항', code: 'KIX', lat: 34.4320, lng: 135.2304, mode: 'flight', region: '일본' },
  { id: 'bkk-apt', name: '방콕 수완나품공항', code: 'BKK', lat: 13.6900, lng: 100.7501, mode: 'flight', region: '태국' },

  // Express & Intercity Bus Terminals
  { id: 'seoul-exp', name: '서울경부고속터미널', code: 'EX-SEO', lat: 37.5049, lng: 127.0049, mode: 'bus', region: '서울' },
  { id: 'central-exp', name: '센트럴시티터미널', code: 'EX-CNT', lat: 37.5045, lng: 127.0022, mode: 'bus', region: '서울' },
  { id: 'dongseoul-exp', name: '동서울종합터미널', code: 'EX-DSE', lat: 37.5345, lng: 127.0942, mode: 'bus', region: '서울' },
  { id: 'nambu-bus', name: '서울남부터미널 (시외)', code: 'IC-NMB', lat: 37.4848, lng: 127.0158, mode: 'bus', region: '서울' },
  { id: 'incheon-bus', name: '인천종합터미널', code: 'IC-INC', lat: 37.4419, lng: 126.7005, mode: 'bus', region: '인천' },
  { id: 'suwon-bus', name: '수원버스터미널', code: 'IC-SWN', lat: 37.2507, lng: 127.0198, mode: 'bus', region: '경기' },
  { id: 'cheonan-bus', name: '천안종합터미널', code: 'EX-CHA', lat: 36.8195, lng: 127.1563, mode: 'bus', region: '충남' },
  { id: 'cheongju-bus', name: '청주시외·고속터미널', code: 'EX-CJJ', lat: 36.6256, lng: 127.4328, mode: 'bus', region: '충북' },
  { id: 'daejeon-exp', name: '대전복합터미널', code: 'EX-DJN', lat: 36.3507, lng: 127.4368, mode: 'bus', region: '대전' },
  { id: 'jeonju-bus', name: '전주고속버스터미널', code: 'EX-JNJ', lat: 35.8336, lng: 127.1292, mode: 'bus', region: '전북' },
  { id: 'gwangju-exp', name: '광주 유스퀘어', code: 'EX-GWJ', lat: 35.1601, lng: 126.8794, mode: 'bus', region: '광주' },
  { id: 'yeosu-bus', name: '여수종합버스터미널', code: 'EX-YSU', lat: 34.7565, lng: 127.7176, mode: 'bus', region: '전남' },
  { id: 'daegu-exp', name: '동대구복합터미널', code: 'EX-DDG', lat: 35.8777, lng: 128.6285, mode: 'bus', region: '대구' },
  { id: 'pohang-bus', name: '포항시외버스터미널', code: 'IC-PHG', lat: 36.0138, lng: 129.3496, mode: 'bus', region: '경북' },
  { id: 'busan-exp', name: '부산종합버스터미널', code: 'EX-BSN', lat: 35.2852, lng: 129.0955, mode: 'bus', region: '부산' },
  { id: 'busan-sasang-bus', name: '부산서부(사상)시외터미널', code: 'IC-SAS', lat: 35.1628, lng: 128.9838, mode: 'bus', region: '부산' },
  { id: 'chuncheon-bus', name: '춘천시외버스터미널', code: 'IC-CHC', lat: 37.8634, lng: 127.7178, mode: 'bus', region: '강원' },
  { id: 'sokcho-bus', name: '속초시외버스터미널', code: 'IC-SKC', lat: 38.2121, lng: 128.5907, mode: 'bus', region: '강원' },
  { id: 'gangneung-exp', name: '강릉고속·시외터미널', code: 'EX-GNG', lat: 37.7547, lng: 128.8789, mode: 'bus', region: '강원' },

  // Ferry Ports
  { id: 'mokpo-port', name: '목포항 여객터미널', code: 'MPK', lat: 34.7820, lng: 126.3826, mode: 'ferry', region: '전남' },
  { id: 'jeju-port', name: '제주항 연안여객터미널', code: 'JJP', lat: 33.5236, lng: 126.5413, mode: 'ferry', region: '제주' },
  { id: 'incheon-port', name: '인천항 연안여객터미널', code: 'ICP', lat: 37.4547, lng: 126.6012, mode: 'ferry', region: '인천' },
  { id: 'busan-port', name: '부산항 국제여객터미널', code: 'BSP', lat: 35.1157, lng: 129.0489, mode: 'ferry', region: '부산' },
  { id: 'pohang-port', name: '포항 여객선터미널', code: 'PHP', lat: 36.0489, lng: 129.3788, mode: 'ferry', region: '경북' },
  { id: 'ulleung-port', name: '울릉도 사동항', code: 'ULP', lat: 37.4660, lng: 130.8808, mode: 'ferry', region: '울릉' },
  { id: 'hakata-port', name: '후쿠오카 하카타항', code: 'HKT', lat: 33.6050, lng: 130.4050, mode: 'ferry', region: '일본' },
];

export function createDefaultJourneys(now = new Date()): TicketJourney[] {
  const offsetIso = (minutesOffset: number) =>
    new Date(now.getTime() + minutesOffset * 60_000).toISOString();

  const findHub = (id: string) => HUB_POINTS.find((h) => h.id === id)!;

  return [
    {
      id: 'preset-ktx',
      mode: 'train',
      grade: 'ktx_srt',
      routeCode: 'KTX 101',
      origin: findHub('seoul-stn'),
      destination: findHub('busan-stn'),
      departureTime: offsetIso(-45),
      arrivalTime: offsetIso(115),
    },
    {
      id: 'preset-itx',
      mode: 'train',
      grade: 'itx',
      routeCode: 'ITX-청춘 2015',
      origin: findHub('yongsan-stn'),
      destination: findHub('chuncheon-stn'),
      departureTime: offsetIso(-20),
      arrivalTime: offsetIso(55),
    },
    {
      id: 'preset-mugunghwa',
      mode: 'train',
      grade: 'mugunghwa',
      routeCode: '무궁화 1209',
      origin: findHub('seoul-stn'),
      destination: findHub('daejeon-stn'),
      departureTime: offsetIso(-35),
      arrivalTime: offsetIso(85),
    },
    {
      id: 'preset-flight',
      mode: 'flight',
      grade: 'domestic_flight',
      routeCode: 'KE 1205',
      origin: findHub('gmp-apt'),
      destination: findHub('cju-apt'),
      departureTime: offsetIso(-25),
      arrivalTime: offsetIso(45),
    },
    {
      id: 'preset-bus',
      mode: 'bus',
      grade: 'express_bus',
      routeCode: '고속 4102',
      origin: findHub('seoul-exp'),
      destination: findHub('gangneung-exp'),
      departureTime: offsetIso(-50),
      arrivalTime: offsetIso(110),
    },
    {
      id: 'preset-intercity-bus',
      mode: 'bus',
      grade: 'intercity_bus',
      routeCode: '시외 701',
      origin: findHub('dongseoul-exp'),
      destination: findHub('sokcho-bus'),
      departureTime: offsetIso(-40),
      arrivalTime: offsetIso(100),
    },
    {
      id: 'preset-ferry',
      mode: 'ferry',
      grade: 'coastal_ferry',
      routeCode: '퀸제누비아',
      origin: findHub('mokpo-port'),
      destination: findHub('jeju-port'),
      departureTime: offsetIso(-90),
      arrivalTime: offsetIso(180),
    },
  ];
}
