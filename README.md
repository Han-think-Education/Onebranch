# OneBranch

> **One origin, branching out across every mode of transport.**  
> 기차(KTX·SRT·ITX·무궁화) · 비행기 · 고속/시외버스 · 여객선 티켓/노선 기반 통합 이동수단 내비게이션 (Open-Source PWA)

---

## Why OneBranch?

Most navigation apps are built exclusively for **cars on roads**.  
When you board a **train, airplane, express/intercity bus, or ferry**, you rarely get a unified cockpit HUD showing your live position along the route, remaining distance (`km`), progress (`%`), speed, and ETA.

**OneBranch** aims to give every passenger—regardless of transport mode—the same clean, real-time navigation experience from a single open-source web app (PWA).

---

## Key Features (v0.1.0)

- **4-Mode + Grade-Aware Navigation HUD:**
  - 🚆 **Rail:** KTX / SRT (`265 km/h`), ITX-새마을 / 청춘 (`145 km/h`), 무궁화호 / 누리로 (`105 km/h`)
  - ✈️ **Flight:** Domestic (`760 km/h`) & International (`860 km/h`) with curved air corridor visualization
  - 🚌 **Bus:** Express Bus (`95 km/h`) & Intercity Bus (`76 km/h`)
  - 🚢 **Ferry:** Coastal Ferry (`38 km/h`) & Fast Ferry (`65 km/h`)
- **Hybrid Telemetry Engine (`GPS` + `Schedule Dead Reckoning`):**
  - Snaps live GPS coordinates onto the route polyline to compute remaining `km`, speed, bearing, and ETA.
  - Automatically falls back to **schedule-based interpolation** in tunnels or airplane mode when GPS is unavailable.
  - Includes a **Demo Simulation Mode** with a scrubber so anyone can test routes from their desk.
- **Smart Ticket Text Parser:**
  - Paste booking text like `"ITX-청춘 용산 -> 춘천 14:00 ~ 15:15"` or `"시외버스 동서울 속초"` to auto-detect mode, grade, hubs, and schedule.
- **Installable PWA:**
  - Works on desktop and mobile browsers, and can be added to your phone's home screen.

---

## Getting Started

```bash
npm install
npm run dev
```

Windows users can also double-click `start-onebranch.bat` and `stop-onebranch.bat` in the project root.

### Production Build

```bash
npm run build
```

---

## GitHub Pages Deployment

This repository includes `.github/workflows/deploy.yml`.  
Once pushed to `main`, enable **Settings → Pages → Source: GitHub Actions** in your GitHub repository to publish a live demo URL automatically.

---

## Roadmap & Contributing

Contributions are warmly welcome! Good places to start:

- [ ] Add more stations, airports, bus terminals, and ferry ports in `src/data/hubs.ts`
- [ ] Integrate OpenStreetMap (OSM) real railway/highway polylines instead of straight segments
- [ ] Connect public transit APIs (e.g., Korea TAGO API, GTFS-RT, or flight tracking feeds)
- [ ] Multi-leg multimodal trips (Walk → Train → Airport Bus → Flight)

## License

[MIT](./LICENSE)
