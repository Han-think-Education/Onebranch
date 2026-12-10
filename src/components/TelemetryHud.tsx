import React from 'react';
import {
  Bus,
  Compass,
  Crosshair,
  Pause,
  Plane,
  Play,
  Radio,
  RotateCcw,
  Ship,
  Ticket,
  TrainFront,
} from 'lucide-react';
import { MODE_META, VEHICLE_GRADES } from '../data/hubs';
import type { NavTelemetry, TicketJourney, TransportMode } from '../types/navigation';

interface TelemetryHudProps {
  journey: TicketJourney;
  telemetry: NavTelemetry;
  routeSource: string;
  followVehicle: boolean;
  onToggleFollow: () => void;
  isSimulating: boolean;
  onToggleSimulation: () => void;
  onResetSimulation: () => void;
  simulationProgress: number | null;
  onScrubSimulation: (progress: number) => void;
  preferSchedule: boolean;
  onTogglePreferSchedule: () => void;
  onOpenTicketModal: () => void;
}

function ModeIcon({ mode, size = 18 }: { mode: TransportMode; size?: number }) {
  switch (mode) {
    case 'train':
      return <TrainFront size={size} />;
    case 'flight':
      return <Plane size={size} />;
    case 'bus':
      return <Bus size={size} />;
    case 'ferry':
      return <Ship size={size} />;
  }
}

export const TelemetryHud: React.FC<TelemetryHudProps> = ({
  journey,
  telemetry,
  routeSource,
  followVehicle,
  onToggleFollow,
  isSimulating,
  onToggleSimulation,
  onResetSimulation,
  simulationProgress,
  onScrubSimulation,
  preferSchedule,
  onTogglePreferSchedule,
  onOpenTicketModal,
}) => {
  const meta = MODE_META[journey.mode];

  const sourceBadge =
    telemetry.source === 'gps'
      ? 'GPS 실시간'
      : telemetry.source === 'simulation'
        ? '시뮬레이션'
        : '시간표 보간';

  return (
    <>
      {/* Top Floating Header */}
      <header className="hud-top">
        <div className="hud-brand-row">
          <div className="brand-pill">
            <span className="brand-dot" style={{ backgroundColor: meta.color }} />
            <strong>OneBranch</strong>
            <span className="brand-sub">Multimodal Nav</span>
          </div>

          <button className="hud-action-btn" onClick={onOpenTicketModal}>
            <Ticket size={16} />
            <span>티켓 / 수단 변경</span>
          </button>
        </div>

        <div className="journey-banner" style={{ borderLeftColor: meta.color }}>
          <div className="journey-mode-chip" style={{ backgroundColor: meta.accentBg, color: meta.color }}>
            <ModeIcon mode={journey.mode} size={16} />
            <span>{journey.routeCode}</span>
            {journey.grade && VEHICLE_GRADES[journey.grade] && (
              <span style={{ opacity: 0.75, fontWeight: 500 }}>
                · {VEHICLE_GRADES[journey.grade].label}
              </span>
            )}
          </div>
          <div className="journey-route-text">
            <strong>{journey.origin.name}</strong>
            <span className="arrow">→</span>
            <strong>{journey.destination.name}</strong>
          </div>
          <span className={`source-pill source-${telemetry.source}`}>
            <Radio size={12} />
            {sourceBadge}
          </span>
        </div>
      </header>

      {/* Bottom Navigation Cockpit HUD */}
      <section className="hud-bottom">
        <div className="hud-status-line">
          {telemetry.statusText} · <span>{routeSource}</span>
        </div>

        <div className="hud-metrics-grid">
          <div className="metric-primary">
            <span className="metric-label">남은 거리</span>
            <div className="metric-value-lg">
              {telemetry.remainingKm.toLocaleString()}
              <small> km</small>
            </div>
            <span className="metric-sub">전체 {telemetry.totalKm.toLocaleString()} km 중</span>
          </div>

          <div className="metric-primary">
            <span className="metric-label">도착 예정</span>
            <div className="metric-value-lg" style={{ color: meta.color }}>
              {telemetry.etaLabel}
            </div>
            <span className="metric-sub">진행률 {telemetry.progressPercent}%</span>
          </div>

          <div className="metric-secondary">
            <div>
              <span className="metric-label">속도</span>
              <strong>{telemetry.speedKmh} km/h</strong>
            </div>
            <div>
              <span className="metric-label">방위각</span>
              <strong className="bearing-val">
                <Compass size={13} /> {telemetry.bearingDeg}°
              </strong>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="progress-track">
          <div
            className="progress-fill"
            style={{
              width: `${Math.min(100, Math.max(0, telemetry.progressPercent))}%`,
              backgroundColor: meta.color,
            }}
          />
        </div>

        {/* Simulation & Sensor Controls */}
        <div className="hud-controls">
          <button
            className={`ctrl-btn ${isSimulating ? 'active' : ''}`}
            onClick={onToggleSimulation}
            title="데모 주행 시뮬레이션"
          >
            {isSimulating ? <Pause size={15} /> : <Play size={15} />}
            <span>{isSimulating ? '시뮬레이션 일시정지' : '데모 주행'}</span>
          </button>

          {simulationProgress !== null && (
            <button className="ctrl-btn" onClick={onResetSimulation} title="실시간 모드로 복귀">
              <RotateCcw size={15} />
              <span>실시간 복귀</span>
            </button>
          )}

          <button
            className={`ctrl-btn ${preferSchedule ? 'active' : ''}`}
            onClick={onTogglePreferSchedule}
            title="GPS 음영/기내 모드 시 시간표 기반 보간 강제"
          >
            <span>{preferSchedule ? '시간표 보간 모드' : 'GPS 자동'}</span>
          </button>

          <button
            className={`ctrl-btn icon-only ${followVehicle ? 'active' : ''}`}
            onClick={onToggleFollow}
            title="내 위치 따라가기"
          >
            <Crosshair size={16} />
          </button>
        </div>

        {simulationProgress !== null && (
          <div className="sim-scrubber">
            <span>경로 탐색</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(simulationProgress * 100)}
              onChange={(e) => onScrubSimulation(Number(e.target.value) / 100)}
            />
            <span>{Math.round(simulationProgress * 100)}%</span>
          </div>
        )}
      </section>
    </>
  );
};
