// MausamGrid — Main Application State, Auth & UI Controller

const STORAGE_KEYS = {
  users: "mausamgrid_users_v1",
  alerts: "mausamgrid_alerts_v1",
  jobs: "mausamgrid_jobs_v1"
};

function loadStored(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : JSON.parse(JSON.stringify(fallback));
  } catch (_) {
    return JSON.parse(JSON.stringify(fallback));
  }
}

function saveStored(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (_) {
    // Ignore storage errors in restricted file:// contexts
  }
}

const appState = {
  currentUser: null,
  view: "dashboard",
  layer: "temperature",
  selectedStationId: INITIAL_STATIONS[0].id,
  forecastStationId: INITIAL_STATIONS[0].id,
  publicStationId: INITIAL_STATIONS[0].id,
  liveStream: true,
  searchQuery: "",
  stations: JSON.parse(JSON.stringify(INITIAL_STATIONS)),
  alerts: loadStored(STORAGE_KEYS.alerts, INITIAL_ALERTS),
  users: loadStored(STORAGE_KEYS.users, INITIAL_USERS),
  ingestionJobs: loadStored(STORAGE_KEYS.jobs, INITIAL_INGESTION_JOBS),
  pipelineStages: JSON.parse(JSON.stringify(PIPELINE_STAGES)),
  throughputK: 142.8,
  ingesting: false,
  currentReport: null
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
  ingest: {
    title: "Ingest Weather Data",
    sub: "Multi-source data ingestion, validation & cleaning, and Big Data partitioning pipeline"
  },
  sensors: {
    title: "Observation Network & Streaming ETL",
    sub: "Automated Weather Stations (AWS), Doppler Radars (DWR), Kafka ingestion & node state control"
  },
  reports: {
    title: "Analytical & Operational Reports",
    sub: "Generate regional climate summaries, rainfall logs, and CAP alert history reports"
  },
  users: {
    title: "Manage Users",
    sub: "System Administrator account provisioning, role assignment, and access lifecycle"
  },
  public: {
    title: "Public Weather Portal",
    sub: "Current city conditions, 7-day forecast, and active national weather warnings"
  }
};

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => el.classList.remove("show"), 2600);
}

function getCurrentIstTime(withSeconds = true) {
  return new Date().toLocaleTimeString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    ...(withSeconds ? { second: "2-digit" } : {})
  });
}

function updateClock() {
  document.getElementById("liveClock").textContent = `${getCurrentIstTime(true)} IST`;
}

