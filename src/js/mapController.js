import { CONFIG, PENGUIN_COLORS } from './config.js';

/**
 * Manages the Leaflet map and markers
 */
export class MapController {
    constructor(elementId) {
        this.map = L.map(elementId, {
            center: CONFIG.MAP_CENTER,
            zoom: CONFIG.MAP_ZOOM,
            minZoom: CONFIG.MIN_ZOOM,
            maxZoom: CONFIG.MAX_ZOOM,
            zoomControl: true,
            attributionControl: true,
        });

        this.markers = {};
        this.trails = {};
        this.selectedPenguinId = null;
        this.onPenguinClick = null;

        this.initLayers();
    }

    initLayers() {
        // ESRI World Imagery
        L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
            attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community',
            maxZoom: 19,
        }).addTo(this.map);

        // Subtle overlay
        L.tileLayer('https://stamen-tiles.a.ssl.fastly.net/toner-lines/{z}/{x}/{y}.png', {
            opacity: 0.15,
            maxZoom: 19,
        }).addTo(this.map);
    }

    updatePenguins(penguinData, currentTime) {
        for (const [id, penguin] of Object.entries(penguinData)) {
            this.updatePenguin(id, penguin, currentTime);
        }
    }

    updatePenguin(id, penguin, currentTime) {
        const visiblePositions = penguin.positions.filter(p => p.timestamp <= currentTime);

        if (visiblePositions.length === 0) {
            if (this.markers[id]) this.markers[id].setOpacity(0);
            if (this.trails[id]) this.trails[id].setLatLngs([]);
            return;
        }

        const currentPos = visiblePositions[visiblePositions.length - 1];
        const color = PENGUIN_COLORS[id] || '#38bdf8';

        // Update Marker
        if (!this.markers[id]) {
            this.markers[id] = this.createMarker(id, color, currentPos);
        } else {
            this.markers[id].setLatLng([currentPos.lat, currentPos.lng]);
            this.markers[id].setOpacity(1);
        }

        // Update Trail
        const trailPositions = visiblePositions.slice(-CONFIG.TRAIL_MAX_POINTS);
        const trailLatLngs = trailPositions.map(p => [p.lat, p.lng]);

        if (!this.trails[id]) {
            this.trails[id] = L.polyline(trailLatLngs, {
                color: color,
                weight: 3,
                opacity: 0.7,
                lineJoin: 'round',
                lineCap: 'round',
            }).addTo(this.map);
        } else {
            this.trails[id].setLatLngs(trailLatLngs);
        }
    }

    createMarker(id, color, position) {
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
            .addTo(this.map)
            .on('click', () => {
                if (this.onPenguinClick) this.onPenguinClick(id);
            });

        return marker;
    }

    setSelected(id) {
        this.selectedPenguinId = id;
        for (const [mid, marker] of Object.entries(this.markers)) {
            const markerElement = marker.getElement();
            if (markerElement) {
                const penguinDiv = markerElement.querySelector('.penguin-marker');
                if (penguinDiv) {
                    if (mid === id) {
                        penguinDiv.classList.add('selected');
                        penguinDiv.style.transform = 'scale(1.3)';
                    } else {
                        penguinDiv.classList.remove('selected');
                        penguinDiv.style.transform = '';
                    }
                }
            }
        }
    }

    panTo(lat, lng) {
        this.map.panTo([lat, lng], { animate: true });
    }
}
