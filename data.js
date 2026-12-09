// National Weather Big Data Analytics Platform — Telemetry & Domain Dataset

const INDIA_OUTLINE_COORDS = [
  [37.0, 74.5], [35.8, 77.6], [34.5, 79.0], [32.7, 78.6], [31.2, 78.2],
  [30.0, 80.2], [28.7, 80.5], [27.5, 83.2], [26.8, 86.8], [27.9, 88.1],
  [27.2, 88.9], [26.8, 89.8], [26.8, 92.0], [28.2, 94.5], [29.2, 96.2],
  [27.8, 97.3], [26.5, 95.3], [25.2, 94.6], [23.8, 93.3], [22.0, 92.9],
  [23.7, 91.2], [25.1, 92.3], [25.2, 90.0], [26.1, 89.8], [25.2, 88.8],
  [22.0, 89.0], [21.6, 87.5], [20.5, 86.9], [19.3, 85.0], [17.7, 83.3],
  [16.2, 81.2], [14.5, 80.2], [13.1, 80.3], [11.5, 79.8], [10.3, 79.9],
  [9.2, 79.3], [8.1, 77.5], [8.5, 76.9], [10.0, 76.2], [11.8, 75.4],
  [13.0, 74.8], [15.4, 73.8], [17.5, 73.1], [19.1, 72.8], [20.7, 72.8],
  [21.6, 72.5], [21.0, 71.0], [21.7, 69.5], [22.8, 69.0], [23.7, 68.2],
  [24.2, 69.5], [24.6, 71.0], [26.8, 70.0], [28.0, 71.0], [29.8, 73.8],
  [31.5, 74.5], [32.7, 74.6], [34.2, 73.8], [35.2, 74.2], [37.0, 74.5]
];

function projectLatLon(lat, lon) {
  const x = 55 + ((lon - 68.0) / 29.8) * 490;
  const y = 605 - ((lat - 7.5) / 30.2) * 555;
  return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
}

