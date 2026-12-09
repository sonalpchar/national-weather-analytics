// MausamGrid — Main Application State & UI Controller

const appState = {
  view: "dashboard",
  role: "meteorologist",
  layer: "temperature",
  selectedStationId: INITIAL_STATIONS[0].id,
  forecastStationId: INITIAL_STATIONS[0].id,
  liveStream: true,
  searchQuery: "",
  stations: JSON.parse(JSON.stringify(INITIAL_STATIONS)),
  alerts: JSON.parse(JSON.stringify(INITIAL_ALERTS)),
  pipelineStages: JSON.parse(JSON.stringify(PIPELINE_STAGES)),
  throughputK: 142.8
};

const VIEW_META = {
  dashboard: {
    title: "National Command Overview",
    sub: "Real-time multi-source meteorological telemetry & big data ingestion across India"
  },
  analytics: {
    title: "Big Data Analytics & Climate Trends",
    sub: "Spark-aggregated historical telemetry, monsoon anomaly departures & CSV warehouse export"
  },
  forecast: {
    title: "Predictive Forecasting & Early Warning",
    sub: "Hybrid GFS-WRF + GraphCast ML ensemble predictions and CAP v1.2 alert dispatch"
  },
  sensors: {
    title: "Observation Network & Streaming ETL",
    sub: "Automated Weather Stations (AWS), Doppler Radars (DWR), Kafka ingestion & node state control"
  }
};

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => el.classList.remove("show"), 2600);
}

function updateClock() {
  const now = new Date();
  const ist = now.toLocaleTimeString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  });
  document.getElementById("liveClock").textContent = `${ist} IST`;
}

function getSelectedStation() {
  return appState.stations.find((s) => s.id === appState.selectedStationId) || appState.stations[0];
}

function getFilteredStations() {
  const q = appState.searchQuery.trim().toLowerCase();
  if (!q) return appState.stations;
  return appState.stations.filter(
    (s) =>
      s.city.toLowerCase().includes(q) ||
      s.id.toLowerCase().includes(q) ||
      s.zone.toLowerCase().includes(q)
  );
}

// Switch active section and re-render only the visible view
function switchView(viewName) {
  appState.view = viewName;
  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.view === viewName);
  });
  document.querySelectorAll(".view").forEach((sec) => {
    sec.classList.toggle("active", sec.id === `view-${viewName}`);
  });
  const meta = VIEW_META[viewName];
  document.getElementById("pageTitle").textContent = meta.title;
  document.getElementById("pageSubtitle").textContent = meta.sub;
  document.getElementById("sidebar").classList.remove("open");

  renderActiveView();
}

function renderActiveView() {
  if (appState.view === "dashboard") renderDashboard();
  else if (appState.view === "analytics") renderAnalytics();
  else if (appState.view === "forecast") renderForecastView();
  else if (appState.view === "sensors") renderSensorsView();
}

