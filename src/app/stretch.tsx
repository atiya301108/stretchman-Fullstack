import { useCallback, useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Camera, useCameraDevice, useCameraPermission } from "react-native-vision-camera";

import { usePoseDetection } from "../hooks/usePoseDetection";
import { useHoldTimer } from "../hooks/useHoldTimer";
import { useOverstretchAlert } from "../hooks/useOverstretchAlert";
import { useExerciseById, useCompleteStretchSession } from "../hooks/useStretchSession";
import { KeypointSmoother, ScalarSmoother } from "../ml/smoothing";
import { calculateExerciseAngle, classifyZone, type StretchZone } from "../ml/angleCalculator";
import type { PoseKeypoints } from "../ml/keypoints";
import { SkeletonOverlay } from "../components/SkeletonOverlay";
import { SuccessModal } from "../components/SuccessModal";

interface StretchParams {
    exerciseId?: string;
}

const ZONE_MESSAGE: Record<StretchZone, string> = {
    perfect: "✓ ท่าถูกต้อง! ค้างไว้",
    under: "ยืดเพิ่มอีกนิดให้ถึงองศาเป้าหมาย",
    over: "⚠ ระวัง! เกินองศาปลอดภัย ให้ผ่อนแรงลง",
    unknown: "ไม่พบร่างกาย — ขยับเข้ากล้องอีกนิด",
};

const ZONE_BANNER_STYLE: Record<StretchZone, "good" | "warning" | "danger" | "neutral"> = {
    perfect: "good",
    under: "warning",
    over: "danger",
    unknown: "neutral",
};

