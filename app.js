// App Logic

// Check if data loaded
if (typeof earthquakeData === 'undefined') {
    alert("Error: Data file not found. Please ensure data.js is generated.");
}

// Formatters
const formatTime = (timeStr) => {
    // Input: 2022/01/03 17:46:44.06
    // Just extract time Part
    return timeStr.split(' ')[1] || timeStr;
};

const getMagColor = (mag) => {
    if (mag < 4) return '#22c55e'; // Green
    if (mag < 5.5) return '#eab308'; // Yellow
    return '#ef4444'; // Red
};

const getPGAColor = (pga) => {
    // Simple PGA Scaling for visualization
    // 0-25 (I-IV): Light/Weak
    // 25-80 (V): Moderate
    // 80-250 (VI): Strong
    // 250+ (VII): Very Strong
    // Note: The log values seem small (e.g., 1.28, 0.85). 
    // Wait, let me check the log content again. Found values like 1.28, 4.40, even 20.18.
    // These look like raw Gal values, which are quite small for felt earthquakes unless they are scaled differently?
    // Or maybe they are generic intensity values? "Si: 1.948".
    // 
    // Let's assume standard PGA (Gal) coloring typically used in Taiwan/Japan heatmaps.
    // Low: Blue/Green. High: Youtube-like heatmap (Purple/Red).
    // Let's use a dynamic gradient logic.

    if (pga < 2.5) return '#4f46e5'; // Indigo (Very weak) - using for < 2.5 roughly intensity 1-2
    if (pga < 8) return '#0ea5e9'; // Sky Blue (Weak) - roughly intensity 3
    if (pga < 25) return '#22c55e'; // Green (Light) - roughly intensity 4
    if (pga < 80) return '#eab308'; // Yellow (Moderate) - roughly intensity 5
    if (pga < 250) return '#f97316'; // Orange (Strong) - roughly intensity 6
    return '#ef4444'; // Red (Major)
};

// Initialize Map
// If using a paid tile provider (e.g. Mapbox, Google), place API Token here:
// const API_TOKEN = "*********"; // Sensitive data redacted as per security policy
const map = L.map('map').setView([23.8, 121.0], 7);

// Using CartoDB Dark Matter tiles for premium look
L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
    subdomains: 'abcd',
    maxZoom: 20
}).addTo(map);

// State
let currentEvent = null;
let currentReportIndex = 0;
let layers = {
    epicenter: null,
    stations: L.layerGroup().addTo(map)
};

// Render Event List
const eventsListEl = document.getElementById('eventsList');

function renderEvents(events) {
    eventsListEl.innerHTML = ''; // Clear list

    events.forEach(event => {
        const el = document.createElement('div');
        el.className = 'event-item';
        el.innerHTML = `
            <div class="event-top">
                <span class="event-mag" style="background-color: ${getMagColor(event.reports[0].epicenter.mag)}">M${event.reports[0].epicenter.mag.toFixed(1)}</span>
                <span class="event-time">${event.time}</span>
            </div>
            <div class="event-id">ID: ${event.id} (${event.reports.length} reports)</div>
        `;
        el.addEventListener('click', () => selectEvent(event, el));
        eventsListEl.appendChild(el);
    });
}

// Initial Render
renderEvents(earthquakeData);

// Filters Logic
const startDateInput = document.getElementById('startDate');
const endDateInput = document.getElementById('endDate');
const minMagInput = document.getElementById('minMag');
const magValueDisplay = document.getElementById('magValue');

