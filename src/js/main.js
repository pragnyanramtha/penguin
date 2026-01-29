import { MapController } from './mapController.js';
import { TimelineController } from './timelineController.js';
import { loadData } from './dataLoader.js';
import { CONFIG, PENGUIN_COLORS } from './config.js';
import { formatDate, formatShortDate } from './utils.js';

/**
 * Main Application Orchestrator
 */
class App {
    constructor() {
        this.elements = {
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
            audioBtn: document.getElementById('btn-audio'),
            audioOn: document.getElementById('icon-sound-on'),
            audioOff: document.getElementById('icon-sound-off'),
            bgMusic: document.getElementById('bg-music'),
        };

        this.mapController = null;
        this.timelineController = null;
        this.penguinData = {};
        this.selectedPenguinId = null;
    }

    async init() {
        console.log('🐧 Initializing Antarctic Penguin Tracker...');

        // Initialize Map
        this.mapController = new MapController('map');
        this.mapController.onPenguinClick = (id) => this.selectPenguin(id);

        // Load Data
        const { penguinData, allTimestamps } = await loadData(CONFIG.DATA_PATH);
        this.penguinData = penguinData;

        // Initialize Timeline
        this.timelineController = new TimelineController(allTimestamps);
        this.timelineController.onUpdate = () => this.updateDisplay();
        this.timelineController.onStateChange = () => this.updateControls();

        // Bind Events
        this.bindEvents();

        // Restore State
        this.restoreState();

        // Initial Render
        this.updateDisplay();

        console.log('🐧 Ready!');
    }

    bindEvents() {
        this.elements.btnPlay.addEventListener('click', () => this.timelineController.togglePlay());

        this.elements.btnSkipBack.addEventListener('click', () => {
            this.timelineController.skip(-12 * 60 * 60 * 1000);
            this.saveState();
        });

        this.elements.btnSkipBackLarge.addEventListener('click', () => {
            this.timelineController.skip(-2 * 24 * 60 * 60 * 1000);
            this.saveState();
        });

        this.elements.btnSkipForward.addEventListener('click', () => {
            this.timelineController.skip(12 * 60 * 60 * 1000);
            this.saveState();
        });

        this.elements.btnSkipForwardLarge.addEventListener('click', () => {
            this.timelineController.skip(2 * 24 * 60 * 60 * 1000);
            this.saveState();
        });

        this.elements.speedSelect.addEventListener('change', (e) => {
            this.timelineController.setSpeed(parseFloat(e.target.value));
            this.saveState();
        });

        this.elements.audioBtn.addEventListener('click', () => this.toggleAudio());

        // Start music on first interaction (browser policy)
        const startMusic = () => {
            this.elements.bgMusic.play().catch(e => console.log("Autoplay blocked, waiting for interaction"));
            document.removeEventListener('click', startMusic);
        };
        document.addEventListener('click', startMusic);

        this.elements.closeSidebar.addEventListener('click', () => this.closeSidebar());
    }

    updateDisplay() {
        const currentTime = this.timelineController.getCurrentTime();
        if (!currentTime) return;

        // Update Date UI
        this.elements.currentDate.textContent = formatDate(new Date(currentTime));

        // Update Map
        this.mapController.updatePenguins(this.penguinData, currentTime);

        // Update Sidebar if selected
        if (this.selectedPenguinId) {
            this.updateSidebar();
        }
    }

    updateControls() {
        if (this.timelineController.isPlaying) {
            this.elements.iconPlay.classList.add('hidden');
            this.elements.iconPause.classList.remove('hidden');
        } else {
            this.elements.iconPlay.classList.remove('hidden');
            this.elements.iconPause.classList.add('hidden');
        }
    }

    selectPenguin(id) {
        this.selectedPenguinId = id;
        this.mapController.setSelected(id);

        const penguin = this.penguinData[id];
        const currentTime = this.timelineController.getCurrentTime();
        const lastPos = penguin.positions.filter(p => p.timestamp <= currentTime).pop();

        if (lastPos) {
            this.mapController.panTo(lastPos.lat, lastPos.lng);
        }

        this.updateSidebar();
        this.showSidebar();
    }

    updateSidebar() {
        const penguin = this.penguinData[this.selectedPenguinId];
        const currentTime = this.timelineController.getCurrentTime();
        const visiblePositions = penguin.positions.filter(p => p.timestamp <= currentTime);
        const lastPos = visiblePositions[visiblePositions.length - 1];
        const color = PENGUIN_COLORS[this.selectedPenguinId];

        this.elements.penguinName.textContent = this.selectedPenguinId;
        this.elements.penguinSex.textContent = penguin.sex || 'Unknown';
        this.elements.penguinAge.textContent = penguin.age || 'Unknown';
        this.elements.penguinStage.textContent = penguin.breedStage || 'Unknown';
        this.elements.penguinPosition.textContent = lastPos
            ? `${lastPos.lat.toFixed(4)}°, ${lastPos.lng.toFixed(4)}°`
            : '--';
        this.elements.penguinPoints.textContent = visiblePositions.length;
        this.elements.penguinColor.style.background = color;
    }

    showSidebar() {
        this.elements.penguinSidebar.classList.remove('translate-x-[120%]', 'opacity-0');
    }

    closeSidebar() {
        this.elements.penguinSidebar.classList.add('translate-x-[120%]', 'opacity-0');
        this.selectedPenguinId = null;
        this.mapController.setSelected(null);
    }

    toggleAudio() {
        if (this.elements.bgMusic.paused) {
            this.elements.bgMusic.play();
            this.elements.audioOn.classList.remove('hidden');
            this.elements.audioOff.classList.add('hidden');
        } else {
            this.elements.bgMusic.pause();
            this.elements.audioOn.classList.add('hidden');
            this.elements.audioOff.classList.remove('hidden');
        }
    }

    saveState() {
        const state = {
            timeIndex: this.timelineController.currentTimeIndex,
            speed: this.timelineController.playbackSpeed,
            savedAt: Date.now(),
        };
        localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(state));
    }

    restoreState() {
        const savedState = localStorage.getItem(CONFIG.STORAGE_KEY);
        if (!savedState) return;

        const state = JSON.parse(savedState);
        const maxAge = 7 * 24 * 60 * 60 * 1000;
        if (Date.now() - state.savedAt > maxAge) return;

        this.timelineController.currentTimeIndex = state.timeIndex;
        this.timelineController.playbackSpeed = state.speed;
        this.elements.speedSelect.value = state.speed;

        // Show toast
        const time = this.timelineController.getCurrentTime();
        if (time) {
            this.elements.resumeText.textContent = `Resumed from ${formatShortDate(new Date(time))}`;
            this.showResumeToast();
        }
    }

    showResumeToast() {
        this.elements.resumeToast.classList.remove('-translate-y-full', 'opacity-0');
        this.elements.resumeToast.classList.add('translate-y-0', 'opacity-100');
        setTimeout(() => {
            this.elements.resumeToast.classList.add('-translate-y-full', 'opacity-0');
            this.elements.resumeToast.classList.remove('translate-y-0', 'opacity-100');
        }, 3000);
    }
}

// Start App
document.addEventListener('DOMContentLoaded', () => {
    const app = new App();
    app.init();
});
