import React, { useMemo, useState } from 'react';
import { Bus, Plane, Ship, Sparkles, TrainFront, X } from 'lucide-react';
import { getGradesForMode, HUB_POINTS, MODE_META, VEHICLE_GRADES } from '../data/hubs';
import type { TicketJourney, TransportMode, VehicleGradeId } from '../types/navigation';
import { distanceKm } from '../utils/geo';
import { parseTicketText } from '../utils/ticketParser';

interface TicketModalProps {
  isOpen: boolean;
  presets: TicketJourney[];
  activeJourneyId: string;
  onSelectJourney: (journey: TicketJourney) => void;
  onClose: () => void;
}

const MODE_LIST: TransportMode[] = ['train', 'flight', 'bus', 'ferry'];

function ModeGlyph({ mode }: { mode: TransportMode }) {
  switch (mode) {
    case 'train':
      return <TrainFront size={16} />;
    case 'flight':
      return <Plane size={16} />;
    case 'bus':
      return <Bus size={16} />;
    case 'ferry':
      return <Ship size={16} />;
  }
}

function estimateDurationMinutes(
  originId: string,
  destId: string,
  gradeId: VehicleGradeId
): number {
  const origin = HUB_POINTS.find((h) => h.id === originId);
  const dest = HUB_POINTS.find((h) => h.id === destId);
  const grade = VEHICLE_GRADES[gradeId];
  if (!origin || !dest || !grade) return 120;
  const km = distanceKm(origin.lat, origin.lng, dest.lat, dest.lng);
  return Math.max(20, Math.round((km / grade.avgSpeedKmh) * 60));
}