function getRoleProfile() {
  const role = appState.currentUser ? appState.currentUser.role : "General Public";
  return ROLE_CONFIG[role] || ROLE_CONFIG["General Public"];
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

// ---------- AUTHENTICATION & ROLE NAVIGATION ----------

function applySessionUI() {
  const user = appState.currentUser;
  const loginScreen = document.getElementById("loginScreen");
  const appShell = document.getElementById("appShell");

  if (!user) {
    loginScreen.classList.remove("hidden");
    appShell.classList.add("hidden");
    return;
  }

  loginScreen.classList.add("hidden");
  appShell.classList.remove("hidden");

  const profile = getRoleProfile();
  document.getElementById("userDisplayName").textContent = user.name;
  document.getElementById("userDisplayRole").textContent = user.role;
  document.getElementById("actorPill").textContent = profile.pill;
  document.getElementById("actorDesc").textContent = profile.desc;

  // Filter sidebar items strictly by role permissions
  document.querySelectorAll("#sidebarNav .nav-item").forEach((btn) => {
    const allowed = profile.views.includes(btn.dataset.view);
    btn.classList.toggle("hidden", !allowed);
  });

  // Hide global search & live stream controls for General Public read-only portal
  const isPublic = user.role === "General Public";
  document.getElementById("globalSearchWrap").classList.toggle("hidden", isPublic);

  switchView(profile.defaultView);
}

function handleLoginSubmit(e) {
  e.preventDefault();
  const username = document.getElementById("loginUsername").value.trim();
  const password = document.getElementById("loginPassword").value;
  const errEl = document.getElementById("loginError");

  const match = appState.users.find((u) => u.username === username && u.password === password);
  if (!match) {
    errEl.textContent = "Invalid username or password. Please check your credentials.";
    errEl.classList.remove("hidden");
    return;
  }
  if (match.status !== "Active") {
    errEl.textContent = "This account is deactivated. Contact the System Administrator.";
    errEl.classList.remove("hidden");
    return;
  }

  errEl.classList.add("hidden");
  const nowStr = new Date().toISOString().slice(0, 10) + " " + getCurrentIstTime(false) + " IST";
  match.lastLogin = nowStr;
  saveStored(STORAGE_KEYS.users, appState.users);

  appState.currentUser = { ...match };
  document.getElementById("loginForm").reset();
  applySessionUI();
  showToast(`Signed in as ${match.name} (${match.role})`);
}

function signInAsPublic() {
  document.getElementById("loginError").classList.add("hidden");
  appState.currentUser = {
    id: "PUBLIC",
    name: "Citizen Visitor",
    username: "public",
    role: "General Public"
  };
  applySessionUI();
  showToast("Entered General Public Weather Portal");
}

function signOut() {
  appState.currentUser = null;
  appState.searchQuery = "";
  document.getElementById("globalSearch").value = "";
  applySessionUI();
}

function switchView(viewName) {
  const profile = getRoleProfile();
  if (!profile.views.includes(viewName)) {
    viewName = profile.defaultView;
  }
  appState.view = viewName;
  document.querySelectorAll("#sidebarNav .nav-item").forEach((btn) => {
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
  if (!appState.currentUser) return;
  if (appState.view === "dashboard") renderDashboard();
  else if (appState.view === "analytics") renderAnalytics();
  else if (appState.view === "forecast") renderForecastView();
  else if (appState.view === "ingest") renderIngestView();
  else if (appState.view === "sensors") renderSensorsView();
  else if (appState.view === "reports") renderReportsView();
  else if (appState.view === "users") renderUsersView();
  else if (appState.view === "public") renderPublicView();
}

// ---------- VIEW 1: COMMAND OVERVIEW ----------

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

// ---------- VIEW 2: BIG DATA ANALYTICS ----------

function buildAnalyticsSeries(zone, range, metric) {
  const zoneStations = zone === "ALL" ? appState.stations : appState.stations.filter((s) => s.zone === zone);
  const count = range === "7D" ? 7 : range === "30D" ? 15 : 16;
  const avgVal = zoneStations.reduce((acc, s) => acc + s[metric], 0) / Math.max(1, zoneStations.length);

  const labels = [];
  const observed = [];
  const baseline = [];
  for (let i = 0; i < count; i++) {
    if (range === "7D") labels.push(`D-${count - i}`);
    else if (range === "30D") labels.push(`Day ${i * 2 + 1}`);
    else labels.push(`Wk ${i + 1}`);

    const wave = Math.sin(i * 0.75) * (avgVal * 0.12) + Math.cos(i * 0.35) * (avgVal * 0.05);
    const val = Math.max(0, avgVal + wave);
    const base = Math.max(0, avgVal * 0.94 + Math.sin(i * 0.45) * (avgVal * 0.07));
    observed.push(Number(val.toFixed(1)));
    baseline.push(Number(base.toFixed(1)));
  }
  return { labels, observed, baseline };
}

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
  document.getElementById("warehouseCount").textContent = `Showing ${filtered.length} meteorological nodes from Time-Series Store`;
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

function exportAnalyticsCsv() {
  const zone = document.getElementById("analyticsRegion").value;
  const rows = getFilteredStations().filter((s) => zone === "ALL" || s.zone === zone);
  const header = ["StationID", "City", "Zone", "Lat", "Lon", "TempC", "RainMM", "HumidityPct", "WindKmh", "PressureHPa", "AQI", "Status"];
  const lines = [header.join(",")].concat(
    rows.map((s) => [s.id, `"${s.city}"`, s.zone, s.lat, s.lon, s.temp.toFixed(1), s.rain.toFixed(1), s.humidity, s.wind, s.pressure, s.aqi, s.status].join(","))
  );
  downloadCsvFile(`mausamgrid-telemetry-${zone.toLowerCase()}.csv`, lines.join("\n"));
  showToast(`Exported ${rows.length} station records to CSV.`);
}

function downloadCsvFile(filename, content) {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// ---------- VIEW 3: FORECAST & WARNINGS ----------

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

  const profile = getRoleProfile();
  const btn = document.getElementById("dispatchAlertBtn");
  btn.disabled = !profile.canDispatch;
  btn.style.opacity = profile.canDispatch ? "1" : "0.5";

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
      if (target) {
        target.state = "ACKNOWLEDGED";
        saveStored(STORAGE_KEYS.alerts, appState.alerts);
        renderForecastView();
        showToast(`Alert ${target.id} acknowledged.`);
      }
    };
  });
  reg.querySelectorAll("[data-alert-resolve]").forEach((b) => {
    b.onclick = () => {
      const target = appState.alerts.find((x) => x.id === b.dataset.alertResolve);
      if (target) {
        target.state = "RESOLVED";
        saveStored(STORAGE_KEYS.alerts, appState.alerts);
        renderForecastView();
        showToast(`Alert ${target.id} marked RESOLVED.`);
      }
    };
  });
}

