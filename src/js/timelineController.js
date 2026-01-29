import { CONFIG } from './config.js';

/**
 * Manages the playback state and time calculations
 */
export class TimelineController {
    constructor(allTimestamps) {
        this.allTimestamps = allTimestamps;
        this.currentTimeIndex = 0;
        this.isPlaying = false;
        this.playbackSpeed = 1;
        this.animationInterval = null;
        this.onUpdate = null;
        this.onStateChange = null;
    }

    togglePlay() {
        if (this.isPlaying) this.pause();
        else this.play();
    }

    play() {
        this.isPlaying = true;
        this.startAnimation();
        if (this.onStateChange) this.onStateChange();
    }

    pause() {
        this.isPlaying = false;
        this.stopAnimation();
        if (this.onStateChange) this.onStateChange();
    }

    startAnimation() {
        this.stopAnimation();
        const interval = CONFIG.ANIMATION_INTERVAL / this.playbackSpeed;
        this.animationInterval = setInterval(() => {
            if (this.currentTimeIndex < this.allTimestamps.length - 1) {
                this.currentTimeIndex++;
                if (this.onUpdate) this.onUpdate();
            } else {
                this.pause();
            }
        }, interval);
    }

    stopAnimation() {
        if (this.animationInterval) {
            clearInterval(this.animationInterval);
            this.animationInterval = null;
        }
    }

    findTimeIndexForOffset(offsetMs) {
        if (this.allTimestamps.length === 0) return 0;

        const currentTime = this.allTimestamps[this.currentTimeIndex];
        const targetTime = currentTime + offsetMs;

        if (offsetMs < 0) {
            for (let i = this.currentTimeIndex; i >= 0; i--) {
                if (this.allTimestamps[i] <= targetTime) return i;
            }
            return 0;
        } else {
            for (let i = this.currentTimeIndex; i < this.allTimestamps.length; i++) {
                if (this.allTimestamps[i] >= targetTime) return i;
            }
            return this.allTimestamps.length - 1;
        }
    }

    skip(offsetMs) {
        this.currentTimeIndex = this.findTimeIndexForOffset(offsetMs);
        if (this.onUpdate) this.onUpdate();
    }

    setSpeed(speed) {
        this.playbackSpeed = speed;
        if (this.isPlaying) {
            this.startAnimation();
        }
    }

    getCurrentTime() {
        return this.allTimestamps[this.currentTimeIndex];
    }
}
