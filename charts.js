// Interactive SVG Map & HTML5 Canvas Telemetry Charts

function getThemeColors() {
  const styles = getComputedStyle(document.documentElement);
  return {
    text: styles.getPropertyValue("--text").trim() || "#142221",
    muted: styles.getPropertyValue("--text-muted").trim() || "#4b5e5b",
    accent: styles.getPropertyValue("--accent").trim() || "#0f766e",
    accent2: styles.getPropertyValue("--accent-2").trim() || "#0369a1",
    cardBg: styles.getPropertyValue("--bg-card").trim() || "#ffffff",
    isDark: document.documentElement.getAttribute("data-theme") === "dark"
  };
}

function drawRoundedBar(ctx, x, y, w, h, r) {
  if (typeof ctx.roundRect === "function") {
    ctx.roundRect(x, y, w, h, r);
  } else {
    ctx.rect(x, y, w, h);
  }
}

function getLayerColor(station, layer) {
  if (layer === "temperature") {
    if (station.temp >= 35) return "#dc2626";
    if (station.temp >= 30) return "#d97706";
    if (station.temp >= 22) return "#0d9488";
    return "#0284c7";
  }
  if (layer === "precipitation") {
    if (station.rain >= 35) return "#1d4ed8";
    if (station.rain >= 15) return "#0284c7";
    if (station.rain >= 3) return "#059669";
    return "#64748b";
  }
  if (layer === "wind") {
    if (station.wind >= 35) return "#dc2626";
    if (station.wind >= 22) return "#d97706";
    return "#059669";
  }
  // aqi
  if (station.aqi >= 150) return "#dc2626";
  if (station.aqi >= 100) return "#d97706";
  if (station.aqi >= 60) return "#0284c7";
  return "#059669";
}

function getLayerDisplayValue(station, layer) {
  if (layer === "temperature") return `${station.temp.toFixed(1)}°`;
  if (layer === "precipitation") return `${station.rain.toFixed(1)}mm`;
  if (layer === "wind") return `${station.wind}km/h`;
  return `${station.aqi}`;
}

function renderMapLegend(legendEl, layer) {
  const configs = {
    temperature: {
      label: "Surface Temp (°C): 10° — 40°+",
      gradient: "linear-gradient(90deg, #0284c7, #0d9488, #d97706, #dc2626)"
    },
    precipitation: {
      label: "24h Rainfall (mm): 0 — 55+",
      gradient: "linear-gradient(90deg, #64748b, #059669, #0284c7, #1d4ed8)"
    },
    wind: {
      label: "Wind Speed (km/h): 10 — 50+",
      gradient: "linear-gradient(90deg, #059669, #d97706, #dc2626)"
    },
    aqi: {
      label: "Air Quality Index: Good — Poor",
      gradient: "linear-gradient(90deg, #059669, #0284c7, #d97706, #dc2626)"
    }
  };
  const cfg = configs[layer];
  legendEl.innerHTML = `<span>${cfg.label}</span><span class="legend-bar" style="background:${cfg.gradient}"></span>`;
}