// ---------- VIEW 4: INGEST WEATHER DATA ----------

function renderIngestView() {
  const tbody = document.querySelector("#ingestJobsTable tbody");
  tbody.innerHTML = appState.ingestionJobs
    .map(
      (j) => `
      <tr>
        <td>${j.id}</td>
        <td>${j.source}</td>
        <td>${j.format}</td>
        <td>${j.received.toLocaleString("en-IN")}</td>
        <td>${j.cleaned.toLocaleString("en-IN")}</td>
        <td>${j.partitions}</td>
        <td><span class="status-badge online">${j.status}</span></td>
        <td>${j.timestamp}</td>
      </tr>`
    )
    .join("");
}

function appendIngestLog(msg) {
  const box = document.getElementById("ingestLogBox");
  const line = document.createElement("div");
  line.textContent = `[${getCurrentIstTime(true)}] ${msg}`;
  box.appendChild(line);
  box.scrollTop = box.scrollHeight;
}

function runIngestionPipeline(e) {
  e.preventDefault();
  if (appState.ingesting) return;
  appState.ingesting = true;

  const source = document.getElementById("ingestSource").value;
  const format = document.getElementById("ingestFormat").value;
  const fileInput = document.getElementById("ingestFile");
  const fileName = fileInput.files && fileInput.files[0] ? fileInput.files[0].name : `${source.toLowerCase().replace(/\s+/g, "_")}_feed.${format.toLowerCase()}`;

  const btn = document.getElementById("startIngestBtn");
  btn.disabled = true;
  btn.textContent = "Running Pipeline...";

  const fill = document.getElementById("ingestProgressFill");
  const pctBadge = document.getElementById("ingestPctBadge");
  const statusText = document.getElementById("ingestStatusText");
  const c1 = document.getElementById("stepCard1");
  const c2 = document.getElementById("stepCard2");
  const c3 = document.getElementById("stepCard3");
  [c1, c2, c3].forEach((c) => c.classList.remove("active", "done"));

  document.getElementById("ingestLogBox").innerHTML = "";
  const received = Math.floor(28000 + Math.random() * 65000);
  const duplicates = Math.floor(received * 0.018);
  const rejected = Math.floor(received * 0.007);
  const imputed = Math.floor(received * 0.011);
  const cleaned = received - duplicates - rejected;
  const partitions = Math.max(8, Math.round(cleaned / 3200));

  // Step 1: Ingest
  fill.style.width = "33%";
  pctBadge.textContent = "33%";
  statusText.textContent = `Step 1/3: Ingesting ${fileName} (${format})...`;
  c1.classList.add("active");
  document.getElementById("stepStats1").textContent = `Records received: ${received.toLocaleString("en-IN")}`;
  appendIngestLog(`INGEST: Connected to ${source} (${format}). Received ${received.toLocaleString("en-IN")} records from ${fileName}.`);

  setTimeout(() => {
    // Step 2: Validate & Clean
    c1.classList.remove("active");
    c1.classList.add("done");
    c2.classList.add("active");
    fill.style.width = "68%";
    pctBadge.textContent = "68%";
    statusText.textContent = "Step 2/3: Validating schema & cleaning anomalies...";
    document.getElementById("stepStats2").innerHTML = `Duplicates: ${duplicates.toLocaleString("en-IN")}<br/>Rejected: ${rejected.toLocaleString("en-IN")}<br/>Imputed: ${imputed.toLocaleString("en-IN")}`;
    appendIngestLog(`VALIDATE & CLEAN: Removed ${duplicates} duplicates, rejected ${rejected} out-of-range values, filled ${imputed} missing fields.`);
  }, 850);

  setTimeout(() => {
    // Step 3: Process Big Data
    c2.classList.remove("active");
    c2.classList.add("done");
    c3.classList.add("active");
    fill.style.width = "100%";
    pctBadge.textContent = "100%";
    statusText.textContent = "Step 3/3: Processing Big Data partitions complete.";
    document.getElementById("stepStats3").innerHTML = `Aggregated: ${cleaned.toLocaleString("en-IN")}<br/>Partitions: ${partitions}`;
    appendIngestLog(`PROCESS BIG DATA: Aggregated ${cleaned.toLocaleString("en-IN")} clean records across ${partitions} Parquet partitions.`);

    setTimeout(() => {
      c3.classList.remove("active");
      c3.classList.add("done");
      const job = {
        id: `JOB-${Math.floor(9043 + Math.random() * 900)}`,
        source,
        format,
        received,
        cleaned,
        partitions,
        status: "Completed",
        timestamp: `${getCurrentIstTime(false)} IST`
      };
      appState.ingestionJobs.unshift(job);
      saveStored(STORAGE_KEYS.jobs, appState.ingestionJobs);
      renderIngestView();
      btn.disabled = false;
      btn.textContent = "Start ingestion";
      appState.ingesting = false;
      showToast(`Ingestion job ${job.id} completed (${partitions} partitions).`);
    }, 450);
  }, 1750);
}

