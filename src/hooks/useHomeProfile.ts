import { useQuery } from "@tanstack/react-query";
import { authService } from "../services/authService";
import { calculateLevelStats } from "../utils/levelCalculator";
import type { HomeProfileData } from "../types";

const HOME_PROFILE_QUERY_KEY = ["home", "profile"];

/**
 * Fetches the current user profile from the API and derives level/XP stats.
 * The query is intentionally non-stale (1 minute) so the home screen stays
 * fresh without hammering the network on every navigation.
 */
export function useHomeProfile() {
    return useQuery<HomeProfileData>({
        queryKey: HOME_PROFILE_QUERY_KEY,
        queryFn: async (): Promise<HomeProfileData> => {
            const user = await authService.getProfile();
            const levelStats = calculateLevelStats(user.xp);
            return { user, levelStats };
        },
        staleTime: 60_000,
    });
}