// View 1: National Map, Station Inspector, Pipeline Bars & Active Advisories
function renderDashboard() {
  const visibleStations = getFilteredStations();
  const activeAlerts = appState.alerts.filter((a) => a.state !== "RESOLVED");

  document.getElementById("kpiThroughput").innerHTML = `${appState.throughputK.toFixed(1)}k <small>rec/s</small>`;
  document.getElementById("sidebarThroughput").textContent = `${(appState.throughputK * 1000).toLocaleString("en-IN", { maximumFractionDigits: 0 })} rec/sec • 99.94%`;
  document.getElementById("kpiAlerts").textContent = String(activeAlerts.length);
  document.getElementById("alertBadgeCount").textContent = String(activeAlerts.length);

  const svg = document.getElementById("indiaMapSvg");
  const legend = document.getElementById("mapLegend");
  renderIndiaMap(svg, legend, visibleStations, appState.layer, appState.selectedStationId, (id) => {
    appState.selectedStationId = id;
    renderDashboard();
  });

  const st = getSelectedStation();
  document.getElementById("inspCity").textContent = st.city;
  document.getElementById("inspMeta").textContent = `ID: ${st.id} • ${st.lat.toFixed(2)}°N, ${st.lon.toFixed(2)}°E • ${st.zone} Zone`;
  const badge = document.getElementById("inspStatus");
  badge.textContent = st.status;
  badge.className = `status-badge ${st.status.toLowerCase()}`;

  document.getElementById("inspTemp").textContent = `${st.temp.toFixed(1)} °C`;
  document.getElementById("inspRain").textContent = `${st.rain.toFixed(1)} mm`;
  document.getElementById("inspHum").textContent = `${st.humidity} %`;
  document.getElementById("inspWind").textContent = `${st.wind} km/h ${st.windDir}`;
  document.getElementById("inspPress").textContent = `${st.pressure} hPa`;
  const aqiLabel = st.aqi >= 150 ? "Poor" : st.aqi >= 100 ? "Mod" : "Good";
  document.getElementById("inspAqi").textContent = `${st.aqi} (${aqiLabel})`;
  document.getElementById("inspSource").textContent = st.type;

  renderStationMiniChart(document.getElementById("stationMiniChart"), st);

  const pEl = document.getElementById("pipelineStages");
  pEl.innerHTML = appState.pipelineStages
    .map(
      (stage) => `
      <div class="stage-row">
        <span class="stage-name">${stage.name}</span>
        <div class="stage-bar-track"><div class="stage-bar-fill" style="width:${stage.pct}%"></div></div>
        <span class="stage-val">${stage.rate}</span>
      </div>`
    )
    .join("");

  const advEl = document.getElementById("dashboardAdvisoryList");
  advEl.innerHTML = activeAlerts.slice(0, 4).map((a) => `
    <div class="adv-card ${a.severity}">
      <div class="adv-head">
        <span class="adv-title">${a.hazard}</span>
        <span class="sev-pill ${a.severity}">${a.severity}</span>
      </div>
      <div class="adv-region">${a.region} • ${a.issuedAt}</div>
      <div class="adv-msg">${a.message}</div>
    </div>
  `).join("");
}

// Build aggregated time-series points & historical baseline for the selected zone/metric
function buildAnalyticsSeries(zone, range, metric) {
  const zoneStations = zone === "ALL" ? appState.stations : appState.stations.filter((s) => s.zone === zone);
  const count = range === "7D" ? 14 : range === "30D" ? 15 : 16;
  const avgVal = zoneStations.reduce((acc, s) => acc + s[metric], 0) / Math.max(1, zoneStations.length);

  const labels = [];
  const observed = [];
  const baseline = [];
  for (let i = 0; i < count; i++) {
    labels.push(range === "7D" ? `D-${count - i}` : range === "30D" ? `Day ${i * 2 + 1}` : `Wk ${i + 1}`);
    const wave = Math.sin(i * 0.65) * (avgVal * 0.12) + Math.cos(i * 0.3) * (avgVal * 0.05);
    const val = Math.max(0, avgVal + wave);
    const base = Math.max(0, avgVal * 0.94 + Math.sin(i * 0.4) * (avgVal * 0.07));
    observed.push(Number(val.toFixed(1)));
    baseline.push(Number(base.toFixed(1)));
  }
  return { labels, observed, baseline };
}