function renderIndiaMap(svgEl, legendEl, stations, layer, selectedId, onSelect) {
  const ns = "http://www.w3.org/2000/svg";
  const theme = getThemeColors();
  svgEl.innerHTML = "";

  // Subtle lat/lon graticule
  const gridGroup = document.createElementNS(ns, "g");
  gridGroup.setAttribute("stroke", theme.isDark ? "rgba(148,163,184,0.14)" : "rgba(20,34,33,0.09)");
  gridGroup.setAttribute("stroke-width", "1");
  gridGroup.setAttribute("stroke-dasharray", "3 4");
  for (let lat = 10; lat <= 35; lat += 5) {
    const p1 = projectLatLon(lat, 68);
    const p2 = projectLatLon(lat, 98);
    const line = document.createElementNS(ns, "line");
    line.setAttribute("x1", p1.x); line.setAttribute("y1", p1.y);
    line.setAttribute("x2", p2.x); line.setAttribute("y2", p2.y);
    gridGroup.appendChild(line);
  }
  for (let lon = 70; lon <= 95; lon += 5) {
    const p1 = projectLatLon(7.5, lon);
    const p2 = projectLatLon(37.5, lon);
    const line = document.createElementNS(ns, "line");
    line.setAttribute("x1", p1.x); line.setAttribute("y1", p1.y);
    line.setAttribute("x2", p2.x); line.setAttribute("y2", p2.y);
    gridGroup.appendChild(line);
  }
  svgEl.appendChild(gridGroup);

  // India silhouette path
  const points = INDIA_OUTLINE_COORDS.map(([lat, lon]) => {
    const p = projectLatLon(lat, lon);
    return `${p.x},${p.y}`;
  }).join(" ");

  const indiaPoly = document.createElementNS(ns, "polygon");
  indiaPoly.setAttribute("points", points);
  indiaPoly.setAttribute("fill", theme.isDark ? "rgba(20, 184, 166, 0.12)" : "rgba(15, 118, 110, 0.10)");
  indiaPoly.setAttribute("stroke", theme.accent);
  indiaPoly.setAttribute("stroke-width", "1.8");
  indiaPoly.setAttribute("stroke-linejoin", "round");
  svgEl.appendChild(indiaPoly);

  // Sea labels
  const seaLabels = [
    { text: "ARABIAN SEA", lat: 14.5, lon: 70.0 },
    { text: "BAY OF BENGAL", lat: 14.8, lon: 87.5 },
    { text: "INDIAN OCEAN", lat: 7.2, lon: 78.5 }
  ];
  seaLabels.forEach((s) => {
    const p = projectLatLon(s.lat, s.lon);
    const txt = document.createElementNS(ns, "text");
    txt.setAttribute("x", p.x);
    txt.setAttribute("y", p.y);
    txt.setAttribute("fill", theme.isDark ? "rgba(158, 176, 173, 0.4)" : "rgba(75, 94, 91, 0.45)");
    txt.setAttribute("font-size", "10");
    txt.setAttribute("letter-spacing", "2");
    txt.setAttribute("text-anchor", "middle");
    txt.textContent = s.text;
    svgEl.appendChild(txt);
  });

  // Layer overlays behind stations
  stations.forEach((st) => {
    const pos = projectLatLon(st.lat, st.lon);
    const color = getLayerColor(st, layer);

    if (layer === "precipitation" && st.rain > 5) {
      const r = Math.min(54, 16 + st.rain * 0.75);
      const halo = document.createElementNS(ns, "circle");
      halo.setAttribute("cx", pos.x);
      halo.setAttribute("cy", pos.y);
      halo.setAttribute("r", r);
      halo.setAttribute("fill", color);
      halo.setAttribute("fill-opacity", "0.20");
      svgEl.appendChild(halo);
    } else if (layer === "temperature") {
      const halo = document.createElementNS(ns, "circle");
      halo.setAttribute("cx", pos.x);
      halo.setAttribute("cy", pos.y);
      halo.setAttribute("r", "24");
      halo.setAttribute("fill", color);
      halo.setAttribute("fill-opacity", "0.14");
      svgEl.appendChild(halo);
    } else if (layer === "wind") {
      const dirAngles = { N: -90, NE: -45, E: 0, SE: 45, SSE: 67, ESE: 22, S: 90, SW: 135, WSW: 157, W: 180, WNW: 202, NW: -135 };
      const deg = dirAngles[st.windDir] ?? 0;
      const rad = (deg * Math.PI) / 180;
      const len = 14 + st.wind * 0.45;
      const x2 = pos.x + Math.cos(rad) * len;
      const y2 = pos.y + Math.sin(rad) * len;
      const vec = document.createElementNS(ns, "line");
      vec.setAttribute("x1", pos.x); vec.setAttribute("y1", pos.y);
      vec.setAttribute("x2", x2); vec.setAttribute("y2", y2);
      vec.setAttribute("stroke", color);
      vec.setAttribute("stroke-width", "2.2");
      vec.setAttribute("stroke-linecap", "round");
      svgEl.appendChild(vec);
    }
  });

  // Station pins
  stations.forEach((st) => {
    const pos = projectLatLon(st.lat, st.lon);
    const color = getLayerColor(st, layer);
    const isSelected = st.id === selectedId;

    const g = document.createElementNS(ns, "g");
    g.style.cursor = "pointer";
    g.addEventListener("click", () => onSelect(st.id));

    if (isSelected) {
      const ring = document.createElementNS(ns, "circle");
      ring.setAttribute("cx", pos.x);
      ring.setAttribute("cy", pos.y);
      ring.setAttribute("r", "13");
      ring.setAttribute("fill", "none");
      ring.setAttribute("stroke", theme.accent);
      ring.setAttribute("stroke-width", "2");
      ring.setAttribute("stroke-dasharray", "3 2");
      g.appendChild(ring);
    }

    const dot = document.createElementNS(ns, "circle");
    dot.setAttribute("cx", pos.x);
    dot.setAttribute("cy", pos.y);
    dot.setAttribute("r", isSelected ? "7.5" : "5.8");
    dot.setAttribute("fill", color);
    dot.setAttribute("stroke", theme.cardBg);
    dot.setAttribute("stroke-width", "1.8");
    g.appendChild(dot);

    const shortName = st.city.split(" (")[0];
    const leftSideIds = new Set(["IMD-AHM-005", "IMD-BLR-007", "IMD-JAI-012"]);
    const isLeft = leftSideIds.has(st.id);
    const lbl = document.createElementNS(ns, "text");
    lbl.setAttribute("x", isLeft ? pos.x - 10 : pos.x + 10);
    lbl.setAttribute("y", pos.y + (st.id === "IMD-BLR-007" ? 4 : st.id === "IMD-CHE-009" ? 3 : 3));
    if (isLeft) lbl.setAttribute("text-anchor", "end");
    lbl.setAttribute("fill", isSelected ? theme.text : theme.muted);
    lbl.setAttribute("font-size", isSelected ? "11.5" : "10");
    lbl.setAttribute("font-weight", isSelected ? "700" : "600");
    lbl.textContent = `${shortName} (${getLayerDisplayValue(st, layer)})`;
    g.appendChild(lbl);

    svgEl.appendChild(g);
  });

  renderMapLegend(legendEl, layer);
}

