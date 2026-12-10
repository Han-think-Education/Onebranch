import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MODE_META } from '../data/hubs';
import type { NavTelemetry, TicketJourney, TransportMode } from '../types/navigation';

interface NavMapProps {
  journey: TicketJourney;
  route: Array<[number, number]>;
  telemetry: NavTelemetry;
  followVehicle: boolean;
}

const MODE_GLYPHS: Record<TransportMode, string> = {
  train: '🚆',
  flight: '✈️',
  bus: '🚌',
  ferry: '🚢',
};

export const NavMap: React.FC<NavMapProps> = ({
  journey,
  route,
  telemetry,
  followVehicle,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const routeLayerRef = useRef<L.Polyline | null>(null);
  const traveledLayerRef = useRef<L.Polyline | null>(null);
  const originMarkerRef = useRef<L.CircleMarker | null>(null);
  const destMarkerRef = useRef<L.CircleMarker | null>(null);
  const vehicleMarkerRef = useRef<L.Marker | null>(null);

  const meta = MODE_META[journey.mode];

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      zoomControl: false,
      attributionControl: true,
    }).setView([telemetry.currentLat, telemetry.currentLng], 8);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    L.control.zoom({ position: 'topright' }).addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update route, origin, and destination when journey changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || route.length < 2) return;

    routeLayerRef.current?.remove();
    traveledLayerRef.current?.remove();
    originMarkerRef.current?.remove();
    destMarkerRef.current?.remove();

    const isDashed = journey.mode === 'flight' || journey.mode === 'ferry';

    routeLayerRef.current = L.polyline(route, {
      color: meta.color,
      weight: 4,
      opacity: 0.45,
      dashArray: isDashed ? '8 8' : undefined,
    }).addTo(map);

    originMarkerRef.current = L.circleMarker([journey.origin.lat, journey.origin.lng], {
      radius: 7,
      color: '#ffffff',
      weight: 2,
      fillColor: '#0f172a',
      fillOpacity: 1,
    })
      .bindTooltip(`출발: ${journey.origin.name}`, { direction: 'top' })
      .addTo(map);

    destMarkerRef.current = L.circleMarker(
      [journey.destination.lat, journey.destination.lng],
      {
        radius: 8,
        color: '#ffffff',
        weight: 2.5,
        fillColor: meta.color,
        fillOpacity: 1,
      }
    )
      .bindTooltip(`도착: ${journey.destination.name}`, { direction: 'top' })
      .addTo(map);

    const bounds = L.latLngBounds(route.map(([lat, lng]) => L.latLng(lat, lng)));
    map.fitBounds(bounds, { padding: [70, 70] });
  }, [journey, route, meta.color]);

  // Update live vehicle marker & traveled progress
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const splitIndex = Math.max(
      1,
      Math.min(route.length, Math.round((telemetry.progressPercent / 100) * (route.length - 1)) + 1)
    );
    const traveledSlice = route.slice(0, splitIndex);
    traveledSlice.push([telemetry.currentLat, telemetry.currentLng]);

    traveledLayerRef.current?.remove();
    traveledLayerRef.current = L.polyline(traveledSlice, {
      color: meta.color,
      weight: 5,
      opacity: 0.95,
    }).addTo(map);

    const icon = L.divIcon({
      className: 'onebranch-vehicle-icon',
      html: `
        <div class="vehicle-pulse" style="border-color: ${meta.color};">
          <div class="vehicle-badge" style="background: ${meta.color};">
            <span style="display:inline-block; transform: rotate(${journey.mode === 'flight' ? telemetry.bearingDeg - 45 : 0}deg)">
              ${MODE_GLYPHS[journey.mode]}
            </span>
          </div>
        </div>
      `,
      iconSize: [44, 44],
      iconAnchor: [22, 22],
    });

    if (!vehicleMarkerRef.current) {
      vehicleMarkerRef.current = L.marker([telemetry.currentLat, telemetry.currentLng], {
        icon,
        zIndexOffset: 1000,
      }).addTo(map);
    } else {
      vehicleMarkerRef.current.setLatLng([telemetry.currentLat, telemetry.currentLng]);
      vehicleMarkerRef.current.setIcon(icon);
    }

    if (followVehicle) {
      map.panTo([telemetry.currentLat, telemetry.currentLng], { animate: true, duration: 0.4 });
    }
  }, [telemetry, route, journey.mode, meta.color, followVehicle]);

  return <div ref={containerRef} className="nav-map-canvas" />;
};