// View 2: Big Data Analytics Charts & Warehouse Table
function renderAnalytics() {
  const zone = document.getElementById("analyticsRegion").value;
  const range = document.getElementById("analyticsRange").value;
  const metric = document.getElementById("analyticsMetric").value;

  const units = { temp: "°C", rain: "mm", wind: "km/h", aqi: "AQI" };
  const titles = {
    temp: "Surface Temperature Trend",
    rain: "Precipitation Accumulation Trend",
    wind: "Surface Wind Velocity Trend",
    aqi: "Air Quality Index Trend"
  };

  document.getElementById("mainChartTitle").textContent = `${titles[metric]} (${zone === "ALL" ? "All India" : zone})`;
  const { labels, observed, baseline } = buildAnalyticsSeries(zone, range, metric);
  renderAnalyticsTimeChart(
    document.getElementById("analyticsTimeChart"),
    observed,
    baseline,
    labels,
    units[metric],
    document.getElementById("analyticsTooltip")
  );

  renderRegionalBarChart(document.getElementById("regionalBarChart"), REGIONAL_DEPARTURES);

  const filtered = getFilteredStations().filter((s) => zone === "ALL" || s.zone === zone);
  document.getElementById("warehouseCount").textContent = `Showing ${filtered.length} meteorological nodes from Time-Series Warehouse`;
  const tbody = document.querySelector("#analyticsTable tbody");
  tbody.innerHTML = filtered
    .map(
      (s) => `
      <tr>
        <td>${s.id}</td>
        <td>${s.city}</td>
        <td>${s.zone}</td>
        <td>${s.temp.toFixed(1)}</td>
        <td>${s.rain.toFixed(1)}</td>
        <td>${s.humidity}%</td>
        <td>${s.wind} ${s.windDir}</td>
        <td>${s.aqi}</td>
        <td><span class="status-badge ${s.status.toLowerCase()}">${s.status}</span></td>
      </tr>`
    )
    .join("");
}

