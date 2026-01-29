/**
 * Antarctic Penguin Tracker
 * Visualizes Adélie penguin GPS tracking data on an interactive map
 */

// ==================== Configuration ====================
const CONFIG = {
    CSV_PATH: '/0244399/1.1/data/0-data/copa_adpe_ncei.csv',
    MAP_CENTER: [-65, -56],
    MAP_ZOOM: 6,
    MIN_ZOOM: 4,
    MAX_ZOOM: 12,
    ANIMATION_INTERVAL: 100, // ms between frames
    TRAIL_MAX_POINTS: 200, // Maximum trail points to show
    STORAGE_KEY: 'penguin_tracker_state',
};

// Penguin colors - vibrant and distinguishable
const PENGUIN_COLORS = {
    'ADPE1': '#f472b6', // Pink
    'ADPE2': '#60a5fa', // Blue
    'ADPE3': '#4ade80', // Green
    'ADPE4': '#fbbf24', // Yellow
    'ADPE5': '#a78bfa', // Purple
    'ADPE6': '#f87171', // Red
    'ADPE7': '#2dd4bf', // Teal
    'ADPE8': '#fb923c', // Orange
    'ADPE9': '#e879f9', // Fuchsia
    'ADPE10': '#38bdf8', // Sky
};

// ==================== State ====================
let map = null;
let penguinData = {};
let allTimestamps = [];
let currentTimeIndex = 0;
let isPlaying = false;
let playbackSpeed = 1;
let animationInterval = null;
let penguinMarkers = {};
let penguinTrails = {};
let selectedPenguin = null;

// ==================== DOM Elements ====================
const elements = {
    currentDate: document.getElementById('current-date'),
    btnPlay: document.getElementById('btn-play'),
    btnSkipBack: document.getElementById('btn-skip-back'),
    btnSkipBackLarge: document.getElementById('btn-skip-back-large'),
    btnSkipForward: document.getElementById('btn-skip-forward'),
    btnSkipForwardLarge: document.getElementById('btn-skip-forward-large'),
    iconPlay: document.getElementById('icon-play'),
    iconPause: document.getElementById('icon-pause'),
    speedSelect: document.getElementById('speed-select'),
    penguinSidebar: document.getElementById('penguin-sidebar'),
    closeSidebar: document.getElementById('close-sidebar'),
    penguinName: document.getElementById('penguin-name'),
    penguinSex: document.getElementById('penguin-sex'),
    penguinAge: document.getElementById('penguin-age'),
    penguinStage: document.getElementById('penguin-stage'),
    penguinPosition: document.getElementById('penguin-position'),
    penguinPoints: document.getElementById('penguin-points'),
    penguinColor: document.getElementById('penguin-color'),
    resumeToast: document.getElementById('resume-toast'),
    resumeText: document.getElementById('resume-text'),
};

// ==================== Initialization ====================
async function init() {
    console.log('🐧 Initializing Antarctic Penguin Tracker...');

    initMap();
    await loadData();
    initControls();
    restoreState();
    updateDisplay();

    console.log('🐧 Ready! Total penguins:', Object.keys(penguinData).length);
}

function initMap() {
    // Create map centered on Antarctic Peninsula
    map = L.map('map', {
        center: CONFIG.MAP_CENTER,
        zoom: CONFIG.MAP_ZOOM,
        minZoom: CONFIG.MIN_ZOOM,
        maxZoom: CONFIG.MAX_ZOOM,
        zoomControl: true,
        attributionControl: true,
    });

    // ESRI World Imagery - great for Antarctic
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community',
        maxZoom: 19,
    }).addTo(map);

    // Add a subtle overlay for better visibility
    L.tileLayer('https://stamen-tiles.a.ssl.fastly.net/toner-lines/{z}/{x}/{y}.png', {
        opacity: 0.15,
        maxZoom: 19,
    }).addTo(map);
}

// ==================== Data Loading ====================
async function loadData() {
    try {
        const response = await fetch(CONFIG.CSV_PATH);
        const csvText = await response.text();
        parseCSV(csvText);
    } catch (error) {
        console.error('Failed to load data:', error);
        elements.currentDate.textContent = 'Error loading data';
    }
}

