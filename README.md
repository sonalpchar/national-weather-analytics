# MausamGrid — National Weather Big Data Analytics Platform

Front-end User Interface for the **National Weather Big Data Analytics Platform** mini project.

## Quick Start
Open [`index.html`](index.html) directly in Chrome, Edge, or Firefox. Runs completely offline with zero build dependencies—all maps and charts are rendered using SVG and HTML5 Canvas.

## Modules
1. **Command Overview**: Geo-projected India telemetry map with Temperature, Rainfall Radar, Wind Vectors, and AQI overlays; clickable Station Inspector with 24-hour curve; Kafka + Spark streaming pipeline monitor; and active CAP advisories.
2. **Big Data Analytics**: Time-series explorer with hover crosshair tooltips, regional monsoon departure bar chart, telemetry warehouse table, and client-side CSV dataset export.
3. **Forecast & Warnings**: 7-day WRF + ML ensemble confidence band chart, CAP v1.2 severe weather alert composer, and alert lifecycle controls (`ISSUED` → `ACKNOWLEDGED` → `RESOLVED`).
4. **Sensor Network & ETL**: Automated Weather Station (AWS) and Doppler Radar diagnostics with node state transitions (`ONLINE`, `CALIBRATING`, `MAINTENANCE`).

## Role-Based Access
Use the **Access Role** selector in the sidebar (`Meteorologist (IMD)`, `Disaster Authority (NDMA)`, `Big Data Engineer`, `Public / Citizen Portal`) to demonstrate role-scoped permissions.
