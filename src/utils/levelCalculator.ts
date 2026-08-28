import type { LevelStats } from "../types";

/**
 * Progressive XP curve: Level N requires N * 200 XP to clear.
 *   Level 1: 0     - 199   XP
 *   Level 2: 200   - 599   XP
 *   Level 3: 600   - 1,199 XP
 *   ...
 *
 * IMPORTANT: keep this in sync with
 * backend/src/utils/gamification.ts. It's duplicated here so
 * the app can render an optimistic XP bar the instant a
 * mutation resolves, without waiting on a fresh /users/me call.
 */
export function calculateLevelStats(totalXp: number): LevelStats {
    let level = 1;
    let xpNeededForNext = 200;
    let accumulatedXp = 0;

    while (totalXp >= accumulatedXp + xpNeededForNext) {
        accumulatedXp += xpNeededForNext;
        level++;
        xpNeededForNext = level * 200;
    }

    const currentLevelXp = totalXp - accumulatedXp;
    const nextLevelXpTarget = xpNeededForNext;

    return {
        level,
        totalXp,
        currentLevelXp,
        nextLevelXpTarget,
        progressPercent: Math.min((currentLevelXp / nextLevelXpTarget) * 100, 100),
    };
}