function parseCSV(csvText) {
    const lines = csvText.trim().split('\n');
    const headers = lines[0].split(',');

    const timestampSet = new Set();

    for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(',');
        if (values.length < 9) continue;

        const record = {
            birdId: values[0].trim(),
            sex: values[1].trim(),
            age: values[2].trim(),
            breedStage: values[3].trim(),
            date: values[4].trim(),
            time: values[5].trim(),
            lat: parseFloat(values[6]),
            lng: parseFloat(values[7]),
            quality: parseInt(values[8]),
        };

        // Parse timestamp
        const timestamp = parseTimestamp(record.date, record.time);
        record.timestamp = timestamp;

        // Group by penguin
        if (!penguinData[record.birdId]) {
            penguinData[record.birdId] = {
                id: record.birdId,
                sex: record.sex,
                age: record.age,
                breedStage: record.breedStage,
                positions: [],
            };
        }

        penguinData[record.birdId].positions.push({
            lat: record.lat,
            lng: record.lng,
            timestamp: timestamp,
            quality: record.quality,
        });

        timestampSet.add(timestamp);
    }

    // Sort timestamps and penguin positions
    allTimestamps = Array.from(timestampSet).sort((a, b) => a - b);

    for (const penguin of Object.values(penguinData)) {
        penguin.positions.sort((a, b) => a.timestamp - b.timestamp);
    }

    console.log(`📊 Loaded ${lines.length - 1} data points for ${Object.keys(penguinData).length} penguins`);
}

function parseTimestamp(dateStr, timeStr) {
    // Date format: DD/MM/YYYY or D/M/YYYY
    const dateParts = dateStr.split('/');
    const day = parseInt(dateParts[0]);
    const month = parseInt(dateParts[1]) - 1;
    const year = parseInt(dateParts[2]);

    // Time format: H:MM:SS
    const timeParts = timeStr.split(':');
    const hours = parseInt(timeParts[0]);
    const minutes = parseInt(timeParts[1]);
    const seconds = parseInt(timeParts[2] || 0);

    return new Date(year, month, day, hours, minutes, seconds).getTime();
}

// ==================== Timeline Helpers ====================
function findTimeIndexForOffset(offsetMs) {
    if (allTimestamps.length === 0) return 0;

    const currentTime = allTimestamps[currentTimeIndex];
    const targetTime = currentTime + offsetMs;

    // For backward navigation (negative offset)
    if (offsetMs < 0) {
        // Find the last timestamp that is <= targetTime
        for (let i = currentTimeIndex; i >= 0; i--) {
            if (allTimestamps[i] <= targetTime) {
                return i;
            }
        }
        return 0; // If no earlier timestamp found, go to start
    }

    // For forward navigation (positive offset)
    for (let i = currentTimeIndex; i < allTimestamps.length; i++) {
        if (allTimestamps[i] >= targetTime) {
            return i;
        }
    }
    return allTimestamps.length - 1; // If no later timestamp found, go to end
}

function formatDate(date) {
    return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

function formatShortDate(date) {
    return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    });
}

// ==================== Controls ====================
function initControls() {
    // Play/Pause
    elements.btnPlay.addEventListener('click', togglePlay);

    // Skip back 12 hours
    elements.btnSkipBack.addEventListener('click', () => {
        const offset = -12 * 60 * 60 * 1000; // 12 hours in ms
        currentTimeIndex = findTimeIndexForOffset(offset);
        updateDisplay();
        saveState();
    });

    // Skip back 2 days
    elements.btnSkipBackLarge.addEventListener('click', () => {
        const offset = -2 * 24 * 60 * 60 * 1000; // 2 days in ms
        currentTimeIndex = findTimeIndexForOffset(offset);
        updateDisplay();
        saveState();
    });

    // Skip forward 12 hours
    elements.btnSkipForward.addEventListener('click', () => {
        const offset = 12 * 60 * 60 * 1000; // 12 hours in ms
        currentTimeIndex = findTimeIndexForOffset(offset);
        updateDisplay();
        saveState();
    });

    // Skip forward 2 days
    elements.btnSkipForwardLarge.addEventListener('click', () => {
        const offset = 2 * 24 * 60 * 60 * 1000; // 2 days in ms
        currentTimeIndex = findTimeIndexForOffset(offset);
        updateDisplay();
        saveState();
    });

    // Speed control
    elements.speedSelect.addEventListener('change', (e) => {
        playbackSpeed = parseFloat(e.target.value);
        if (isPlaying) {
            stopAnimation();
            startAnimation();
        }
        saveState();
    });

    // Sidebar close
    elements.closeSidebar.addEventListener('click', closeSidebar);
}

