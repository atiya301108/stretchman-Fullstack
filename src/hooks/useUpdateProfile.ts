import { useMutation, useQueryClient } from "@tanstack/react-query";
import { authService, type UpdateProfilePayload } from "../services/authService";
import { useAuthStore } from "../store/useAuthStore";
import type { ApiError } from "../lib/apiClient";
import type { User } from "../types";

/**
 * Mutation hook for updating the current user profile.
 * On success, updates both the auth store and the cached home profile.
 */
export function useUpdateProfile() {
    const queryClient = useQueryClient();
    const updateUser = useAuthStore((state) => state.updateUser);

    return useMutation<User, ApiError, UpdateProfilePayload>({
        mutationFn: (payload) => authService.updateProfile(payload),
        onSuccess: (updatedUser) => {
            updateUser(updatedUser);
            void queryClient.invalidateQueries({ queryKey: ["home", "profile"] });
        },
    });
}
