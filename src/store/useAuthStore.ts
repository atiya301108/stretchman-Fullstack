import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import { asyncStateStorage } from "../lib/storage";
import type { AuthSession, User } from "../types";

interface AuthState {
    token: string | null;
    user: User | null;
    isAuthenticated: boolean;
    /** True once AsyncStorage has finished rehydrating the store on app start */
    isHydrated: boolean;
    setSession: (session: AuthSession) => void;
    updateUser: (user: User) => void;
    logout: () => void;
    setHydrated: () => void;
}

export const useAuthStore = create<AuthState>()(
    persist(
        (set) => ({
            token: null,
            user: null,
            isAuthenticated: false,
            isHydrated: false,

            setSession: (session: AuthSession) =>
                set({
                    token: session.token,
                    user: session.user,
                    isAuthenticated: true,
                }),

            updateUser: (user: User) => set({ user }),

            logout: () =>
                set({
                    token: null,
                    user: null,
                    isAuthenticated: false,
                }),

            setHydrated: () => set({ isHydrated: true }),
        }),
        {
            name: "stretchman-auth-session",
            storage: createJSONStorage(() => asyncStateStorage),
            partialize: (state) => ({
                token: state.token,
                user: state.user,
                isAuthenticated: state.isAuthenticated,
            }),
            onRehydrateStorage: () => (state) => {
                state?.setHydrated();
            },
        }
    )
);
