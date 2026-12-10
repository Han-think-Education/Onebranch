import { useEffect, useMemo, useState } from 'react';
import { NavMap } from './components/NavMap';
import { TelemetryHud } from './components/TelemetryHud';
import { TicketModal } from './components/TicketModal';
import { createDefaultJourneys } from './data/hubs';
import type { TicketJourney } from './types/navigation';
import { buildRoutePoints, computeTelemetry } from './utils/geo';
import { resolveJourneyRoute } from './utils/routing';

function App() {
  const presets = useMemo(() => createDefaultJourneys(), []);
  const [activeJourney, setActiveJourney] = useState<TicketJourney>(presets[0]);
  const [isTicketModalOpen, setIsTicketModalOpen] = useState(false);

  const [gpsPosition, setGpsPosition] = useState<{
    lat: number;
    lng: number;
    speedMps: number | null;
  } | null>(null);

  const [preferSchedule, setPreferSchedule] = useState(false);
  const [followVehicle, setFollowVehicle] = useState(true);

  // Start in live GPS / Schedule tracking by default; users can toggle Demo Simulation anytime
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationProgress, setSimulationProgress] = useState<number | null>(null);
  const [tickNow, setTickNow] = useState(() => new Date());

  // Watch browser GPS
  useEffect(() => {
    if (!('geolocation' in navigator)) return;
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setGpsPosition({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          speedMps: pos.coords.speed,
        });
      },
      () => {
        // Silently fall back to schedule interpolation or simulation when GPS is denied/unavailable
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  // Periodic clock tick for schedule interpolation
  useEffect(() => {
    const timer = window.setInterval(() => setTickNow(new Date()), 5000);
    return () => window.clearInterval(timer);
  }, []);

  // Simulation loop
  useEffect(() => {
    if (!isSimulating) return;
    const interval = window.setInterval(() => {
      setSimulationProgress((prev) => {
        const current = prev ?? 0;
        const next = current + 0.006;
        return next >= 1 ? 0 : next;
      });
    }, 250);
    return () => window.clearInterval(interval);
  }, [isSimulating]);

  const [route, setRoute] = useState<Array<[number, number]>>(() =>
    buildRoutePoints(activeJourney.origin, activeJourney.destination, activeJourney.mode, 64)
  );
  const [routeSource, setRouteSource] = useState<string>('경로 계산 중...');

  useEffect(() => {
    const controller = new AbortController();
    // Immediately set baseline route while async corridor (e.g. OSRM) loads
    setRoute(
      buildRoutePoints(activeJourney.origin, activeJourney.destination, activeJourney.mode, 64)
    );

    resolveJourneyRoute(activeJourney, controller.signal).then((resolved) => {
      if (!controller.signal.aborted) {
        setRoute(resolved.points);
        setRouteSource(resolved.routeSource);
      }
    });

    return () => controller.abort();
  }, [activeJourney]);

  const telemetry = useMemo(
    () =>
      computeTelemetry({
        journey: activeJourney,
        route,
        gpsPosition,
        preferSchedule,
        simulationProgress,
        now: tickNow,
      }),
    [activeJourney, route, gpsPosition, preferSchedule, simulationProgress, tickNow]
  );

  const handleSelectJourney = (journey: TicketJourney) => {
    setActiveJourney(journey);
    setSimulationProgress(null);
    setIsSimulating(false);
  };

  const handleToggleSimulation = () => {
    if (simulationProgress === null) {
      setSimulationProgress(0.1);
      setIsSimulating(true);
    } else {
      setIsSimulating((prev) => !prev);
    }
  };

  const handleResetSimulation = () => {
    setIsSimulating(false);
    setSimulationProgress(null);
  };

  return (
    <main className="app-shell">
      <NavMap
        journey={activeJourney}
        route={route}
        telemetry={telemetry}
        followVehicle={followVehicle}
      />

      <TelemetryHud
        journey={activeJourney}
        telemetry={telemetry}
        routeSource={routeSource}
        followVehicle={followVehicle}
        onToggleFollow={() => setFollowVehicle((v) => !v)}
        isSimulating={isSimulating}
        onToggleSimulation={handleToggleSimulation}
        onResetSimulation={handleResetSimulation}
        simulationProgress={simulationProgress}
        onScrubSimulation={(val) => {
          setIsSimulating(false);
          setSimulationProgress(val);
        }}
        preferSchedule={preferSchedule}
        onTogglePreferSchedule={() => setPreferSchedule((v) => !v)}
        onOpenTicketModal={() => setIsTicketModalOpen(true)}
      />

      <TicketModal
        isOpen={isTicketModalOpen}
        presets={presets}
        activeJourneyId={activeJourney.id}
        onSelectJourney={handleSelectJourney}
        onClose={() => setIsTicketModalOpen(false)}
      />
    </main>
  );
}

export default App;