// ---------- VIEW 5: SENSOR NETWORK & ETL ----------

function renderSensorsView() {
  const filter = document.getElementById("sensorStatusFilter").value;
  const profile = getRoleProfile();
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
              : `<span class="muted">Read-only</span>`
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

// ---------- VIEW 6: REPORTS ----------

function buildReportData(type, region) {
  const stations = appState.stations.filter((s) => region === "ALL" || s.zone === region);
  if (type === "Alert History") {
    const rows = appState.alerts.filter((a) => region === "ALL" || a.region.toLowerCase().includes(region.toLowerCase()));
    return {
      headers: ["Alert ID", "Hazard", "Severity", "Target Region", "Issued At", "State"],
      rows: rows.map((a) => [a.id, a.hazard, a.severity, a.region, a.issuedAt, a.state])
    };
  }
  if (type === "Rainfall Report") {
    return {
      headers: ["Station ID", "City", "Zone", "24h Rainfall (mm)", "Humidity (%)", "Pressure (hPa)", "Status"],
      rows: stations.map((s) => [s.id, s.city, s.zone, s.rain.toFixed(1), `${s.humidity}%`, s.pressure, s.status])
    };
  }
  if (type === "Daily National Summary") {
    return {
      headers: ["Station ID", "City", "Zone", "Temp (°C)", "Rain (mm)", "Wind (km/h)", "AQI", "Status"],
      rows: stations.map((s) => [s.id, s.city, s.zone, s.temp.toFixed(1), s.rain.toFixed(1), `${s.wind} ${s.windDir}`, s.aqi, s.status])
    };
  }
  // Monthly Climate Summary
  return {
    headers: ["Zone", "Stations", "Mean Temp (°C)", "Avg 24h Rain (mm)", "Max Wind (km/h)", "Monsoon Departure"],
    rows: REGIONAL_DEPARTURES
      .filter((d) => region === "ALL" || d.zone === region)
      .map((d) => {
        const zs = appState.stations.filter((s) => s.zone === d.zone);
        const avgT = zs.length ? (zs.reduce((a, b) => a + b.temp, 0) / zs.length).toFixed(1) : "—";
        const avgR = zs.length ? (zs.reduce((a, b) => a + b.rain, 0) / zs.length).toFixed(1) : "—";
        const maxW = zs.length ? Math.max(...zs.map((b) => b.wind)) : "—";
        return [d.zone, zs.length, avgT, avgR, maxW, `${d.departure > 0 ? "+" : ""}${d.departure}%`];
      })
  };
}

function renderReportsView() {
  const type = document.getElementById("reportTypeSelect").value;
  const region = document.getElementById("reportRegionSelect").value;
  const regionLabel = region === "ALL" ? "All India" : region;

  const data = buildReportData(type, region);
  appState.currentReport = { type, regionLabel, ...data };

  document.getElementById("reportHeading").textContent = `${type} — ${regionLabel}`;
  document.getElementById("reportMeta").textContent = `Generated at ${getCurrentIstTime(false)} IST • ${data.rows.length} rows`;

  const table = document.getElementById("reportTable");
  table.querySelector("thead").innerHTML = `<tr>${data.headers.map((h) => `<th>${h}</th>`).join("")}</tr>`;
  table.querySelector("tbody").innerHTML = data.rows.length
    ? data.rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")
    : `<tr><td colspan="${data.headers.length}" class="muted">No matching records for selected region.</td></tr>`;
}

// ---------- VIEW 7: MANAGE USERS (SYSTEM ADMIN ONLY) ----------

function renderUsersView() {
  const tbody = document.querySelector("#usersTable tbody");
  tbody.innerHTML = appState.users
    .map(
      (u) => `
      <tr>
        <td>${u.name}</td>
        <td>${u.username}</td>
        <td>${u.role}</td>
        <td><span class="status-badge ${u.status === "Active" ? "online" : "maintenance"}">${u.status}</span></td>
        <td>${u.lastLogin}</td>
        <td>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="btn-xs" data-edit-user="${u.id}">Edit</button>
            <button type="button" class="btn-xs" data-toggle-user="${u.id}">${u.status === "Active" ? "Deactivate" : "Activate"}</button>
            <button type="button" class="btn-danger-xs" data-delete-user="${u.id}">Delete</button>
          </div>
        </td>
      </tr>`
    )
    .join("");

  tbody.querySelectorAll("[data-edit-user]").forEach((btn) => {
    btn.onclick = () => openUserModal(btn.dataset.editUser);
  });
  tbody.querySelectorAll("[data-toggle-user]").forEach((btn) => {
    btn.onclick = () => {
      const target = appState.users.find((u) => u.id === btn.dataset.toggleUser);
      if (!target) return;
      if (appState.currentUser && target.id === appState.currentUser.id) {
        showToast("Cannot deactivate the currently signed-in administrator.");
        return;
      }
      target.status = target.status === "Active" ? "Inactive" : "Active";
      saveStored(STORAGE_KEYS.users, appState.users);
      renderUsersView();
      showToast(`${target.username} is now ${target.status}.`);
    };
  });
  tbody.querySelectorAll("[data-delete-user]").forEach((btn) => {
    btn.onclick = () => {
      const id = btn.dataset.deleteUser;
      if (appState.currentUser && id === appState.currentUser.id) {
        showToast("Cannot delete the currently signed-in administrator.");
        return;
      }
      appState.users = appState.users.filter((u) => u.id !== id);
      saveStored(STORAGE_KEYS.users, appState.users);
      renderUsersView();
      showToast("User removed.");
    };
  });
}

function openUserModal(userId = null) {
  const modal = document.getElementById("userModal");
  const errEl = document.getElementById("userFormError");
  errEl.classList.add("hidden");

  if (userId) {
    const u = appState.users.find((x) => x.id === userId);
    if (!u) return;
    document.getElementById("userModalTitle").textContent = "Edit User";
    document.getElementById("editUserId").value = u.id;
    document.getElementById("userFormName").value = u.name;
    document.getElementById("userFormUsername").value = u.username;
    document.getElementById("userFormPassword").value = u.password;
    document.getElementById("userFormRole").value = u.role;
    document.getElementById("userFormStatus").value = u.status;
  } else {
    document.getElementById("userModalTitle").textContent = "Add User";
    document.getElementById("userForm").reset();
    document.getElementById("editUserId").value = "";
    document.getElementById("userFormStatus").value = "Active";
  }
  modal.classList.remove("hidden");
}

function closeUserModal() {
  document.getElementById("userModal").classList.add("hidden");
}

function handleUserFormSubmit(e) {
  e.preventDefault();
  const editId = document.getElementById("editUserId").value;
  const name = document.getElementById("userFormName").value.trim();
  const username = document.getElementById("userFormUsername").value.trim();
  const password = document.getElementById("userFormPassword").value;
  const role = document.getElementById("userFormRole").value;
  const status = document.getElementById("userFormStatus").value;
  const errEl = document.getElementById("userFormError");

  const duplicate = appState.users.find((u) => u.username === username && u.id !== editId);
  if (duplicate) {
    errEl.textContent = `Username "${username}" already exists.`;
    errEl.classList.remove("hidden");
    return;
  }

  if (editId) {
    const u = appState.users.find((x) => x.id === editId);
    if (u) {
      u.name = name;
      u.username = username;
      u.password = password;
      u.role = role;
      u.status = status;
    }
    showToast(`Updated user ${username}.`);
  } else {
    appState.users.push({
      id: `USR-${Math.floor(100 + Math.random() * 899)}`,
      name,
      username,
      password,
      role,
      status,
      lastLogin: "Never"
    });
    showToast(`Created user ${username} (${role}).`);
  }

  saveStored(STORAGE_KEYS.users, appState.users);
  closeUserModal();
  renderUsersView();
}

// ---------- VIEW 8: PUBLIC VIEW (GENERAL PUBLIC ONLY) ----------

function renderPublicView() {
  const select = document.getElementById("publicCitySelect");
  if (!select.options.length) {
    appState.stations.forEach((s) => {
      const opt = document.createElement("option");
      opt.value = s.id;
      opt.textContent = s.city;
      select.appendChild(opt);
    });
  }
  select.value = appState.publicStationId;

  const st = appState.stations.find((s) => s.id === appState.publicStationId) || appState.stations[0];
  document.getElementById("publicCoords").textContent = `ID: ${st.id} • ${st.lat.toFixed(2)}°N, ${st.lon.toFixed(2)}°E • ${st.zone} Zone`;
  document.getElementById("pubCityName").textContent = st.city.split(" (")[0];
  document.getElementById("pubTemp").textContent = `${st.temp.toFixed(1)} °C`;
  document.getElementById("pubRain").textContent = `${st.rain.toFixed(1)} mm`;
  document.getElementById("pubHum").textContent = `${st.humidity} %`;
  document.getElementById("pubWind").textContent = `${st.wind} km/h ${st.windDir}`;
  document.getElementById("pubPress").textContent = `${st.pressure} hPa`;
  const aqiLabel = st.aqi >= 150 ? "Poor" : st.aqi >= 100 ? "Mod" : "Good";
  document.getElementById("pubAqi").textContent = `${st.aqi} (${aqiLabel})`;

  const days = renderForecastChart(document.getElementById("publicForecastChart"), st);
  document.getElementById("publicForecastCards").innerHTML = days
    .map(
      (d) => `
      <div class="f-day">
        <div class="f-day-name">${d.day}</div>
        <div class="f-day-temp">${d.temp}°C</div>
        <div class="f-day-rain">Rain ${d.rainProb}%</div>
      </div>`
    )
    .join("");

  const activeAlerts = appState.alerts.filter((a) => a.state !== "RESOLVED");
  document.getElementById("publicAlertsList").innerHTML = activeAlerts.length
    ? activeAlerts
        .map(
          (a) => `
          <div class="adv-card ${a.severity}">
            <div class="adv-head">
              <span class="adv-title">${a.hazard}</span>
              <span class="sev-pill ${a.severity}">${a.severity}</span>
            </div>
            <div class="adv-region">${a.region} • ${a.issuedAt} (${a.state})</div>
            <div class="adv-msg">${a.message}</div>
          </div>`
        )
        .join("")
    : `<div class="muted">No active severe weather warnings at this time.</div>`;
}

// ---------- LIVE STREAM TICK & EVENTS ----------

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

  if (appState.currentUser && appState.view === "dashboard") renderDashboard();
}

