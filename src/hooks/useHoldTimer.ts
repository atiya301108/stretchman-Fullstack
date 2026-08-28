import { useCallback, useRef, useState } from "react";
import type { StretchZone } from "../ml/angleCalculator";

export interface HoldTimerState {
    heldSeconds: number;
    targetSeconds: number;
    isComplete: boolean;
    framesInPerfect: number;
    framesTotal: number;
}

export interface HoldTimerApi extends HoldTimerState {
    reportZone: (zone: StretchZone) => void;
    reset: () => void;
    accuracyScore: number;
}

/**
 * Timer behavior (per spec):
 *  - zone === "perfect": accumulate held time
 *  - zone === "under" | "over": pause (do NOT reset heldSeconds)
 *  - reaching targetSeconds flips isComplete permanently until reset()
 *
 * Time accumulation is driven by wall-clock deltas between
 * reportZone() calls (called once per smoothed pose update),
 * not a separate setInterval, so it can't drift out of sync
 * with the zone the user was actually in.
 */
export function useHoldTimer(targetSeconds: number): HoldTimerApi {
    const [heldSeconds, setHeldSeconds] = useState(0);
    const [isComplete, setIsComplete] = useState(false);
    const [framesInPerfect, setFramesInPerfect] = useState(0);
    const [framesTotal, setFramesTotal] = useState(0);

    const lastTimestampRef = useRef<number | null>(null);

    const reportZone = useCallback(
        (zone: StretchZone) => {
            const now = Date.now();
            const previousTimestamp = lastTimestampRef.current;
            lastTimestampRef.current = now;

            if (zone === "unknown") {
                return;
            }

            setFramesTotal((count) => count + 1);
            if (zone === "perfect") {
                setFramesInPerfect((count) => count + 1);
            }

            if (isComplete) return;

            if (zone === "perfect" && previousTimestamp !== null) {
                const deltaSeconds = (now - previousTimestamp) / 1000;
                setHeldSeconds((current) => {
                    const next = Math.min(targetSeconds, current + deltaSeconds);
                    if (next >= targetSeconds) {
                        setIsComplete(true);
                    }
                    return next;
                });
            }
        },
        [isComplete, targetSeconds]
    );

    const reset = useCallback(() => {
        setHeldSeconds(0);
        setIsComplete(false);
        setFramesInPerfect(0);
        setFramesTotal(0);
        lastTimestampRef.current = null;
    }, []);

    const accuracyScore =
        framesTotal === 0 ? 0 : Math.round((framesInPerfect / framesTotal) * 1000) / 10;

    return {
        heldSeconds,
        targetSeconds,
        isComplete,
        framesInPerfect,
        framesTotal,
        reportZone,
        reset,
        accuracyScore: Math.min(100, Math.max(0, accuracyScore)),
    };
}