// Client-side CSV export using Blob download
function exportAnalyticsCsv() {
  const zone = document.getElementById("analyticsRegion").value;
  const rows = getFilteredStations().filter((s) => zone === "ALL" || s.zone === zone);
  const header = ["StationID", "City", "Zone", "Lat", "Lon", "TempC", "RainMM", "HumidityPct", "WindKmh", "PressureHPa", "AQI", "Status"];
  const lines = [header.join(",")].concat(
    rows.map((s) => [s.id, `"${s.city}"`, s.zone, s.lat, s.lon, s.temp.toFixed(1), s.rain.toFixed(1), s.humidity, s.wind, s.pressure, s.aqi, s.status].join(","))
  );
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `mausamgrid-telemetry-${zone.toLowerCase()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showToast(`Exported ${rows.length} station records to CSV.`);
}

// View 3: 7-Day Forecast & CAP Alert Dispatch
function renderForecastView() {
  const select = document.getElementById("forecastStationSelect");
  if (!select.options.length) {
    appState.stations.forEach((s) => {
      const opt = document.createElement("option");
      opt.value = s.id;
      opt.textContent = `${s.city} (${s.zone})`;
      select.appendChild(opt);
    });
  }
  select.value = appState.forecastStationId;

  const st = appState.stations.find((s) => s.id === appState.forecastStationId) || appState.stations[0];
  document.getElementById("forecastStationLabel").textContent = st.city.split(" (")[0];

  const days = renderForecastChart(document.getElementById("forecastChart"), st);
  document.getElementById("forecastDayCards").innerHTML = days
    .map(
      (d) => `
      <div class="f-day">
        <div class="f-day-name">${d.day}</div>
        <div class="f-day-temp">${d.temp}°C</div>
        <div class="f-day-rain">Rain ${d.rainProb}%</div>
      </div>`
    )
    .join("");

  const profile = ACTOR_PROFILES[appState.role];
  const btn = document.getElementById("dispatchAlertBtn");
  btn.disabled = !profile.canDispatch;
  btn.style.opacity = profile.canDispatch ? "1" : "0.5";
  btn.title = profile.canDispatch ? "" : "Switch role to Meteorologist or NDMA to broadcast CAP alerts";

  const reg = document.getElementById("alertsRegistry");
  reg.innerHTML = appState.alerts
    .map(
      (a) => `
      <div class="registry-row">
        <div>
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;">
            <span class="sev-pill ${a.severity}">${a.severity}</span>
            <strong>${a.hazard}</strong>
            <span class="muted" style="font-size:12px;">(${a.id})</span>
          </div>
          <div style="font-size:12.5px;color:var(--text-muted);">${a.region} • Issued ${a.issuedAt} — ${a.message}</div>
        </div>
        <div class="registry-actions">
          <span class="status-badge ${a.state === "RESOLVED" ? "online" : "calibrating"}">${a.state}</span>
          ${profile.canDispatch && a.state === "ISSUED" ? `<button class="btn-xs" data-alert-ack="${a.id}">Acknowledge</button>` : ""}
          ${profile.canDispatch && a.state !== "RESOLVED" ? `<button class="btn-xs" data-alert-resolve="${a.id}">Resolve</button>` : ""}
        </div>
      </div>`
    )
    .join("");

  reg.querySelectorAll("[data-alert-ack]").forEach((b) => {
    b.onclick = () => {
      const target = appState.alerts.find((x) => x.id === b.dataset.alertAck);
      if (target) { target.state = "ACKNOWLEDGED"; renderForecastView(); showToast(`Alert ${target.id} acknowledged by SDMA.`); }
    };
  });
  reg.querySelectorAll("[data-alert-resolve]").forEach((b) => {
    b.onclick = () => {
      const target = appState.alerts.find((x) => x.id === b.dataset.alertResolve);
      if (target) { target.state = "RESOLVED"; renderForecastView(); renderDashboard(); showToast(`Alert ${target.id} marked RESOLVED.`); }
    };
  });
}

// View 4: Sensor Node Diagnostics & State Transitions
function renderSensorsView() {
  const filter = document.getElementById("sensorStatusFilter").value;
  const profile = ACTOR_PROFILES[appState.role];
  const maintCount = appState.stations.filter((s) => s.status !== "ONLINE").length;
  document.getElementById("sensorMaintCount").textContent = String(maintCount);
  document.getElementById("sensorWarnTag").textContent = `${maintCount} Nodes`;

  const rows = getFilteredStations().filter((s) => filter === "ALL" || s.status === filter);
  const tbody = document.querySelector("#sensorTable tbody");
  tbody.innerHTML = rows
    .map(
      (s) => `
      <tr>
        <td>${s.id}</td>
        <td>${s.city}</td>
        <td>${s.type}</td>
        <td>${s.latencyMs} ms</td>
        <td>${s.packetsPerMin}/m</td>
        <td>${s.power}</td>
        <td><span class="status-badge ${s.status.toLowerCase()}">${s.status}</span></td>
        <td>
          ${
            profile.canControlSensors
              ? `<div style="display:flex;gap:5px;">
                  <button class="btn-xs" data-set-state="${s.id}:ONLINE">Online</button>
                  <button class="btn-xs" data-set-state="${s.id}:CALIBRATING">Calibrate</button>
                  <button class="btn-xs" data-set-state="${s.id}:MAINTENANCE">Maint</button>
                 </div>`
              : `<span class="muted">Read-only (${appState.role})</span>`
          }
        </td>
      </tr>`
    )
    .join("");

  tbody.querySelectorAll("[data-set-state]").forEach((btn) => {
    btn.onclick = () => {
      const [id, nextState] = btn.dataset.setState.split(":");
      const st = appState.stations.find((x) => x.id === id);
      if (st) {
        st.status = nextState;
        renderSensorsView();
        showToast(`${st.id} transitioned to state: ${nextState}`);
      }
    };
  });
}

// Simulate live telemetry stream updates for online stations
function tickSimulation() {
  if (!appState.liveStream) return;
  appState.stations.forEach((s) => {
    if (s.status === "ONLINE") {
      s.temp = Number((s.temp + (Math.random() - 0.5) * 0.25).toFixed(1));
      s.rain = Number(Math.max(0, s.rain + (Math.random() - 0.48) * 0.4).toFixed(1));
      s.wind = Math.max(4, Math.round(s.wind + (Math.random() - 0.5) * 2));
    }
  });
  appState.throughputK = Number((141.5 + Math.random() * 3.8).toFixed(1));
  appState.pipelineStages[0].rate = `${appState.throughputK.toFixed(1)}k/s`;
  appState.pipelineStages[0].pct = Math.min(99, Math.max(82, Math.round(88 + Math.random() * 10)));

  if (appState.view === "dashboard") renderDashboard();
}

function initEvents() {
  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
  });

  document.querySelectorAll("[data-jump]").forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.jump));
  });

  document.getElementById("mobileMenuBtn").addEventListener("click", () => {
    document.getElementById("sidebar").classList.toggle("open");
  });

  document.querySelectorAll("#mapLayerTabs .tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.layer = btn.dataset.layer;
      document.querySelectorAll("#mapLayerTabs .tab-btn").forEach((b) => b.classList.toggle("active", b === btn));
      renderDashboard();
    });
  });

  document.getElementById("globalSearch").addEventListener("input", (e) => {
    appState.searchQuery = e.target.value;
    const matches = getFilteredStations();
    if (matches.length === 1) appState.selectedStationId = matches[0].id;
    renderActiveView();
  });

  document.getElementById("liveToggleBtn").addEventListener("click", () => {
    appState.liveStream = !appState.liveStream;
    const btn = document.getElementById("liveToggleBtn");
    btn.classList.toggle("active", appState.liveStream);
    document.getElementById("liveToggleText").textContent = appState.liveStream ? "Live Stream: ON" : "Live Stream: PAUSED";
    document.getElementById("streamStatusDot").classList.toggle("paused", !appState.liveStream);
    document.getElementById("pipelineStateBadge").textContent = appState.liveStream ? "STREAMING" : "PAUSED";
  });

  document.getElementById("themeToggleBtn").addEventListener("click", () => {
    const html = document.documentElement;
    const next = html.getAttribute("data-theme") === "dark" ? "light" : "dark";
    html.setAttribute("data-theme", next);
    document.getElementById("themeIconSun").style.display = next === "dark" ? "block" : "none";
    document.getElementById("themeIconMoon").style.display = next === "light" ? "block" : "none";
    renderActiveView();
  });

  document.getElementById("roleSelect").addEventListener("change", (e) => {
    appState.role = e.target.value;
    const p = ACTOR_PROFILES[appState.role];
    document.getElementById("actorPill").textContent = p.pill;
    document.getElementById("actorDesc").textContent = p.desc;
    renderActiveView();
    showToast(`Switched access role to ${p.pill.replace("ROLE: ", "")}`);
  });

  ["analyticsRegion", "analyticsRange", "analyticsMetric"].forEach((id) => {
    document.getElementById(id).addEventListener("change", renderAnalytics);
  });
  document.getElementById("exportCsvBtn").addEventListener("click", exportAnalyticsCsv);

  document.getElementById("forecastStationSelect").addEventListener("change", (e) => {
    appState.forecastStationId = e.target.value;
    renderForecastView();
  });

  document.getElementById("alertForm").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!ACTOR_PROFILES[appState.role].canDispatch) return;
    const hazard = document.getElementById("alertHazard").value;
    const severity = document.getElementById("alertSeverity").value;
    const region = document.getElementById("alertZone").value;
    const message = document.getElementById("alertMessage").value.trim();
    if (!message) return;

    const now = new Date().toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour12: false, hour: "2-digit", minute: "2-digit" });
    const newAlert = {
      id: `CAP-IND-2026-${Math.floor(885 + Math.random() * 100)}`,
      hazard,
      severity,
      region,
      message,
      state: "ISSUED",
      issuedAt: `${now} IST`
    };
    appState.alerts.unshift(newAlert);
    document.getElementById("alertFeedback").textContent = `Broadcasted ${newAlert.id} (${severity}) to ${region}.`;
    renderForecastView();
    renderDashboard();
    showToast(`CAP Alert ${newAlert.id} dispatched!`);
  });

  document.getElementById("sensorStatusFilter").addEventListener("change", renderSensorsView);
}

// Initialize application
updateClock();
setInterval(updateClock, 1000);
setInterval(tickSimulation, 3200);
initEvents();
renderDashboard();
