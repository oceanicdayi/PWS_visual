# PWS_visual: Earthquake Early Warning Log Visualization

A web-based visualization tool for analyzing and displaying Earthquake Early Warning (EEW) system logs involved in the PWS (P-Wave System) project. This tool parses raw log files and presents earthquake events, epicenter details, and station reports on an interactive map.

## Project Overview
The system processes raw text logs (`pws_log.txt`) containing sequential reports of earthquake detection. It visualizes the evolution of earthquake parameters (location, magnitude, depth) and the intensity observed at various stations over time.

## Live Demo
[View on GitHub Pages](https://oceanicdayi.github.io/PWS_visual/)

## Features
- **Data Parsing**: Python-based extractor converts unstructured log text into structured JSON data.
- **Interactive Mapping**: Leaflet.js map with a dark theme for clear visualization of seismic data.
- **Event Timeline**: Slider control to step through multiple reports (updates) of the same earthquake event.
- **Intensity Heatmap**: Station markers are color-coded based on Peak Ground Acceleration (PGA) values:
    - 🟢 Green: Low Intensity
    - 🟡 Yellow: Moderate
    - 🔴 Red: High Intensity
- **Event Catalog**: Sidebar navigation to quickly switch between different earthquake events found in the log.

## Technical Details

### Technology Stack
- **Frontend**: HTML5, CSS3 (Modern/Dark Theme), Vanilla JavaScript.
- **Mapping Library**: [Leaflet.js](https://leafletjs.com/) with CartoDB Dark Matter tiles.
- **Data Processing**: Python 3.
- **Deployment**: GitHub Pages.

### Data Structure
The input log format consists of blocks demarcated by `--EQ--` headers.
- **Header**: Contains Origin Time (OT), System Time (ST), Longitude, Latitude, Depth, Magnitude, and an Event ID (`mark`).
- **Site Data**: Follows the header, containing Station Code, Location, SI value, Distance, and PGA.

The `parse_log.py` script aggregates these into a JSON structure grouped by Event ID, where each event contains a list of chronological "reports".

### Usage
1. **Regenerate Data**:
   If the log file changes, run the parser:
   ```bash
   python parse_log.py
   ```
   This updates `data.js`.

2. **Run Locally**:
   Open `index.html` in any modern web browser.

## Security Note
This repository contains a static web application. No sensitive backend keys or secrets are required. Placeholder comments are used where API tokens would typically be placed for premium map services.
