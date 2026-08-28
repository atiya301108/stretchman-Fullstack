import { useCallback, useEffect, useRef } from "react";
import { Audio } from "expo-av";
import * as Haptics from "expo-haptics";

const REPEAT_COOLDOWN_MS = 2000;

/**
 * Fires a beep + haptic warning when the user crosses into the
 * "over" zone, then re-fires every REPEAT_COOLDOWN_MS while they
 * remain there (so the alert is felt/heard as a heartbeat rather
 * than a single easy-to-miss ping, without spamming every frame).
 */
export function useOverstretchAlert() {
    const soundRef = useRef<Audio.Sound | null>(null);
    const lastFiredAtRef = useRef<number>(0);
    const wasOverRef = useRef(false);

    useEffect(() => {
        let isMounted = true;

        Audio.Sound.createAsync(require("../../assets/sounds/warning-beep.mp3")).then(
            ({ sound }) => {
                if (isMounted) {
                    soundRef.current = sound;
                } else {
                    sound.unloadAsync();
                }
            }
        );

        return () => {
            isMounted = false;
            soundRef.current?.unloadAsync();
        };
    }, []);

    const trigger = useCallback(async () => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {
            // Haptics unsupported on this device - safe to ignore
        });

        try {
            await soundRef.current?.replayAsync();
        } catch {
            // Sound not loaded yet - safe to ignore, haptic still fired
        }
    }, []);

    const reportZone = useCallback(
        (isOverstretch: boolean) => {
            const now = Date.now();

            if (isOverstretch) {
                const justEntered = !wasOverRef.current;
                const cooldownElapsed = now - lastFiredAtRef.current >= REPEAT_COOLDOWN_MS;

                if (justEntered || cooldownElapsed) {
                    lastFiredAtRef.current = now;
                    void trigger();
                }
            }

            wasOverRef.current = isOverstretch;
        },
        [trigger]
    );

    return { reportZone };
}