function togglePlay() {
    if (isPlaying) {
        pause();
    } else {
        play();
    }
}

function play() {
    isPlaying = true;
    elements.iconPlay.classList.add('hidden');
    elements.iconPause.classList.remove('hidden');
    startAnimation();
}

function pause() {
    isPlaying = false;
    elements.iconPlay.classList.remove('hidden');
    elements.iconPause.classList.add('hidden');
    stopAnimation();
    saveState();
}

function startAnimation() {
    const interval = CONFIG.ANIMATION_INTERVAL / playbackSpeed;
    animationInterval = setInterval(() => {
        if (currentTimeIndex < allTimestamps.length - 1) {
            currentTimeIndex++;
            updateDisplay();
        } else {
            pause();
        }
    }, interval);
}

function stopAnimation() {
    if (animationInterval) {
        clearInterval(animationInterval);
        animationInterval = null;
    }
}

// ==================== Display Update ====================
function updateDisplay() {
    if (allTimestamps.length === 0) return;

    const currentTime = allTimestamps[currentTimeIndex];

    // Update date display
    elements.currentDate.textContent = formatDate(new Date(currentTime));

    // Update each penguin
    for (const [penguinId, penguin] of Object.entries(penguinData)) {
        updatePenguin(penguinId, penguin, currentTime);
    }
}

function updatePenguin(penguinId, penguin, currentTime) {
    // Find current and historical positions
    const visiblePositions = penguin.positions.filter(p => p.timestamp <= currentTime);

    if (visiblePositions.length === 0) {
        // Penguin not yet tracking - hide marker and trail
        if (penguinMarkers[penguinId]) {
            penguinMarkers[penguinId].setOpacity(0);
        }
        if (penguinTrails[penguinId]) {
            penguinTrails[penguinId].setLatLngs([]);
        }
        return;
    }

    const currentPos = visiblePositions[visiblePositions.length - 1];
    const color = PENGUIN_COLORS[penguinId] || '#38bdf8';

    // Update or create marker
    if (!penguinMarkers[penguinId]) {
        const marker = createPenguinMarker(penguinId, color, currentPos);
        penguinMarkers[penguinId] = marker;
    } else {
        penguinMarkers[penguinId].setLatLng([currentPos.lat, currentPos.lng]);
        penguinMarkers[penguinId].setOpacity(1);
    }

    // Update trail
    const trailPositions = visiblePositions.slice(-CONFIG.TRAIL_MAX_POINTS);
    const trailLatLngs = trailPositions.map(p => [p.lat, p.lng]);

    if (!penguinTrails[penguinId]) {
        const trail = L.polyline(trailLatLngs, {
            color: color,
            weight: 3,
            opacity: 0.7,
            lineJoin: 'round',
            lineCap: 'round',
        }).addTo(map);
        penguinTrails[penguinId] = trail;
    } else {
        penguinTrails[penguinId].setLatLngs(trailLatLngs);
    }

    // Update sidebar if this penguin is selected
    if (selectedPenguin === penguinId) {
        updateSidebar(penguinId, penguin, currentPos, visiblePositions.length);
    }
}

function createPenguinMarker(penguinId, color, position) {
    // Create custom penguin icon
    const iconHtml = `
        <div class="penguin-marker" style="
            font-size: 28px;
            text-shadow: 0 0 10px ${color}, 0 0 20px ${color};
            cursor: pointer;
        ">🐧</div>
    `;

    const icon = L.divIcon({
        html: iconHtml,
        className: 'penguin-icon',
        iconSize: [32, 32],
        iconAnchor: [16, 16],
    });

    const marker = L.marker([position.lat, position.lng], { icon })
        .addTo(map)
        .on('click', () => selectPenguin(penguinId));

    return marker;
}

