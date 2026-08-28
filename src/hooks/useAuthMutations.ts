import { useMutation } from "@tanstack/react-query";
import { authService, type RegisterPayload, type GoogleRegisterPayload } from "../services/authService";
import { useAuthStore } from "../store/useAuthStore";
import type { AuthSession, GoogleCheckResult } from "../types";
import { ApiError } from "../lib/apiClient";

export function useLoginMutation() {
    const setSession = useAuthStore((state) => state.setSession);

    return useMutation<AuthSession, ApiError, { email: string; password: string }>({
        mutationFn: (payload) => authService.login(payload),
        onSuccess: (session) => {
            setSession(session);
        },
    });
}

export function useRegisterMutation() {
    const setSession = useAuthStore((state) => state.setSession);

    return useMutation<AuthSession, ApiError, RegisterPayload>({
        mutationFn: (payload) => authService.register(payload),
        onSuccess: (session) => {
            setSession(session);
        },
    });
}

export function useGoogleCheckMutation() {
    const setSession = useAuthStore((state) => state.setSession);

    return useMutation<GoogleCheckResult, ApiError, string>({
        mutationFn: (idToken) => authService.googleCheck(idToken),
        onSuccess: (result) => {
            if (!result.isNewUser) {
                setSession({ token: result.token, user: result.user });
            }
        },
    });
}

export function useGoogleRegisterMutation() {
    const setSession = useAuthStore((state) => state.setSession);

    return useMutation<AuthSession, ApiError, GoogleRegisterPayload>({
        mutationFn: (payload) => authService.googleRegister(payload),
        onSuccess: (session) => {
            setSession(session);
        },
    });
}

export function useForgotPasswordMutation() {
    return useMutation<null, ApiError, { email: string }>({
        mutationFn: (payload) => authService.forgotPassword(payload),
    });
}