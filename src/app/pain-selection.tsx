import { useState } from "react";
import {
    ActivityIndicator,
    Image,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useExercisesByBodyPart } from "../hooks/useExercisesByBodyPart";
import type { BodyPart, Exercise } from "../types";

interface Hotspot {
    bodyPart: BodyPart;
    label: string;
    top: string;
    left: string;
}

const HOTSPOTS: Hotspot[] = [
    { bodyPart: "neck", label: "คอ", top: "15%", left: "50%" },
    { bodyPart: "shoulder", label: "ไหล่ซ้าย", top: "21%", left: "37%" },
    { bodyPart: "shoulder", label: "ไหล่ขวา", top: "21%", left: "63%" },
    { bodyPart: "upper_back", label: "หลังส่วนบน", top: "30%", left: "50%" },
    { bodyPart: "lower_back", label: "หลังส่วนล่าง", top: "40%", left: "50%" },
];

const BODY_PART_LABEL: Record<BodyPart, string> = {
    neck: "คอ",
    shoulder: "ไหล่",
    upper_back: "หลังส่วนบน",
    lower_back: "หลังส่วนล่าง",
};

export default function PainSelectionScreen() {
    const router = useRouter();
    const [selectedBodyPart, setSelectedBodyPart] = useState<BodyPart | null>(null);
    const [selectedExerciseId, setSelectedExerciseId] = useState<string | null>(null);

    const {
        data: exercises,
        isLoading: isLoadingExercises,
        isError: isExercisesError,
    } = useExercisesByBodyPart(selectedBodyPart);

    const handleSelectHotspot = (bodyPart: BodyPart) => {
        setSelectedBodyPart(bodyPart);
        setSelectedExerciseId(null);
    };

    const handleContinue = () => {
        if (!selectedExerciseId) return;

        router.push({
            pathname: "/stretch",
            params: { exerciseId: selectedExerciseId },
        });
    };

    return (
        <View style={styles.page}>
            <ScrollView contentContainerStyle={styles.scrollContent}>
                <View style={styles.header}>
                    <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
                        <MaterialCommunityIcons name="arrow-left" size={20} color="#2148C0" />
                    </TouchableOpacity>
                    <View style={styles.headerTitle}>
                        <Text style={styles.headerTitleText}>Choose Pain Area</Text>
                        <Text style={styles.headerSubtitleText}>เลือกบริเวณที่คุณรู้สึกปวด</Text>
                    </View>
                </View>

                <View style={styles.bodyMap}>
                    <Image
                        source={require("../../assets/images/body-back.png")}
                        style={styles.bodyImage}
                        resizeMode="contain"
                    />

                    {HOTSPOTS.map((hotspot, index) => {
                        const isActive = selectedBodyPart === hotspot.bodyPart;
                        return (
                            <TouchableOpacity
                                key={`${hotspot.bodyPart}-${index}`}
                                style={[
                                    styles.hotspot,
                                    { top: hotspot.top, left: hotspot.left },
                                    isActive && styles.hotspotActive,
                                ]}
                                onPress={() => handleSelectHotspot(hotspot.bodyPart)}
                            >
                                <View style={styles.hotspotDot} />
                            </TouchableOpacity>
                        );
                    })}
                </View>

                <View style={styles.selectedAreaCard}>
                    <Text style={styles.selectedAreaLabel}>บริเวณที่เลือก</Text>
                    <Text style={styles.selectedAreaValue}>
                        {selectedBodyPart ? BODY_PART_LABEL[selectedBodyPart] : "ยังไม่ได้เลือก"}
                    </Text>
                </View>

                {selectedBodyPart && (
                    <View style={styles.exerciseSection}>
                        <Text style={styles.exerciseSectionTitle}>ท่าที่แนะนำ</Text>

                        {isLoadingExercises && (
                            <ActivityIndicator size="small" color="#ffffff" style={styles.exerciseLoading} />
                        )}

                        {isExercisesError && (
                            <Text style={styles.exerciseErrorText}>
                                ไม่สามารถโหลดท่ายืดเหยียดได้ กรุณาลองใหม่อีกครั้ง
                            </Text>
                        )}

                        {exercises?.length === 0 && !isLoadingExercises && (
                            <Text style={styles.exerciseErrorText}>ยังไม่มีท่ายืดเหยียดสำหรับจุดนี้</Text>
                        )}

                        {exercises?.map((exercise: Exercise) => {
                            const isSelected = selectedExerciseId === exercise.id;
                            return (
                                <TouchableOpacity
                                    key={exercise.id}
                                    style={[styles.exerciseCard, isSelected && styles.exerciseCardSelected]}
                                    onPress={() => setSelectedExerciseId(exercise.id)}
                                >
                                    <View style={styles.exerciseIconWrap}>
                                        <MaterialCommunityIcons
                                            name="human-handsup"
                                            size={26}
                                            color="#5d86dd"
                                        />
                                    </View>

                                    <View style={styles.exerciseContent}>
                                        <Text style={styles.exerciseName}>{exercise.nameTh}</Text>
                                        {exercise.description && (
                                            <Text style={styles.exerciseDescription} numberOfLines={2}>
                                                {exercise.description}
                                            </Text>
                                        )}
                                        <View style={styles.exerciseTimeRow}>
                                            <MaterialCommunityIcons name="clock-outline" size={12} color="#5d86dd" />
                                            <Text style={styles.exerciseTimeText}>
                                                {exercise.targetDurationSeconds} วินาที
                                            </Text>
                                        </View>
                                    </View>

                                    <View
                                        style={[
                                            styles.exerciseCheck,
                                            isSelected && styles.exerciseCheckSelected,
                                        ]}
                                    >
                                        {isSelected && (
                                            <MaterialCommunityIcons name="check" size={14} color="#ffffff" />
                                        )}
                                    </View>
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                )}
            </ScrollView>

            <View style={styles.footer}>
                <TouchableOpacity
                    style={[styles.continueButton, !selectedExerciseId && styles.continueButtonDisabled]}
                    onPress={handleContinue}
                    disabled={!selectedExerciseId}
                >
                    <Text style={styles.continueButtonText}>เริ่มยืดเหยียด</Text>
                    <MaterialCommunityIcons name="arrow-right" size={18} color="#2148C0" />
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    page: {
        flex: 1,
        backgroundColor: "#1638AE",
    },
    scrollContent: {
        padding: 20,
        paddingBottom: 110,
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        gap: 14,
        marginBottom: 18,
    },
    backButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: "#ffffff",
        alignItems: "center",
        justifyContent: "center",
    },
    headerTitle: {
        flex: 1,
    },
    headerTitleText: {
        color: "#ffffff",
        fontSize: 21,
        fontWeight: "700",
    },
    headerSubtitleText: {
        color: "#bfcfff",
        fontSize: 11,
        marginTop: 2,
    },
    bodyMap: {
        width: "100%",
        height: 420,
        alignItems: "center",
        justifyContent: "center",
        position: "relative",
        marginBottom: 16,
    },
    bodyImage: {
        width: "100%",
        height: "100%",
    },
    hotspot: {
        position: "absolute",
        width: 28,
        height: 28,
        marginLeft: -14,
        marginTop: -14,
        borderRadius: 14,
        borderWidth: 3,
        borderColor: "#ffffff",
        backgroundColor: "rgba(33,72,192,0.55)",
        alignItems: "center",
        justifyContent: "center",
    },
    hotspotActive: {
        backgroundColor: "#ff4d67",
    },
    hotspotDot: {
        width: 7,
        height: 7,
        borderRadius: 4,
        backgroundColor: "#ffffff",
    },
    selectedAreaCard: {
        backgroundColor: "#ffffff",
        borderRadius: 22,
        padding: 16,
        marginBottom: 16,
    },
    selectedAreaLabel: {
        color: "#777777",
        fontSize: 12,
    },
    selectedAreaValue: {
        color: "#2148C0",
        fontSize: 20,
        fontWeight: "700",
        marginTop: 3,
    },
    exerciseSection: {
        marginBottom: 10,
    },
    exerciseSectionTitle: {
        color: "#ffffff",
        fontSize: 15,
        fontWeight: "600",
        marginBottom: 10,
    },
    exerciseLoading: {
        marginVertical: 12,
    },
    exerciseErrorText: {
        color: "#ffdada",
        fontSize: 13,
    },
    exerciseCard: {
        backgroundColor: "#ffffff",
        borderRadius: 18,
        padding: 12,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        marginBottom: 10,
        borderWidth: 3,
        borderColor: "transparent",
    },
    exerciseCardSelected: {
        borderColor: "#66a0ff",
        backgroundColor: "#eef4ff",
    },
    exerciseIconWrap: {
        width: 56,
        height: 56,
        borderRadius: 14,
        backgroundColor: "#dce9ff",
        alignItems: "center",
        justifyContent: "center",
    },
    exerciseContent: {
        flex: 1,
    },
    exerciseName: {
        color: "#153c91",
        fontSize: 14,
        fontWeight: "600",
    },
    exerciseDescription: {
        color: "#777777",
        fontSize: 10,
        marginTop: 3,
        lineHeight: 14,
    },
    exerciseTimeRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        marginTop: 6,
    },
    exerciseTimeText: {
        color: "#5d86dd",
        fontSize: 10,
    },
    exerciseCheck: {
        width: 24,
        height: 24,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: "#8eb0f5",
        alignItems: "center",
        justifyContent: "center",
    },
    exerciseCheckSelected: {
        backgroundColor: "#2360e8",
        borderColor: "#2360e8",
    },
    footer: {
        position: "absolute",
        left: 20,
        right: 20,
        bottom: 24,
    },
    continueButton: {
        backgroundColor: "#ffffff",
        borderRadius: 30,
        paddingVertical: 17,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 10,
    },
    continueButtonDisabled: {
        opacity: 0.5,
    },
    continueButtonText: {
        color: "#2148C0",
        fontSize: 16,
        fontWeight: "700",
    },
});