export const TicketModal: React.FC<TicketModalProps> = ({
  isOpen,
  presets,
  activeJourneyId,
  onSelectJourney,
  onClose,
}) => {
  const [rawTicket, setRawTicket] = useState('');
  const [parseError, setParseError] = useState('');

  const [mode, setMode] = useState<TransportMode>('train');
  const gradesForMode = useMemo(() => getGradesForMode(mode), [mode]);
  const [grade, setGrade] = useState<VehicleGradeId>('ktx_srt');
  const modeHubs = useMemo(() => HUB_POINTS.filter((h) => h.mode === mode), [mode]);
  const [originId, setOriginId] = useState<string>('seoul-stn');
  const [destId, setDestId] = useState<string>('busan-stn');
  const [routeCode, setRouteCode] = useState<string>('KTX 101');
  const [durationMin, setDurationMin] = useState<number>(150);

  if (!isOpen) return null;

  const handleModeChange = (nextMode: TransportMode) => {
    setMode(nextMode);
    const filteredHubs = HUB_POINTS.filter((h) => h.mode === nextMode);
    const nextOrigin = filteredHubs[0]?.id ?? '';
    const nextDest = filteredHubs[1]?.id ?? nextOrigin;
    setOriginId(nextOrigin);
    setDestId(nextDest);

    const nextGrades = getGradesForMode(nextMode);
    const defaultGrade = nextGrades[0];
    if (defaultGrade) {
      setGrade(defaultGrade.id);
      setRouteCode(defaultGrade.sampleCode);
      setDurationMin(estimateDurationMinutes(nextOrigin, nextDest, defaultGrade.id));
    }
  };

  const handleGradeChange = (nextGradeId: VehicleGradeId) => {
    setGrade(nextGradeId);
    const meta = VEHICLE_GRADES[nextGradeId];
    if (meta) {
      setRouteCode(meta.sampleCode);
      setDurationMin(estimateDurationMinutes(originId, destId, nextGradeId));
    }
  };

  const handleOriginOrDestChange = (nextOrigin: string, nextDest: string) => {
    setOriginId(nextOrigin);
    setDestId(nextDest);
    setDurationMin(estimateDurationMinutes(nextOrigin, nextDest, grade));
  };

  const handleParseTicket = () => {
    const parsed = parseTicketText(rawTicket);
    if (!parsed) {
      setParseError(
        '출발지·도착지 역/공항/터미널/항구 이름 2곳을 포함해 주세요. (예: ITX-청춘 용산 춘천, 시외버스 동서울 속초)'
      );
      return;
    }
    setParseError('');
    onSelectJourney(parsed);
    onClose();
  };

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const origin = HUB_POINTS.find((h) => h.id === originId);
    const destination = HUB_POINTS.find((h) => h.id === destId);
    if (!origin || !destination || origin.id === destination.id) return;

    const now = new Date();
    const dep = new Date(now.getTime() - 10 * 60_000).toISOString();
    const arr = new Date(now.getTime() + Math.max(10, durationMin - 10) * 60_000).toISOString();

    onSelectJourney({
      id: `custom-${Date.now()}`,
      mode,
      grade,
      routeCode: routeCode.trim() || VEHICLE_GRADES[grade].label,
      origin,
      destination,
      departureTime: dep,
      arrivalTime: arr,
    });
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>티켓 / 이동수단 설정</h2>
            <p>티켓 문구를 붙여넣거나 교통수단·등급별 노선을 선택하세요.</p>
          </div>
          <button className="close-btn" onClick={onClose} aria-label="닫기">
            <X size={20} />
          </button>
        </div>

        {/* Smart Text Parser */}
        <div className="ticket-parser-box">
          <label className="section-label">
            <Sparkles size={14} />
            <span>예매 문자 / 티켓 텍스트 자동 인식</span>
          </label>
          <div className="parser-row">
            <input
              type="text"
              placeholder="예: ITX-청춘 용산 -> 춘천 14:00 ~ 15:15 / 시외버스 동서울 속초"
              value={rawTicket}
              onChange={(e) => setRawTicket(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleParseTicket()}
            />
            <button type="button" className="primary-btn" onClick={handleParseTicket}>
              인식
            </button>
          </div>
          {parseError && <div className="error-text">{parseError}</div>}
        </div>

        {/* Quick Presets */}
        <div className="modal-section">
          <div className="section-label">빠른 샘플 노선 (KTX·ITX·무궁화·고속·시외·항공·해운)</div>
          <div className="preset-grid">
            {presets.map((p) => {
              const meta = MODE_META[p.mode];
              const active = p.id === activeJourneyId;
              return (
                <button
                  key={p.id}
                  type="button"
                  className={`preset-card ${active ? 'active' : ''}`}
                  style={active ? { borderColor: meta.color } : undefined}
                  onClick={() => {
                    onSelectJourney(p);
                    onClose();
                  }}
                >
                  <div className="preset-top" style={{ color: meta.color }}>
                    <ModeGlyph mode={p.mode} />
                    <span>{p.routeCode}</span>
                  </div>
                  <div className="preset-route">
                    {p.origin.name} → {p.destination.name}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Manual Builder */}
        <form className="modal-section" onSubmit={handleCreateCustom}>
          <div className="section-label">직접 경로 만들기</div>

          <div className="mode-tabs">
            {MODE_LIST.map((m) => (
              <button
                key={m}
                type="button"
                className={`mode-tab ${mode === m ? 'active' : ''}`}
                style={
                  mode === m
                    ? { backgroundColor: MODE_META[m].color, color: '#fff', borderColor: MODE_META[m].color }
                    : undefined
                }
                onClick={() => handleModeChange(m)}
              >
                <ModeGlyph mode={m} />
                <span>{MODE_META[m].label}</span>
              </button>
            ))}
          </div>

          <div className="form-grid">
            <label>
              <span>세부 등급</span>
              <select
                value={grade}
                onChange={(e) => handleGradeChange(e.target.value as VehicleGradeId)}
              >
                {gradesForMode.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.label} (평균 {g.avgSpeedKmh}km/h)
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span>편명 / 열차번호</span>
              <input
                type="text"
                value={routeCode}
                onChange={(e) => setRouteCode(e.target.value)}
                placeholder="예: ITX 2015 / 무궁화 1209"
              />
            </label>

            <label>
              <span>출발지</span>
              <select
                value={originId}
                onChange={(e) => handleOriginOrDestChange(e.target.value, destId)}
              >
                {modeHubs.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name} {h.code ? `(${h.code})` : ''}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span>도착지</span>
              <select
                value={destId}
                onChange={(e) => handleOriginOrDestChange(originId, e.target.value)}
              >
                {modeHubs.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name} {h.code ? `(${h.code})` : ''}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span>예상 소요 (분)</span>
              <input
                type="number"
                min={10}
                max={1440}
                value={durationMin}
                onChange={(e) => setDurationMin(Number(e.target.value))}
              />
            </label>
          </div>

          <button type="submit" className="primary-btn full-width">
            이 경로로 내비게이션 시작
          </button>
        </form>
      </div>
    </div>
  );
};