const INITIAL_STATIONS = [
  {
    id: "IMD-DEL-001", city: "New Delhi (Safdarjung)", zone: "North",
    lat: 28.58, lon: 77.20, type: "AWS + DWR",
    temp: 31.4, rain: 2.4, humidity: 58, wind: 14, windDir: "NW", pressure: 1008, aqi: 164,
    latencyMs: 118, packetsPerMin: 240, power: "98% Grid", status: "ONLINE",
    hourlyTemp: [24.2, 23.8, 23.4, 24.1, 26.5, 29.2, 31.8, 33.4, 33.9, 32.6, 31.4, 29.5],
    hourlyRain: [0, 0, 0, 0, 0.2, 0.4, 0.8, 0.4, 0.2, 0.4, 0, 0]
  },
  {
    id: "IMD-MUM-004", city: "Mumbai (Colaba)", zone: "West",
    lat: 19.07, lon: 72.87, type: "DWR + Buoy",
    temp: 29.2, rain: 38.6, humidity: 86, wind: 28, windDir: "SW", pressure: 1003, aqi: 72,
    latencyMs: 94, packetsPerMin: 310, power: "100% Grid", status: "ONLINE",
    hourlyTemp: [27.0, 26.8, 26.7, 27.1, 28.0, 28.9, 29.8, 30.1, 29.6, 29.4, 29.2, 28.7],
    hourlyRain: [2.1, 3.4, 5.2, 4.8, 3.0, 2.2, 4.1, 5.5, 3.9, 2.4, 1.2, 0.8]
  },
  {
    id: "IMD-CHE-009", city: "Chennai (Nungambakkam)", zone: "South",
    lat: 13.08, lon: 80.27, type: "DWR + Coastal",
    temp: 32.8, rain: 12.2, humidity: 79, wind: 24, windDir: "SE", pressure: 1005, aqi: 68,
    latencyMs: 105, packetsPerMin: 285, power: "96% Solar", status: "ONLINE",
    hourlyTemp: [28.1, 27.9, 27.8, 28.6, 30.2, 32.1, 33.5, 34.0, 33.4, 32.8, 31.9, 30.6],
    hourlyRain: [0.4, 0.8, 1.2, 2.1, 1.5, 0.6, 0.4, 1.8, 1.4, 1.2, 0.5, 0.3]
  },
  {
    id: "IMD-KOL-003", city: "Kolkata (Alipore)", zone: "East",
    lat: 22.57, lon: 88.36, type: "DWR + AWS",
    temp: 30.6, rain: 26.4, humidity: 84, wind: 31, windDir: "SSE", pressure: 1001, aqi: 94,
    latencyMs: 112, packetsPerMin: 295, power: "99% Grid", status: "ONLINE",
    hourlyTemp: [26.8, 26.5, 26.4, 27.2, 28.8, 30.5, 31.6, 31.4, 30.9, 30.6, 29.8, 28.9],
    hourlyRain: [1.5, 2.0, 2.8, 3.5, 4.1, 3.2, 2.4, 2.8, 1.9, 1.2, 0.6, 0.4]
  },
  {
    id: "IMD-BLR-007", city: "Bengaluru (Palace)", zone: "South",
    lat: 12.97, lon: 77.59, type: "AWS + UpperAir",
    temp: 25.4, rain: 8.5, humidity: 74, wind: 18, windDir: "W", pressure: 1011, aqi: 54,
    latencyMs: 88, packetsPerMin: 260, power: "100% Grid", status: "ONLINE",
    hourlyTemp: [20.5, 20.1, 19.8, 20.6, 22.4, 24.5, 26.2, 27.1, 26.4, 25.4, 24.1, 22.8],
    hourlyRain: [0.2, 0.4, 0.8, 0.5, 0.2, 0.4, 1.1, 1.8, 1.4, 0.9, 0.5, 0.3]
  },
  {
    id: "IMD-HYD-011", city: "Hyderabad (Begumpet)", zone: "South",
    lat: 17.44, lon: 78.47, type: "DWR + AWS",
    temp: 29.8, rain: 6.2, humidity: 66, wind: 19, windDir: "WSW", pressure: 1009, aqi: 78,
    latencyMs: 102, packetsPerMin: 245, power: "95% Solar", status: "ONLINE",
    hourlyTemp: [23.8, 23.4, 23.0, 24.2, 26.8, 29.1, 30.8, 31.4, 30.6, 29.8, 28.1, 26.4],
    hourlyRain: [0, 0.2, 0.5, 0.8, 1.1, 0.9, 0.6, 0.8, 0.6, 0.4, 0.2, 0.1]
  },
  {
    id: "IMD-AHM-005", city: "Ahmedabad (Airport)", zone: "West",
    lat: 23.02, lon: 72.57, type: "AWS",
    temp: 36.2, rain: 0.4, humidity: 41, wind: 16, windDir: "WNW", pressure: 1007, aqi: 118,
    latencyMs: 129, packetsPerMin: 215, power: "91% Solar", status: "ONLINE",
    hourlyTemp: [27.5, 26.8, 26.4, 27.9, 31.2, 34.4, 37.1, 38.4, 37.8, 36.2, 33.9, 31.2],
    hourlyRain: [0, 0, 0, 0, 0, 0, 0, 0.2, 0.2, 0, 0, 0]
  },
  {
    id: "IMD-BHU-014", city: "Bhubaneswar (Coastal)", zone: "East",
    lat: 20.29, lon: 85.82, type: "DWR + Cyclone",
    temp: 28.9, rain: 54.8, humidity: 91, wind: 48, windDir: "ESE", pressure: 994, aqi: 46,
    latencyMs: 96, packetsPerMin: 340, power: "Backup Gen", status: "ONLINE",
    hourlyTemp: [26.4, 26.2, 26.0, 26.5, 27.4, 28.2, 29.1, 29.4, 29.0, 28.9, 28.1, 27.6],
    hourlyRain: [3.2, 4.5, 6.1, 7.4, 6.8, 5.2, 4.9, 5.8, 4.2, 3.1, 2.2, 1.4]
  },
  {
    id: "IMD-GUW-008", city: "Guwahati (Borjhar)", zone: "North-East",
    lat: 26.14, lon: 91.73, type: "AWS + DWR",
    temp: 26.8, rain: 42.1, humidity: 89, wind: 15, windDir: "E", pressure: 1006, aqi: 42,
    latencyMs: 141, packetsPerMin: 230, power: "89% Solar", status: "ONLINE",
    hourlyTemp: [23.2, 22.9, 22.7, 23.4, 24.8, 26.2, 27.4, 27.9, 27.3, 26.8, 25.9, 24.8],
    hourlyRain: [2.8, 3.5, 4.2, 5.1, 4.6, 3.8, 4.1, 4.5, 3.4, 2.7, 1.9, 1.5]
  },
  {
    id: "IMD-BHO-010", city: "Bhopal (Bairagarh)", zone: "Central",
    lat: 23.25, lon: 77.41, type: "DWR + AWS",
    temp: 30.9, rain: 9.8, humidity: 64, wind: 17, windDir: "W", pressure: 1008, aqi: 82,
    latencyMs: 115, packetsPerMin: 225, power: "94% Solar", status: "CALIBRATING",
    hourlyTemp: [24.0, 23.5, 23.2, 24.4, 27.1, 29.6, 31.8, 32.5, 31.9, 30.9, 29.1, 27.2],
    hourlyRain: [0.4, 0.6, 1.1, 1.5, 1.2, 0.8, 1.0, 1.2, 0.9, 0.6, 0.3, 0.2]
  },
  {
    id: "IMD-JAI-012", city: "Jaipur (Sanganer)", zone: "North",
    lat: 26.91, lon: 75.78, type: "AWS",
    temp: 37.8, rain: 0.0, humidity: 34, wind: 21, windDir: "W", pressure: 1006, aqi: 132,
    latencyMs: 121, packetsPerMin: 210, power: "97% Solar", status: "ONLINE",
    hourlyTemp: [28.2, 27.4, 26.9, 28.8, 32.4, 35.8, 38.6, 39.8, 39.0, 37.8, 35.2, 32.1],
    hourlyRain: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
  },
  {
    id: "IMD-LEH-015", city: "Leh (High Altitude)", zone: "North",
    lat: 34.15, lon: 77.57, type: "High-Alt AWS",
    temp: 11.4, rain: 1.2, humidity: 38, wind: 22, windDir: "NW", pressure: 1018, aqi: 24,
    latencyMs: 196, packetsPerMin: 165, power: "78% Battery", status: "MAINTENANCE",
    hourlyTemp: [3.2, 2.4, 1.9, 3.5, 6.8, 9.5, 12.1, 13.0, 12.4, 11.4, 8.9, 6.2],
    hourlyRain: [0, 0, 0.2, 0.3, 0.2, 0.1, 0.1, 0.2, 0.1, 0, 0, 0]
  },
  {
    id: "IMD-KOC-016", city: "Kochi (Naval Met)", zone: "South",
    lat: 9.93, lon: 76.26, type: "Coastal Buoy + AWS",
    temp: 28.1, rain: 46.2, humidity: 90, wind: 26, windDir: "WSW", pressure: 1004, aqi: 39,
    latencyMs: 99, packetsPerMin: 275, power: "99% Grid", status: "ONLINE",
    hourlyTemp: [25.6, 25.4, 25.3, 25.9, 26.8, 27.7, 28.5, 28.9, 28.4, 28.1, 27.4, 26.7],
    hourlyRain: [3.0, 4.1, 4.8, 5.2, 4.5, 3.8, 4.4, 5.1, 4.2, 3.4, 2.2, 1.5]
  }
];

