import { useEffect } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { Stack, useRouter, useSegments } from "expo-router";
import { ActivityIndicator, View, StyleSheet } from "react-native";
import { queryClient } from "../lib/queryClient";
import { useAuthStore } from "../store/useAuthStore";
import { configureNotificationHandler } from "../utils/notificationScheduler";

configureNotificationHandler();

/**
 * Redirects between the (auth) group and the authenticated
 * app based on session state, once MMKV has rehydrated.
 */
function AuthGate({ children }: { children: React.ReactNode }) {
    const isHydrated = useAuthStore((state) => state.isHydrated);
    const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
    const router = useRouter();
    const segments = useSegments();

    useEffect(() => {
        if (!isHydrated) return;

        const publicRoutes = ["index", "register", "forgot-password"];
        const currentRoute = segments[0] ?? "index";
        const isOnPublicRoute = publicRoutes.includes(currentRoute);

        if (!isAuthenticated && !isOnPublicRoute) {
            router.replace("/");
            return;
        }

        if (isAuthenticated && isOnPublicRoute) {
            router.replace("/home");
        }
    }, [isHydrated, isAuthenticated, segments, router]);

    if (!isHydrated) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#2148C0" />
            </View>
        );
    }

    return <>{children}</>;
}

export default function RootLayout() {
    return (
        <QueryClientProvider client={queryClient}>
            <AuthGate>
                <Stack screenOptions={{ headerShown: false }} />
            </AuthGate>
        </QueryClientProvider>
    );
}

const styles = StyleSheet.create({
    loadingContainer: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#1638AE",
    },
});