export default function StretchScreen() {
    const router = useRouter();
    const { exerciseId } = useLocalSearchParams<StretchParams>();

    const { data: exercise, isLoading: isExerciseLoading, isError: isExerciseError } =
        useExerciseById(exerciseId ?? null);

    const { hasPermission, requestPermission } = useCameraPermission();
    const device = useCameraDevice("front");

    const [cameraViewSize, setCameraViewSize] = useState({ width: 0, height: 0 });
    const [liveKeypoints, setLiveKeypoints] = useState<PoseKeypoints | null>(null);
    const [currentZone, setCurrentZone] = useState<StretchZone>("unknown");
    const [currentAngle, setCurrentAngle] = useState<number | null>(null);
    const [hasSubmitted, setHasSubmitted] = useState(false);

    const keypointSmoother = useRef(new KeypointSmoother());
    const angleSmoother = useRef(new ScalarSmoother());
    const peakAngleRef = useRef<number>(0);

    const completeMutation = useCompleteStretchSession();
    const { reportZone: reportOverstretch } = useOverstretchAlert();

    const holdTimer = useHoldTimer(exercise?.targetDurationSeconds ?? 15);

    const handlePose = useCallback(
        (rawKeypoints: PoseKeypoints) => {
            if (!exercise) return;

            const smoothedKeypoints = keypointSmoother.current.smooth(rawKeypoints);
            setLiveKeypoints(smoothedKeypoints);

            const rawAngle = calculateExerciseAngle(exercise.trackingJoints, smoothedKeypoints);

            if (rawAngle === null) {
                setCurrentZone("unknown");
                setCurrentAngle(null);
                holdTimer.reportZone("unknown");
                reportOverstretch(false);
                return;
            }

            const smoothedAngle = angleSmoother.current.smooth(rawAngle);
            setCurrentAngle(smoothedAngle);

            const zone = classifyZone(
                smoothedAngle,
                exercise.expertAngleMin,
                exercise.expertAngleMax,
                exercise.overstretchAngle
            );
            setCurrentZone(zone);

            if (zone === "perfect" && smoothedAngle > peakAngleRef.current) {
                peakAngleRef.current = smoothedAngle;
            }

            holdTimer.reportZone(zone);
            reportOverstretch(zone === "over");
        },
        [exercise, holdTimer, reportOverstretch]
    );

    const { frameProcessor, status: modelStatus } = usePoseDetection({ onPose: handlePose });

    useEffect(() => {
        if (!holdTimer.isComplete || hasSubmitted || !exercise) return;

        setHasSubmitted(true);
        completeMutation.mutate({
            exerciseId: exercise.id,
            durationSeconds: exercise.targetDurationSeconds,
            accuracyScore: holdTimer.accuracyScore,
            peakAngle: peakAngleRef.current || undefined,
        });
    }, [holdTimer.isComplete, hasSubmitted, exercise, holdTimer.accuracyScore, completeMutation]);

    const handleReset = () => {
        holdTimer.reset();
        keypointSmoother.current.reset();
        angleSmoother.current.reset();
        peakAngleRef.current = 0;
        setHasSubmitted(false);
    };

    const handleRepeat = () => {
        completeMutation.reset();
        handleReset();
    };

    const handleDone = () => {
        completeMutation.reset();
        router.back();
    };

    if (!hasPermission) {
        return (
            <View style={styles.centerPage}>
                <MaterialCommunityIcons name="camera-off-outline" size={56} color="#ffffff" />
                <Text style={styles.permissionTitle}>ต้องใช้กล้องเพื่อจับการเคลื่อนไหว</Text>
                <Text style={styles.permissionSubtitle}>
                    Stretchman ใช้กล้องหน้าเพื่อวิเคราะห์ท่ายืดเหยียดแบบเรียลไทม์บนเครื่องของคุณเท่านั้น
                </Text>
                <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
                    <Text style={styles.permissionButtonText}>อนุญาตให้ใช้กล้อง</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.backLink} onPress={() => router.back()}>
                    <Text style={styles.backLinkText}>ย้อนกลับ</Text>
                </TouchableOpacity>
            </View>
        );
    }

    if (!device || isExerciseLoading) {
        return (
            <View style={styles.centerPage}>
                <ActivityIndicator size="large" color="#ffffff" />
                <Text style={styles.permissionSubtitle}>
                    {isExerciseLoading ? "กำลังโหลดข้อมูลท่ายืดเหยียด..." : "กำลังเตรียมกล้อง..."}
                </Text>
            </View>
        );
    }

    if (isExerciseError || !exercise) {
        return (
            <View style={styles.centerPage}>
                <MaterialCommunityIcons name="alert-circle-outline" size={48} color="#ffffff" />
                <Text style={styles.permissionTitle}>ไม่พบท่ายืดเหยียดนี้</Text>
                <TouchableOpacity style={styles.backLink} onPress={() => router.back()}>
                    <Text style={styles.backLinkText}>ย้อนกลับ</Text>
                </TouchableOpacity>
            </View>
        );
    }

    const bannerStyle = ZONE_BANNER_STYLE[currentZone];
    const progressPercent = Math.min(100, (holdTimer.heldSeconds / holdTimer.targetSeconds) * 100);

    return (
        <View style={styles.page}>
            <View
                style={styles.cameraArea}
                onLayout={(event) => {
                    const { width, height } = event.nativeEvent.layout;
                    setCameraViewSize({ width, height });
                }}
            >
                <Camera
                    style={StyleSheet.absoluteFill}
                    device={device}
                    isActive={!completeMutation.isSuccess}
                    frameProcessor={frameProcessor}
                    pixelFormat="yuv"
                />

                {cameraViewSize.width > 0 && (
                    <SkeletonOverlay
                        keypoints={liveKeypoints}
                        width={cameraViewSize.width}
                        height={cameraViewSize.height}
                        zone={currentZone}
                    />
                )}

                <View style={styles.topBar}>
                    <TouchableOpacity style={styles.iconButton} onPress={() => router.back()}>
                        <MaterialCommunityIcons name="arrow-left" size={18} color="#ffffff" />
                    </TouchableOpacity>

                    <View style={styles.titleBlock}>
                        <Text style={styles.exerciseTitle} numberOfLines={1}>
                            {exercise.nameTh}
                        </Text>
                        <Text style={styles.exerciseSubtitle}>Motion Tracking</Text>
                    </View>

                    <View style={[styles.aiStatus, modelStatus === "ready" && styles.aiStatusReady]}>
                        <View
                            style={[styles.aiStatusDot, modelStatus === "ready" && styles.aiStatusDotReady]}
                        />
                        <Text style={styles.aiStatusText}>AI</Text>
                    </View>
                </View>

                <View style={[styles.trackingBanner, styles[`banner_${bannerStyle}`]]}>
                    <Text style={styles.trackingBannerText}>{ZONE_MESSAGE[currentZone]}</Text>
                    {currentAngle !== null && (
                        <Text style={styles.angleReadout}>{Math.round(currentAngle)}°</Text>
                    )}
                </View>

                <View style={styles.timerBox}>
                    <Text style={styles.timerValue}>
                        {Math.max(0, Math.ceil(holdTimer.targetSeconds - holdTimer.heldSeconds))}
                    </Text>
                    <Text style={styles.timerLabel}>วินาที</Text>
                </View>
            </View>

            <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${progressPercent}%` }]} />
            </View>

            <View style={styles.controls}>
                <TouchableOpacity style={styles.controlButton} onPress={handleReset}>
                    <MaterialCommunityIcons name="restart" size={18} color="#ffffff" />
                </TouchableOpacity>

                <View style={styles.startIndicator}>
                    {modelStatus === "loading" ? (
                        <ActivityIndicator color="#1554ca" />
                    ) : (
                        <Text style={styles.startIndicatorText}>
                            {holdTimer.accuracyScore}% ความแม่นยำ
                        </Text>
                    )}
                </View>

                <TouchableOpacity style={styles.controlButton} onPress={() => router.back()}>
                    <MaterialCommunityIcons name="skip-next" size={18} color="#ffffff" />
                </TouchableOpacity>
            </View>

            <SuccessModal
                visible={completeMutation.isSuccess}
                result={completeMutation.data ?? null}
                onDone={handleDone}
                onRepeat={handleRepeat}
            />

            {completeMutation.isError && (
                <View style={styles.errorToast}>
                    <Text style={styles.errorToastText}>
                        {completeMutation.error instanceof Error
                            ? completeMutation.error.message
                            : "บันทึกผลไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"}
                    </Text>
                    <TouchableOpacity
                        onPress={() => {
                            setHasSubmitted(false);
                            completeMutation.reset();
                        }}
                    >
                        <Text style={styles.errorToastAction}>ลองอีกครั้ง</Text>
                    </TouchableOpacity>
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    page: {
        flex: 1,
        backgroundColor: "#123b91",
        paddingHorizontal: 15,
        paddingTop: 10,
        paddingBottom: 12,
    },
    centerPage: {
        flex: 1,
        backgroundColor: "#123b91",
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 32,
        gap: 10,
    },
    permissionTitle: {
        color: "#ffffff",
        fontSize: 18,
        fontWeight: "700",
        textAlign: "center",
        marginTop: 8,
    },
    permissionSubtitle: {
        color: "#bfcfff",
        fontSize: 13,
        textAlign: "center",
        lineHeight: 20,
    },
    permissionButton: {
        backgroundColor: "#ffffff",
        borderRadius: 26,
        paddingVertical: 14,
        paddingHorizontal: 32,
        marginTop: 8,
    },
    permissionButtonText: {
        color: "#2148C0",
        fontWeight: "700",
    },
    backLink: {
        marginTop: 10,
    },
    backLinkText: {
        color: "#bfcfff",
        fontSize: 13,
    },
    cameraArea: {
        flex: 1,
        borderRadius: 28,
        overflow: "hidden",
        backgroundColor: "#071b4b",
        position: "relative",
    },
    topBar: {
        position: "absolute",
        top: 12,
        left: 10,
        right: 10,
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        zIndex: 5,
    },
    iconButton: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: "rgba(0,0,0,0.35)",
        alignItems: "center",
        justifyContent: "center",
    },
    titleBlock: {
        flex: 1,
        paddingLeft: 4,
    },
    exerciseTitle: {
        color: "#ffffff",
        fontSize: 15,
        fontWeight: "600",
    },
    exerciseSubtitle: {
        color: "#ffffff",
        fontSize: 9,
        opacity: 0.75,
    },
    aiStatus: {
        flexDirection: "row",
        alignItems: "center",
        gap: 5,
        backgroundColor: "rgba(0,0,0,0.4)",
        borderRadius: 20,
        paddingVertical: 6,
        paddingHorizontal: 10,
    },
    aiStatusReady: {},
    aiStatusDot: {
        width: 7,
        height: 7,
        borderRadius: 4,
        backgroundColor: "#ffb300",
    },
    aiStatusDotReady: {
        backgroundColor: "#2cff76",
    },
    aiStatusText: {
        color: "#ffffff",
        fontSize: 9,
    },
    trackingBanner: {
        position: "absolute",
        left: "50%",
        bottom: 120,
        transform: [{ translateX: -120 }],
        width: 240,
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: 18,
        alignItems: "center",
        zIndex: 5,
    },
    banner_good: {
        backgroundColor: "rgba(20,170,80,0.9)",
    },
    banner_warning: {
        backgroundColor: "rgba(220,150,20,0.9)",
    },
    banner_danger: {
        backgroundColor: "rgba(220,50,50,0.92)",
    },
    banner_neutral: {
        backgroundColor: "rgba(0,0,0,0.55)",
    },
    trackingBannerText: {
        color: "#ffffff",
        fontSize: 11,
        fontWeight: "600",
        textAlign: "center",
    },
    angleReadout: {
        color: "#ffffff",
        fontSize: 10,
        marginTop: 2,
        opacity: 0.85,
    },
    timerBox: {
        position: "absolute",
        right: 15,
        bottom: 115,
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: "rgba(0,0,0,0.55)",
        borderWidth: 3,
        borderColor: "rgba(255,255,255,0.7)",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 5,
    },
    timerValue: {
        color: "#ffffff",
        fontSize: 20,
        fontWeight: "700",
    },
    timerLabel: {
        color: "#ffffff",
        fontSize: 7,
        opacity: 0.7,
    },
    progressTrack: {
        height: 8,
        borderRadius: 5,
        backgroundColor: "rgba(255,255,255,0.15)",
        marginTop: 10,
        overflow: "hidden",
    },
    progressFill: {
        height: "100%",
        borderRadius: 5,
        backgroundColor: "#2CFF76",
    },
    controls: {
        height: 60,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingTop: 8,
    },
    controlButton: {
        width: 42,
        height: 42,
        borderRadius: 21,
        backgroundColor: "rgba(255,255,255,0.15)",
        alignItems: "center",
        justifyContent: "center",
    },
    startIndicator: {
        flex: 1,
        alignItems: "center",
    },
    startIndicatorText: {
        color: "#ffffff",
        fontSize: 13,
        fontWeight: "600",
    },
    errorToast: {
        position: "absolute",
        bottom: 90,
        left: 20,
        right: 20,
        backgroundColor: "#c0392b",
        borderRadius: 16,
        padding: 14,
        alignItems: "center",
        gap: 6,
    },
    errorToastText: {
        color: "#ffffff",
        fontSize: 12,
        textAlign: "center",
    },
    errorToastAction: {
        color: "#ffffff",
        fontSize: 12,
        fontWeight: "700",
        textDecorationLine: "underline",
    },
});