// Parse date helper (YYYY/MM/DD HH:mm:ss -> Date Object)
const parseDate = (str) => {
    // 2022/01/04 07:17:30.25 -> 2022-01-04T07:17:30.25
    return new Date(str.replace(/\//g, '-').replace(' ', 'T'));
};

const filterEvents = () => {
    const minMag = parseFloat(minMagInput.value);
    const start = startDateInput.value ? new Date(startDateInput.value) : null;
    const end = endDateInput.value ? new Date(endDateInput.value) : null;

    // Set end date to end of day if present
    if (end) end.setHours(23, 59, 59, 999);

    const filtered = earthquakeData.filter(event => {
        const mag = event.reports[0].epicenter.mag;
        const time = parseDate(event.time);

        if (mag < minMag) return false;
        if (start && time < start) return false;
        if (end && time > end) return false;

        return true;
    });

    renderEvents(filtered);
    magValueDisplay.innerText = minMag;
};

// Event Listeners
startDateInput.addEventListener('change', filterEvents);
endDateInput.addEventListener('change', filterEvents);
minMagInput.addEventListener('input', () => {
    magValueDisplay.innerText = minMagInput.value;
    filterEvents();
});

// Select Event
function selectEvent(event, el) {
    // UI Active State
    document.querySelectorAll('.event-item').forEach(e => e.classList.remove('active'));
    el.classList.add('active');

    currentEvent = event;
    currentReportIndex = event.reports.length - 1; // Default to final report

    // Show Overlay
    document.getElementById('infoOverlay').style.display = 'block';

    // Setup Slider
    const slider = document.getElementById('timelineSlider');
    slider.max = event.reports.length - 1;
    slider.value = currentReportIndex;

    renderReport();
}

// Render Specific Report on Map
function renderReport() {
    if (!currentEvent) return;

    const report = currentEvent.reports[currentReportIndex];

    // Update Stats
    document.getElementById('eventTitle').innerText = `Event: ${currentEvent.id}`;
    document.getElementById('eventTime').innerText = formatTime(report.origin_time);
    document.getElementById('eventMag').innerText = report.epicenter.mag.toFixed(1);
    document.getElementById('eventMag').style.color = getMagColor(report.epicenter.mag);
    document.getElementById('eventDepth').innerText = `${report.epicenter.depth} km`;
    document.getElementById('reportCount').innerText = `#${report.nth} (${report.type})`;
    document.getElementById('timelineStatus').innerText = `Report ${currentReportIndex + 1} of ${currentEvent.reports.length}`;

    // Clear Layers
    if (layers.epicenter) map.removeLayer(layers.epicenter);
    layers.stations.clearLayers();

    // Draw Epicenter (Star or Large Circle)
    // Custom Icon for Star would be better, but circle is easier for now
    layers.epicenter = L.circleMarker([report.epicenter.lat, report.epicenter.lon], {
        radius: 15,
        fillColor: '#ef4444',
        color: '#fff',
        weight: 3,
        opacity: 1,
        fillOpacity: 0.8
    }).addTo(map).bindPopup(`
        <b>Epicenter</b><br>
        Mag: ${report.epicenter.mag}<br>
        Depth: ${report.epicenter.depth}km<br>
        Lon: ${report.epicenter.lon}<br>
        Lat: ${report.epicenter.lat}
    `);

    // Animate Pulse (CSS class could be added if using L.divIcon)

    // Draw Stations
    report.sites.forEach(site => {
        const color = getPGAColor(site.pga);
        L.circleMarker([site.lat, site.lon], {
            radius: 6,
            fillColor: color,
            color: 'transparent', // No border for cleaner look
            weight: 0,
            fillOpacity: 0.8
        }).addTo(layers.stations).bindPopup(`
            <b>Site: ${site.code}</b><br>
            PGA: ${site.pga.toFixed(2)}<br>
            Dist: ${site.dist.toFixed(1)}km<br>
            SI: ${site.si.toFixed(2)}
        `);
    });

    // Map View Logic (Center on epicenter on first load of event, or keep user view?)
    // Let's pan to epicenter if it's the first time viewing this event, 
    // but maybe not every time we slide the slider.
    // For now, just pan.
    map.panTo([report.epicenter.lat, report.epicenter.lon]);
}

// Timeline Logic
const slider = document.getElementById('timelineSlider');
const prevBtn = document.getElementById('prevReport');
const nextBtn = document.getElementById('nextReport');

slider.addEventListener('input', (e) => {
    currentReportIndex = parseInt(e.target.value);
    renderReport();
});

prevBtn.addEventListener('click', () => {
    if (currentReportIndex > 0) {
        currentReportIndex--;
        slider.value = currentReportIndex;
        renderReport();
    }
});

nextBtn.addEventListener('click', () => {
    if (currentEvent && currentReportIndex < currentEvent.reports.length - 1) {
        currentReportIndex++;
        slider.value = currentReportIndex;
        renderReport();
    }
});
