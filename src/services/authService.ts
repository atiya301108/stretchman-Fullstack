import { apiClient } from "../lib/apiClient";
import { useAuthStore } from "../store/useAuthStore";
import type { AuthSession, GoogleCheckResult, User } from "../types";

function getToken(): string {
    return useAuthStore.getState().token ?? "";
}

// ─── Payloads ─────────────────────────────────────────────────────────────────

export interface RegisterPayload {
    title?: string;
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    confirmPassword: string;
    birthDate?: string;
    age?: number;
    gender?: "male" | "female" | "other";
    phoneNumber?: string;
}

export interface GoogleRegisterPayload {
    idToken: string;
    title?: string;
    birthDate?: string;
    age?: number;
    gender?: "male" | "female" | "other";
    phoneNumber?: string;
}

export interface UpdateProfilePayload {
    title?: string;
    firstName?: string;
    lastName?: string;
    birthDate?: string;
    age?: number;
    gender?: "male" | "female" | "other";
    phoneNumber?: string;
}

// ─── Service ──────────────────────────────────────────────────────────────────

export const authService = {
    login: (payload: { email: string; password: string }): Promise<AuthSession> =>
        apiClient.post<AuthSession>("/api/auth/login", payload),

    register: (payload: RegisterPayload): Promise<AuthSession> =>
        apiClient.post<AuthSession>("/api/auth/register", payload),

    googleCheck: (idToken: string): Promise<GoogleCheckResult> =>
        apiClient.post<GoogleCheckResult>("/api/auth/google/check", { idToken }),

    googleRegister: (payload: GoogleRegisterPayload): Promise<AuthSession> =>
        apiClient.post<AuthSession>("/api/auth/google/register", payload),

    forgotPassword: (payload: { email: string }): Promise<null> =>
        apiClient.post<null>("/api/auth/forgot-password", payload),

    getProfile: (): Promise<User> =>
        apiClient.get<User>("/api/users/me", getToken()),

    updateProfile: (payload: UpdateProfilePayload): Promise<User> =>
        apiClient.patch<User>("/api/users/me", payload, getToken()),
};
