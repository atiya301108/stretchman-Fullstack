import { useMemo } from "react";
import {
    ActivityIndicator,
    Alert,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useHomeProfile } from "../hooks/useHomeProfile";
import { getCareMessage } from "../constants/careMessages";

export default function HomeScreen() {
    const router = useRouter();
    const { data, isLoading, isError, error, refetch, isRefetching } = useHomeProfile();

    const careMessage = useMemo(() => getCareMessage(), []);

    const handleBellPress = () => {
        Alert.alert("การแจ้งเตือน", "ไม่มีการแจ้งเตือนใหม่");
    };

    if (isLoading) {
        return (
            <View style={styles.loadingPage}>
                <ActivityIndicator size="large" color="#ffffff" />
            </View>
        );
    }

    if (isError || !data) {
        return (
            <View style={styles.loadingPage}>
                <Text style={styles.errorText}>
                    {error instanceof Error ? error.message : "ไม่สามารถโหลดข้อมูลได้"}
                </Text>
                <TouchableOpacity style={styles.retryButton} onPress={() => refetch()}>
                    <Text style={styles.retryButtonText}>ลองใหม่อีกครั้ง</Text>
                </TouchableOpacity>
            </View>
        );
    }

    const { user, levelStats } = data;

    return (
        <ScrollView
            style={styles.page}
            contentContainerStyle={styles.scrollContent}
            refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor="#ffffff" />}
        >
            {/* TOP STATS */}
            <View style={styles.topStats}>
                <TouchableOpacity style={styles.quickIconBtn} onPress={() => router.push("/chat")}>
                    <MaterialCommunityIcons name="message-text-outline" size={16} color="#2148C0" />
                </TouchableOpacity>

                <TouchableOpacity style={styles.quickIconBtn} onPress={() => router.push("/alarm")}>
                    <MaterialCommunityIcons name="alarm" size={16} color="#2148C0" />
                </TouchableOpacity>

                <TouchableOpacity style={styles.quickIconBtn} onPress={() => router.push("/account")}>
                    <MaterialCommunityIcons name="account-circle-outline" size={16} color="#2148C0" />
                </TouchableOpacity>

                <View style={styles.statBadge}>
                    <MaterialCommunityIcons name="circle-multiple" size={16} color="#FFC107" />
                    <Text style={styles.statBadgeText}>{user.coins.toLocaleString()}</Text>
                </View>
            </View>

            {/* WELCOME CARD */}
            <View style={styles.welcomeCard}>
                <View style={styles.welcomeText}>
                    <Text style={styles.welcomeTitle}>Hello {user.firstName}!</Text>
                    <Text style={styles.welcomeSubtitle}>{careMessage}</Text>
                </View>

                <View style={styles.profileContainer}>
                    <TouchableOpacity style={styles.notifBtn} onPress={handleBellPress}>
                        <MaterialCommunityIcons name="bell-outline" size={18} color="#2148C0" />
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.avatarWrap} onPress={() => router.push("/avatar")}>
                        <View style={styles.avatarCircle}>
                            <MaterialCommunityIcons name="account" size={26} color="#2148C0" />
                        </View>
                        <Text style={styles.uid}>UID:{user.id.slice(0, 8).toUpperCase()}</Text>
                    </TouchableOpacity>
                </View>
            </View>

            {/* LEVEL / XP PROGRESS */}
            <View style={styles.progressCard}>
                <View style={styles.progressHeader}>
                    <View style={styles.levelBadge}>
                        <Text style={styles.levelBadgeText}>Lv.{levelStats.level}</Text>
                    </View>
                    <Text style={styles.progressXpText}>
                        {levelStats.currentLevelXp} / {levelStats.nextLevelXpTarget} XP
                    </Text>
                </View>

                <View style={styles.progressTrack}>
                    <View
                        style={[
                            styles.progressFill,
                            { width: `${levelStats.progressPercent}%` },
                        ]}
                    />
                </View>

                <Text style={styles.progressHint}>
                    อีก {levelStats.nextLevelXpTarget - levelStats.currentLevelXp} XP เพื่อขึ้น Level {levelStats.level + 1}
                </Text>
            </View>

            {/* BODY / HERO SECTION */}
            <View style={styles.bodySection}>
                <MaterialCommunityIcons name="human-handsup" size={140} color="rgba(255,255,255,0.85)" />
            </View>

            {/* START BUTTON */}
            <TouchableOpacity style={styles.startButton} onPress={() => router.push("/pain-selection")}>
                <Text style={styles.startButtonText}>Start!</Text>
            </TouchableOpacity>

            {/* BOTTOM NAV (Quests/Stats dashboard not built yet — Account/Alarm/Chat are reachable via the icons above) */}
            <View style={styles.bottomNav}>
                <TouchableOpacity style={[styles.navItem, styles.navItemActive]}>
                    <MaterialCommunityIcons name="home" size={20} color="#2148C0" />
                </TouchableOpacity>
                <TouchableOpacity
                    style={styles.navItem}
                    onPress={() => Alert.alert("เร็ว ๆ นี้", "ฟีเจอร์ภารกิจ (Quests) จะเปิดใช้งานเร็ว ๆ นี้")}
                >
                    <MaterialCommunityIcons name="book-open-variant" size={20} color="#777777" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.navItem} onPress={() => router.push("/avatar")}>
                    <MaterialCommunityIcons name="tshirt-crew" size={20} color="#777777" />
                </TouchableOpacity>
                <TouchableOpacity
                    style={styles.navItem}
                    onPress={() => Alert.alert("เร็ว ๆ นี้", "หน้าสถิติ (Stats) จะเปิดใช้งานเร็ว ๆ นี้")}
                >
                    <MaterialCommunityIcons name="chart-line" size={20} color="#777777" />
                </TouchableOpacity>
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    page: {
        flex: 1,
        backgroundColor: "#1638AE",
    },
    loadingPage: {
        flex: 1,
        backgroundColor: "#1638AE",
        justifyContent: "center",
        alignItems: "center",
        paddingHorizontal: 24,
    },
    errorText: {
        color: "#ffffff",
        fontSize: 14,
        textAlign: "center",
        marginBottom: 16,
    },
    retryButton: {
        backgroundColor: "#ffffff",
        borderRadius: 24,
        paddingVertical: 12,
        paddingHorizontal: 24,
    },
    retryButtonText: {
        color: "#2148C0",
        fontWeight: "600",
    },
    scrollContent: {
        padding: 20,
        paddingBottom: 32,
    },
    topStats: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "flex-end",
        gap: 8,
        marginBottom: 14,
    },
    quickIconBtn: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: "#ffffff",
        alignItems: "center",
        justifyContent: "center",
    },
    statBadge: {
        backgroundColor: "#ffffff",
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingVertical: 6,
        paddingHorizontal: 14,
        borderRadius: 20,
    },
    statBadgeText: {
        fontWeight: "700",
        fontSize: 13,
        color: "#333333",
    },
    welcomeCard: {
        backgroundColor: "#ffffff",
        borderRadius: 24,
        padding: 18,
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 18,
    },
    welcomeText: {
        flex: 1,
        paddingRight: 12,
    },
    welcomeTitle: {
        color: "#2148C0",
        fontSize: 22,
        fontWeight: "700",
    },
    welcomeSubtitle: {
        color: "#666666",
        fontSize: 11,
        marginTop: 4,
        lineHeight: 16,
    },
    profileContainer: {
        alignItems: "center",
        gap: 8,
    },
    notifBtn: {
        width: 34,
        height: 34,
        borderRadius: 17,
        backgroundColor: "#E8EEFF",
        alignItems: "center",
        justifyContent: "center",
    },
    avatarWrap: {
        alignItems: "center",
    },
    avatarCircle: {
        width: 46,
        height: 46,
        borderRadius: 23,
        backgroundColor: "#dce9ff",
        alignItems: "center",
        justifyContent: "center",
    },
    uid: {
        fontSize: 8,
        color: "#999999",
        marginTop: 2,
    },
    progressCard: {
        backgroundColor: "rgba(255,255,255,0.12)",
        borderRadius: 20,
        padding: 16,
        marginBottom: 20,
    },
    progressHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 10,
    },
    levelBadge: {
        backgroundColor: "#ffffff",
        borderRadius: 14,
        paddingVertical: 4,
        paddingHorizontal: 12,
    },
    levelBadgeText: {
        color: "#2148C0",
        fontWeight: "700",
        fontSize: 13,
    },
    progressXpText: {
        color: "#ffffff",
        fontSize: 12,
    },
    progressTrack: {
        height: 10,
        borderRadius: 6,
        backgroundColor: "rgba(255,255,255,0.25)",
        overflow: "hidden",
    },
    progressFill: {
        height: "100%",
        borderRadius: 6,
        backgroundColor: "#2CFF76",
    },
    progressHint: {
        color: "#bfcfff",
        fontSize: 10,
        marginTop: 8,
    },
    bodySection: {
        alignItems: "center",
        justifyContent: "center",
        paddingVertical: 30,
    },
    startButton: {
        backgroundColor: "#ffffff",
        borderRadius: 32,
        paddingVertical: 18,
        alignItems: "center",
        marginBottom: 20,
    },
    startButtonText: {
        color: "#2148C0",
        fontSize: 22,
        fontWeight: "700",
    },
    bottomNav: {
        height: 62,
        backgroundColor: "#ffffff",
        borderRadius: 32,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-around",
    },
    navItem: {
        width: 42,
        height: 42,
        borderRadius: 21,
        alignItems: "center",
        justifyContent: "center",
    },
    navItemActive: {
        backgroundColor: "#dce9ff",
    },
});