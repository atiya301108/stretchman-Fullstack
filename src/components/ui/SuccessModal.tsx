import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import type { CompleteSessionResponse } from "../types";

interface SuccessModalProps {
    visible: boolean;
    result: CompleteSessionResponse | null;
    onDone: () => void;
    onRepeat: () => void;
}

export function SuccessModal({ visible, result, onDone, onRepeat }: SuccessModalProps) {
    if (!result) return null;

    return (
        <Modal visible={visible} transparent animationType="fade">
            <View style={styles.backdrop}>
                <View style={styles.card}>
                    <View style={styles.iconCircle}>
                        <MaterialCommunityIcons name="check-bold" size={40} color="#ffffff" />
                    </View>

                    <Text style={styles.title}>ทำสำเร็จ!</Text>
                    <Text style={styles.subtitle}>{result.session.poseName}</Text>

                    <View style={styles.statsRow}>
                        <View style={styles.statBox}>
                            <MaterialCommunityIcons name="star-four-points" size={18} color="#FFC107" />
                            <Text style={styles.statValue}>+{result.rewards.xpEarned} XP</Text>
                        </View>
                        <View style={styles.statBox}>
                            <MaterialCommunityIcons name="circle-multiple" size={18} color="#FFC107" />
                            <Text style={styles.statValue}>+{result.rewards.coinsEarned}</Text>
                        </View>
                        <View style={styles.statBox}>
                            <MaterialCommunityIcons name="target" size={18} color="#2148C0" />
                            <Text style={styles.statValue}>{result.session.accuracyScore}%</Text>
                        </View>
                    </View>

                    {result.userStats.levelUp && (
                        <View style={styles.levelUpBanner}>
                            <MaterialCommunityIcons name="arrow-up-bold-circle" size={16} color="#ffffff" />
                            <Text style={styles.levelUpText}>
                                เลื่อนขึ้น Level {result.userStats.level}!
                            </Text>
                        </View>
                    )}

                    <View style={styles.progressTrack}>
                        <View
                            style={[styles.progressFill, { width: `${result.userStats.progressPercent}%` }]}
                        />
                    </View>
                    <Text style={styles.progressText}>
                        Lv.{result.userStats.level} · {result.userStats.currentLevelXp}/
                        {result.userStats.nextLevelXpTarget} XP
                    </Text>

                    <TouchableOpacity style={styles.primaryButton} onPress={onRepeat}>
                        <Text style={styles.primaryButtonText}>ทำอีกครั้ง</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.secondaryButton} onPress={onDone}>
                        <Text style={styles.secondaryButtonText}>เสร็จสิ้น</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.6)",
        justifyContent: "center",
        alignItems: "center",
        padding: 24,
    },
    card: {
        width: "100%",
        maxWidth: 340,
        backgroundColor: "#ffffff",
        borderRadius: 28,
        padding: 24,
        alignItems: "center",
    },
    iconCircle: {
        width: 72,
        height: 72,
        borderRadius: 36,
        backgroundColor: "#2cb26a",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 14,
    },
    title: {
        fontSize: 22,
        fontWeight: "700",
        color: "#153c91",
    },
    subtitle: {
        fontSize: 13,
        color: "#777777",
        marginTop: 4,
        marginBottom: 18,
    },
    statsRow: {
        flexDirection: "row",
        gap: 10,
        marginBottom: 14,
    },
    statBox: {
        flex: 1,
        backgroundColor: "#f2f5ff",
        borderRadius: 14,
        paddingVertical: 10,
        alignItems: "center",
        gap: 4,
    },
    statValue: {
        fontSize: 12,
        fontWeight: "700",
        color: "#2148C0",
    },
    levelUpBanner: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        backgroundColor: "#2148C0",
        borderRadius: 14,
        paddingVertical: 8,
        paddingHorizontal: 14,
        marginBottom: 14,
    },
    levelUpText: {
        color: "#ffffff",
        fontSize: 12,
        fontWeight: "700",
    },
    progressTrack: {
        width: "100%",
        height: 8,
        borderRadius: 5,
        backgroundColor: "#e5e9f5",
        overflow: "hidden",
        marginBottom: 6,
    },
    progressFill: {
        height: "100%",
        borderRadius: 5,
        backgroundColor: "#2CFF76",
    },
    progressText: {
        fontSize: 10,
        color: "#999999",
        marginBottom: 18,
    },
    primaryButton: {
        width: "100%",
        backgroundColor: "#2148C0",
        borderRadius: 26,
        paddingVertical: 14,
        alignItems: "center",
        marginBottom: 10,
    },
    primaryButtonText: {
        color: "#ffffff",
        fontWeight: "700",
        fontSize: 15,
    },
    secondaryButton: {
        width: "100%",
        alignItems: "center",
        paddingVertical: 8,
    },
    secondaryButtonText: {
        color: "#777777",
        fontSize: 13,
    },
});