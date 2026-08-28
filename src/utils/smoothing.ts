import type { PoseKeypoints } from "./keypoints";

/**
 * Per-keypoint EMA smoothing to reduce jitter from frame-to-frame
 * detection noise. alpha closer to 1 = more responsive/less smooth,
 * closer to 0 = smoother/more lag. 0.5 is a reasonable default for
 * a slow-motion activity like stretching (unlike, say, sports
 * tracking which would want a higher alpha).
 *
 * Confidence is NOT smoothed — we always trust the latest raw
 * confidence so a keypoint can "disappear" immediately if the
 * model loses track of it, rather than lingering as a stale
 * smoothed position.
 */
export class KeypointSmoother {
    private smoothed: PoseKeypoints | null = null;
    private readonly alpha: number;

    constructor(alpha = 0.5) {
        this.alpha = alpha;
    }

    smooth(raw: PoseKeypoints): PoseKeypoints {
        if (!this.smoothed) {
            this.smoothed = raw.map((point) => ({ ...point }));
            return this.smoothed;
        }

        const next: PoseKeypoints = raw.map((point, index) => {
            const previous = this.smoothed![index];

            return {
                x: previous.x + this.alpha * (point.x - previous.x),
                y: previous.y + this.alpha * (point.y - previous.y),
                confidence: point.confidence,
            };
        });

        this.smoothed = next;
        return next;
    }

    reset(): void {
        this.smoothed = null;
    }
}

/**
 * Lightweight EMA for a single scalar (the computed joint angle
 * itself), applied on top of keypoint smoothing so the on-screen
 * angle readout and hold-timer decisions don't flicker between
 * adjacent zones near a boundary.
 */
export class ScalarSmoother {
    private value: number | null = null;
    private readonly alpha: number;

    constructor(alpha = 0.35) {
        this.alpha = alpha;
    }

    smooth(raw: number): number {
        if (this.value === null) {
            this.value = raw;
            return raw;
        }

        this.value = this.value + this.alpha * (raw - this.value);
        return this.value;
    }

    reset(): void {
        this.value = null;
    }
}