function initEvents() {
  // Login & Demo chips
  document.getElementById("loginForm").addEventListener("submit", handleLoginSubmit);
  document.getElementById("publicPortalBtn").addEventListener("click", signInAsPublic);
  document.getElementById("signOutBtn").addEventListener("click", signOut);

  document.querySelectorAll("[data-demo-user]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.getElementById("loginUsername").value = btn.dataset.demoUser;
      document.getElementById("loginPassword").value = btn.dataset.demoPass;
      document.getElementById("loginError").classList.add("hidden");
    });
  });

  // Navigation
  document.querySelectorAll("#sidebarNav .nav-item").forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
  });

  document.querySelectorAll("[data-jump]").forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.jump));
  });

  document.getElementById("mobileMenuBtn").addEventListener("click", () => {
    document.getElementById("sidebar").classList.toggle("open");
  });

  // Map Layer Tabs
  document.querySelectorAll("#mapLayerTabs .tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.layer = btn.dataset.layer;
      document.querySelectorAll("#mapLayerTabs .tab-btn").forEach((b) => b.classList.toggle("active", b === btn));
      renderDashboard();
    });
  });

  // Global search
  document.getElementById("globalSearch").addEventListener("input", (e) => {
    appState.searchQuery = e.target.value;
    const matches = getFilteredStations();
    if (matches.length === 1) appState.selectedStationId = matches[0].id;
    renderActiveView();
  });

  // Live Stream toggle
  document.getElementById("liveToggleBtn").addEventListener("click", () => {
    appState.liveStream = !appState.liveStream;
    const btn = document.getElementById("liveToggleBtn");
    btn.classList.toggle("active", appState.liveStream);
    document.getElementById("liveToggleText").textContent = appState.liveStream ? "Live Stream: ON" : "Live Stream: PAUSED";
    document.getElementById("streamStatusDot").classList.toggle("paused", !appState.liveStream);
    document.getElementById("pipelineStateBadge").textContent = appState.liveStream ? "STREAMING" : "PAUSED";
  });

  // Theme toggle
  document.getElementById("themeToggleBtn").addEventListener("click", () => {
    const html = document.documentElement;
    const next = html.getAttribute("data-theme") === "dark" ? "light" : "dark";
    html.setAttribute("data-theme", next);
    document.getElementById("themeIconSun").style.display = next === "dark" ? "block" : "none";
    document.getElementById("themeIconMoon").style.display = next === "light" ? "block" : "none";
    renderActiveView();
  });

  // Analytics
  ["analyticsRegion", "analyticsRange", "analyticsMetric"].forEach((id) => {
    document.getElementById(id).addEventListener("change", renderAnalytics);
  });
  document.getElementById("exportCsvBtn").addEventListener("click", exportAnalyticsCsv);

  // Forecast & CAP Alert dispatch
  document.getElementById("forecastStationSelect").addEventListener("change", (e) => {
    appState.forecastStationId = e.target.value;
    renderForecastView();
  });

  document.getElementById("alertForm").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!getRoleProfile().canDispatch) return;
    const hazard = document.getElementById("alertHazard").value;
    const severity = document.getElementById("alertSeverity").value;
    const region = document.getElementById("alertZone").value;
    const message = document.getElementById("alertMessage").value.trim();
    if (!message) return;

    const newAlert = {
      id: `CAP-IND-2026-${Math.floor(885 + Math.random() * 100)}`,
      hazard,
      severity,
      region,
      message,
      state: "ISSUED",
      issuedAt: `${getCurrentIstTime(false)} IST`
    };
    appState.alerts.unshift(newAlert);
    saveStored(STORAGE_KEYS.alerts, appState.alerts);

    document.getElementById("alertFeedback").textContent = `Broadcasted ${newAlert.id} (${severity}) to ${region}.`;
    document.getElementById("alertBadgeCount").textContent = String(appState.alerts.filter((a) => a.state !== "RESOLVED").length);
    renderForecastView();
    showToast(`CAP Alert ${newAlert.id} dispatched!`);
  });

  // Ingest Weather Data
  document.getElementById("ingestForm").addEventListener("submit", runIngestionPipeline);

  // Sensors
  document.getElementById("sensorStatusFilter").addEventListener("change", renderSensorsView);

  // Reports
  document.getElementById("generateReportBtn").addEventListener("click", renderReportsView);
  document.getElementById("reportCsvBtn").addEventListener("click", () => {
    if (!appState.currentReport) renderReportsView();
    const rep = appState.currentReport;
    const lines = [rep.headers.join(",")].concat(
      rep.rows.map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    );
    downloadCsvFile(`mausamgrid-${rep.type.toLowerCase().replace(/\s+/g, "-")}.csv`, lines.join("\n"));
    showToast("Downloaded report CSV.");
  });
  document.getElementById("reportPrintBtn").addEventListener("click", () => {
    if (!appState.currentReport) renderReportsView();
    window.print();
  });

  // Manage Users Modal
  document.getElementById("openAddUserBtn").addEventListener("click", () => openUserModal(null));
  document.getElementById("closeUserModalBtn").addEventListener("click", closeUserModal);
  document.getElementById("cancelUserModalBtn").addEventListener("click", closeUserModal);
  document.getElementById("userForm").addEventListener("submit", handleUserFormSubmit);

  // Public City Selector
  document.getElementById("publicCitySelect").addEventListener("change", (e) => {
    appState.publicStationId = e.target.value;
    renderPublicView();
  });
}

// Initialize
updateClock();
setInterval(updateClock, 1000);
setInterval(tickSimulation, 3200);
initEvents();
applySessionUI();