function renderStationMiniChart(canvas, station) {
  const ctx = canvas.getContext("2d");
  const theme = getThemeColors();
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const temps = station.hourlyTemp;
  const rains = station.hourlyRain;
  const padL = 26, padR = 10, padT = 12, padB = 20;
  const cw = w - padL - padR;
  const ch = h - padT - padB;

  const minT = Math.min(...temps) - 2;
  const maxT = Math.max(...temps) + 2;
  const maxR = Math.max(8, ...rains);

  ctx.strokeStyle = theme.isDark ? "rgba(148, 163, 184, 0.16)" : "rgba(20, 34, 33, 0.10)";
  ctx.lineWidth = 1;
  [0.25, 0.5, 0.75].forEach((f) => {
    const y = padT + ch * f;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(w - padR, y);
    ctx.stroke();
  });

  // Rainfall bars
  const barW = (cw / temps.length) * 0.5;
  rains.forEach((r, i) => {
    const x = padL + (i / (temps.length - 1)) * cw - barW / 2;
    const bh = (r / maxR) * ch * 0.65;
    ctx.fillStyle = "rgba(2, 132, 199, 0.30)";
    ctx.fillRect(x, padT + ch - bh, barW, bh);
  });

  // Temp polyline
  ctx.strokeStyle = "#d97706";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  temps.forEach((t, i) => {
    const x = padL + (i / (temps.length - 1)) * cw;
    const y = padT + ch - ((t - minT) / (maxT - minT)) * ch;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  ctx.fillStyle = theme.muted;
  ctx.font = "10px monospace";
  ctx.fillText(`${Math.round(maxT)}°`, 2, padT + 6);
  ctx.fillText(`${Math.round(minT)}°`, 2, padT + ch);
  ctx.fillText("-24h", padL, h - 4);
  ctx.fillText("-12h", padL + cw * 0.47, h - 4);
  ctx.fillText("Now", w - 26, h - 4);
}

function renderAnalyticsTimeChart(canvas, points, baseline, labels, unit, tooltipEl) {
  const ctx = canvas.getContext("2d");
  const theme = getThemeColors();
  const w = canvas.width;
  const h = canvas.height;
  const padL = 48, padR = 18, padT = 18, padB = 30;
  const cw = w - padL - padR;
  const ch = h - padT - padB;

  const allVals = [...points, ...baseline];
  const minV = Math.min(...allVals) * 0.9;
  const maxV = Math.max(...allVals) * 1.1 || 10;

  function draw(hoverIdx = -1) {
    ctx.clearRect(0, 0, w, h);

    ctx.strokeStyle = theme.isDark ? "rgba(148, 163, 184, 0.14)" : "rgba(20, 34, 33, 0.10)";
    ctx.lineWidth = 1;
    ctx.fillStyle = theme.muted;
    ctx.font = "11px monospace";
    for (let i = 0; i <= 4; i++) {
      const f = i / 4;
      const y = padT + ch * f;
      const val = maxV - f * (maxV - minV);
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(w - padR, y);
      ctx.stroke();
      ctx.fillText(`${val.toFixed(1)}`, 6, y + 4);
    }

    // Baseline dashed
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = "#d97706";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    baseline.forEach((v, i) => {
      const x = padL + (i / (baseline.length - 1)) * cw;
      const y = padT + ch - ((v - minV) / (maxV - minV)) * ch;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.restore();

    // Area fill
    const grad = ctx.createLinearGradient(0, padT, 0, padT + ch);
    grad.addColorStop(0, "rgba(15, 118, 110, 0.25)");
    grad.addColorStop(1, "rgba(15, 118, 110, 0.01)");
    ctx.beginPath();
    points.forEach((v, i) => {
      const x = padL + (i / (points.length - 1)) * cw;
      const y = padT + ch - ((v - minV) / (maxV - minV)) * ch;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.lineTo(padL + cw, padT + ch);
    ctx.lineTo(padL, padT + ch);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // Main line
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    points.forEach((v, i) => {
      const x = padL + (i / (points.length - 1)) * cw;
      const y = padT + ch - ((v - minV) / (maxV - minV)) * ch;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();

    const step = Math.max(1, Math.floor(labels.length / 6));
    ctx.fillStyle = theme.muted;
    labels.forEach((lbl, i) => {
      if (i % step === 0 || i === labels.length - 1) {
        const x = padL + (i / (labels.length - 1)) * cw;
        ctx.fillText(lbl, Math.min(w - 42, Math.max(padL, x - 14)), h - 8);
      }
    });

    if (hoverIdx >= 0 && hoverIdx < points.length) {
      const x = padL + (hoverIdx / (points.length - 1)) * cw;
      const y = padT + ch - ((points[hoverIdx] - minV) / (maxV - minV)) * ch;
      ctx.strokeStyle = theme.isDark ? "rgba(255,255,255,0.28)" : "rgba(20,34,33,0.25)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, padT);
      ctx.lineTo(x, padT + ch);
      ctx.stroke();

      ctx.fillStyle = theme.accent;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  draw();

  canvas.onmousemove = (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const mx = (e.clientX - rect.left) * scaleX;
    const rel = Math.max(0, Math.min(1, (mx - padL) / cw));
    const idx = Math.round(rel * (points.length - 1));
    draw(idx);
    tooltipEl.style.display = "block";
    tooltipEl.style.left = `${Math.min(rect.width - 170, Math.max(8, e.clientX - rect.left + 12))}px`;
    tooltipEl.style.top = `${Math.max(8, e.clientY - rect.top - 36)}px`;
    tooltipEl.innerHTML = `${labels[idx]}<br/>Obs: <b>${points[idx].toFixed(1)} ${unit}</b> | Base: ${baseline[idx].toFixed(1)} ${unit}`;
  };

  canvas.onmouseleave = () => {
    draw(-1);
    tooltipEl.style.display = "none";
  };
}

function renderRegionalBarChart(canvas, departures) {
  const ctx = canvas.getContext("2d");
  const theme = getThemeColors();
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const padL = 44, padR = 16, padT = 20, padB = 34;
  const cw = w - padL - padR;
  const ch = h - padT - padB;
  const zeroY = padT + ch * 0.55;
  const maxAbs = 30;

  ctx.strokeStyle = theme.isDark ? "rgba(148, 163, 184, 0.35)" : "rgba(20, 34, 33, 0.28)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(padL, zeroY);
  ctx.lineTo(w - padR, zeroY);
  ctx.stroke();

  ctx.fillStyle = theme.muted;
  ctx.font = "11px monospace";
  ctx.fillText("+30%", 4, padT + 10);
  ctx.fillText("0%", 14, zeroY + 4);
  ctx.fillText("-30%", 4, padT + ch);

  const slotW = cw / departures.length;
  const barW = slotW * 0.52;

  departures.forEach((d, i) => {
    const x = padL + i * slotW + (slotW - barW) / 2;
    const barH = (Math.abs(d.departure) / maxAbs) * (ch * 0.45);
    const y = d.departure >= 0 ? zeroY - barH : zeroY;
    ctx.fillStyle = d.departure >= 0 ? "#0f766e" : "#d97706";
    ctx.beginPath();
    drawRoundedBar(ctx, x, y, barW, barH, 4);
    ctx.fill();

    ctx.fillStyle = theme.text;
    ctx.font = "11px monospace";
    ctx.textAlign = "center";
    ctx.fillText(`${d.departure > 0 ? "+" : ""}${d.departure}%`, x + barW / 2, d.departure >= 0 ? y - 6 : y + barH + 14);

    ctx.fillStyle = theme.muted;
    ctx.font = "11px sans-serif";
    ctx.fillText(d.zone, x + barW / 2, h - 10);
  });
  ctx.textAlign = "left";
}

function renderForecastChart(canvas, station) {
  const ctx = canvas.getContext("2d");
  const theme = getThemeColors();
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const days = ["Day 1", "Day 2", "Day 3", "Day 4", "Day 5", "Day 6", "Day 7"];
  const base = station.temp;
  const mean = days.map((_, i) => Number((base + Math.sin(i * 0.9) * 2.1 - i * 0.15).toFixed(1)));
  const upper = mean.map((v, i) => v + 1.1 + i * 0.35);
  const lower = mean.map((v, i) => v - 1.1 - i * 0.35);

  const padL = 44, padR = 20, padT = 18, padB = 30;
  const cw = w - padL - padR;
  const ch = h - padT - padB;
  const minV = Math.min(...lower) - 2;
  const maxV = Math.max(...upper) + 2;

  ctx.strokeStyle = theme.isDark ? "rgba(148, 163, 184, 0.15)" : "rgba(20, 34, 33, 0.10)";
  ctx.lineWidth = 1;
  ctx.fillStyle = theme.muted;
  ctx.font = "11px monospace";
  for (let i = 0; i <= 4; i++) {
    const y = padT + (ch * i) / 4;
    const val = maxV - ((maxV - minV) * i) / 4;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(w - padR, y);
    ctx.stroke();
    ctx.fillText(`${val.toFixed(0)}°C`, 6, y + 4);
  }

  // Confidence band polygon (ocean blue tint, no purple)
  ctx.beginPath();
  upper.forEach((v, i) => {
    const x = padL + (i / (days.length - 1)) * cw;
    const y = padT + ch - ((v - minV) / (maxV - minV)) * ch;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  for (let i = days.length - 1; i >= 0; i--) {
    const x = padL + (i / (days.length - 1)) * cw;
    const y = padT + ch - ((lower[i] - minV) / (maxV - minV)) * ch;
    ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = "rgba(3, 105, 161, 0.16)";
  ctx.fill();

  // Mean forecast line
  ctx.strokeStyle = theme.accent;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  mean.forEach((v, i) => {
    const x = padL + (i / (days.length - 1)) * cw;
    const y = padT + ch - ((v - minV) / (maxV - minV)) * ch;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.stroke();

  mean.forEach((v, i) => {
    const x = padL + (i / (days.length - 1)) * cw;
    const y = padT + ch - ((v - minV) / (maxV - minV)) * ch;
    ctx.fillStyle = theme.accent;
    ctx.beginPath();
    ctx.arc(x, y, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = theme.text;
    ctx.font = "11px monospace";
    ctx.textAlign = "center";
    ctx.fillText(`${v}°`, x, y - 10);
    ctx.fillStyle = theme.muted;
    ctx.fillText(days[i], x, h - 8);
  });
  ctx.textAlign = "left";

  return days.map((d, i) => ({
    day: d,
    temp: mean[i],
    rainProb: Math.min(95, Math.max(5, Math.round(station.rain * 1.4 + (i % 3) * 12)))
  }));
}