const PIPELINE_STAGES = [
  { name: "Kafka Ingest", pct: 94, rate: "142.8k/s" },
  { name: "Spark QC/Clean", pct: 88, rate: "139.2k/s" },
  { name: "Parquet + TSDB", pct: 81, rate: "18.4 TB/d" },
  { name: "WRF + ML Infer", pct: 74, rate: "148 ms" },
  { name: "CAP Alert Bus", pct: 98, rate: "0.9s SLA" }
];

const INITIAL_ALERTS = [
  {
    id: "CAP-IND-2026-884",
    hazard: "Cyclonic Storm",
    severity: "RED",
    region: "East Coast (Odisha / WB)",
    message: "Deep depression intensifying into Cyclonic Storm over Bay of Bengal. Gale winds 95-110 km/h expected along Odisha coast.",
    state: "ISSUED",
    issuedAt: "21:40 IST"
  },
  {
    id: "CAP-IND-2026-883",
    hazard: "Extreme Heavy Rainfall",
    severity: "ORANGE",
    region: "West Coast (Konkan / Goa)",
    message: "Active offshore trough bringing 115-160 mm rainfall over Mumbai-Konkan belt in next 24 hours. Urban waterlogging advisory.",
    state: "ACKNOWLEDGED",
    issuedAt: "20:15 IST"
  },
  {
    id: "CAP-IND-2026-882",
    hazard: "Extreme Heavy Rainfall",
    severity: "ORANGE",
    region: "North-East (Assam / Meghalaya)",
    message: "Persistent moisture incursion from Bay of Bengal. Landslide & river-level monitoring active across Brahmaputra basin.",
    state: "ISSUED",
    issuedAt: "18:50 IST"
  },
  {
    id: "CAP-IND-2026-880",
    hazard: "Severe Heatwave",
    severity: "YELLOW",
    region: "North Plains (Rajasthan / Gujarat)",
    message: "Afternoon maximum temperatures exceeding 38-41°C with low relative humidity (<35%).",
    state: "ACKNOWLEDGED",
    issuedAt: "16:10 IST"
  }
];