// ==================== Sidebar ====================
function selectPenguin(penguinId) {
    selectedPenguin = penguinId;
    const penguin = penguinData[penguinId];
    const currentTime = allTimestamps[currentTimeIndex];
    const visiblePositions = penguin.positions.filter(p => p.timestamp <= currentTime);
    const currentPos = visiblePositions[visiblePositions.length - 1];

    // Update all markers to show selection
    for (const [id, marker] of Object.entries(penguinMarkers)) {
        const markerElement = marker.getElement();
        if (markerElement) {
            const penguinDiv = markerElement.querySelector('.penguin-marker');
            if (penguinDiv) {
                if (id === penguinId) {
                    penguinDiv.classList.add('selected');
                    penguinDiv.style.transform = 'scale(1.3)';
                } else {
                    penguinDiv.classList.remove('selected');
                    penguinDiv.style.transform = '';
                }
            }
        }
    }

    updateSidebar(penguinId, penguin, currentPos, visiblePositions.length);
    showSidebar();

    // Center map on penguin
    if (currentPos) {
        map.panTo([currentPos.lat, currentPos.lng], { animate: true });
    }
}

function updateSidebar(penguinId, penguin, currentPos, pointCount) {
    const color = PENGUIN_COLORS[penguinId] || '#38bdf8';

    elements.penguinName.textContent = penguinId;
    elements.penguinSex.textContent = penguin.sex || 'Unknown';
    elements.penguinAge.textContent = penguin.age || 'Unknown';
    elements.penguinStage.textContent = penguin.breedStage || 'Unknown';
    elements.penguinPosition.textContent = currentPos
        ? `${currentPos.lat.toFixed(4)}°, ${currentPos.lng.toFixed(4)}°`
        : '--';
    elements.penguinPoints.textContent = pointCount;
    elements.penguinColor.style.background = color;
}

function showSidebar() {
    elements.penguinSidebar.classList.remove('translate-x-[120%]', 'opacity-0');
}

function closeSidebar() {
    elements.penguinSidebar.classList.add('translate-x-[120%]', 'opacity-0');
    selectedPenguin = null;

    // Reset all marker selections
    for (const marker of Object.values(penguinMarkers)) {
        const markerElement = marker.getElement();
        if (markerElement) {
            const penguinDiv = markerElement.querySelector('.penguin-marker');
            if (penguinDiv) {
                penguinDiv.classList.remove('selected');
                penguinDiv.style.transform = '';
            }
        }
    }
}

// ==================== State Persistence ====================
function saveState() {
    const state = {
        timeIndex: currentTimeIndex,
        speed: playbackSpeed,
        savedAt: Date.now(),
    };

    try {
        localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
        console.warn('Failed to save state:', e);
    }
}

function restoreState() {
    try {
        const savedState = localStorage.getItem(CONFIG.STORAGE_KEY);
        if (!savedState) return;

        const state = JSON.parse(savedState);

        // Only restore if saved within last 7 days
        const maxAge = 7 * 24 * 60 * 60 * 1000;
        if (Date.now() - state.savedAt > maxAge) return;

        // Restore position
        if (state.timeIndex > 0 && state.timeIndex < allTimestamps.length) {
            currentTimeIndex = state.timeIndex;
            elements.timelineScrubber.value = currentTimeIndex;

            // Show resume toast
            const resumeDate = formatShortDate(new Date(allTimestamps[currentTimeIndex]));
            elements.resumeText.textContent = `Resumed from ${resumeDate}`;
            showResumeToast();
        }

        // Restore speed
        if (state.speed) {
            playbackSpeed = state.speed;
            elements.speedSelect.value = state.speed;
        }

        updateDisplay();

    } catch (e) {
        console.warn('Failed to restore state:', e);
    }
}

function showResumeToast() {
    elements.resumeToast.classList.remove('-translate-y-full', 'opacity-0');
    elements.resumeToast.classList.add('translate-y-0', 'opacity-100');

    setTimeout(() => {
        elements.resumeToast.classList.add('-translate-y-full', 'opacity-0');
        elements.resumeToast.classList.remove('translate-y-0', 'opacity-100');
    }, 3000);
}

// ==================== Start Application ====================
document.addEventListener('DOMContentLoaded', init);