const REGIONAL_DEPARTURES = [
  { zone: "North", departure: -6 },
  { zone: "West", departure: +18 },
  { zone: "Central", departure: +4 },
  { zone: "East", departure: +24 },
  { zone: "North-East", departure: +15 },
  { zone: "South", departure: +12 }
];

const ROLE_CONFIG = {
  "System Administrator": {
    pill: "ROLE: SYSTEM ADMINISTRATOR",
    desc: "Full administrative access across telemetry, ingestion, forecasting, reports, and user management.",
    views: ["dashboard", "analytics", "forecast", "sensors", "ingest", "reports", "users"],
    defaultView: "dashboard",
    canDispatch: true,
    canControlSensors: true
  },
  "Meteorologist": {
    pill: "ROLE: METEOROLOGIST (IMD)",
    desc: "Access to national command overview, forecast validation, CAP alert dispatch, analytics, and reports.",
    views: ["dashboard", "forecast", "analytics", "reports"],
    defaultView: "dashboard",
    canDispatch: true,
    canControlSensors: false
  },
  "Researcher": {
    pill: "ROLE: CLIMATE RESEARCHER",
    desc: "Access to Big Data Analytics time-series explorer, CSV warehouse export, and analytical reports.",
    views: ["analytics", "reports"],
    defaultView: "analytics",
    canDispatch: false,
    canControlSensors: false
  },
  "Weather Data Source": {
    pill: "ROLE: WEATHER DATA SOURCE",
    desc: "Ingests raw meteorological packets, runs validation/cleaning ETL, and monitors sensor network health.",
    views: ["ingest", "sensors"],
    defaultView: "ingest",
    canDispatch: false,
    canControlSensors: true
  },
  "General Public": {
    pill: "ROLE: GENERAL PUBLIC",
    desc: "Read-only citizen portal for current city weather, 7-day forecast, and active weather warnings.",
    views: ["public"],
    defaultView: "public",
    canDispatch: false,
    canControlSensors: false
  }
};

const INITIAL_USERS = [
  {
    id: "USR-001",
    name: "Dr. Arvind Kulkarni",
    username: "admin",
    password: "admin123",
    role: "System Administrator",
    status: "Active",
    lastLogin: "2026-12-10 00:15 IST"
  },
  {
    id: "USR-002",
    name: "Ananya Deshmukh",
    username: "meteo",
    password: "meteo123",
    role: "Meteorologist",
    status: "Active",
    lastLogin: "2026-12-09 22:40 IST"
  },
  {
    id: "USR-003",
    name: "Dr. Karthik Nair",
    username: "research",
    password: "research123",
    role: "Researcher",
    status: "Active",
    lastLogin: "2026-12-09 19:12 IST"
  },
  {
    id: "USR-004",
    name: "IMD Telemetry Gateway",
    username: "source",
    password: "source123",
    role: "Weather Data Source",
    status: "Active",
    lastLogin: "2026-12-10 00:05 IST"
  }
];

const INITIAL_INGESTION_JOBS = [
  {
    id: "JOB-9042",
    source: "AWS stations",
    format: "JSON",
    received: 48200,
    cleaned: 46950,
    partitions: 16,
    status: "Completed",
    timestamp: "00:05 IST"
  },
  {
    id: "JOB-9041",
    source: "INSAT satellite",
    format: "NetCDF",
    received: 124600,
    cleaned: 123180,
    partitions: 32,
    status: "Completed",
    timestamp: "23:45 IST"
  },
  {
    id: "JOB-9040",
    source: "Doppler radar",
    format: "CSV",
    received: 31800,
    cleaned: 31120,
    partitions: 12,
    status: "Completed",
    timestamp: "23:10 IST"
  }
];
