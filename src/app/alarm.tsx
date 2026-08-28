import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Platform,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useAlarms, useCreateAlarm, useDeleteAlarm, useUpdateAlarm } from "../hooks/useAlarms";
import { syncAlarmNotifications } from "../utils/notificationScheduler";

function formatTimeLabel(timeString: string): string {
    const [hourStr, minuteStr] = timeString.split(":");
    const hour = Number(hourStr);
    const period = hour < 12 ? "AM" : "PM";
    const hour12 = hour % 12 === 0 ? 12 : hour % 12;
    return `${String(hour12).padStart(2, "0")}:${minuteStr} ${period}`;
}

export default function AlarmScreen() {
    const router = useRouter();
    const { data: alarms, isLoading, isError, refetch } = useAlarms();
    const createAlarmMutation = useCreateAlarm();
    const updateAlarmMutation = useUpdateAlarm();
    const deleteAlarmMutation = useDeleteAlarm();

    const [isPickerVisible, setIsPickerVisible] = useState(false);
    const [pickerValue, setPickerValue] = useState(new Date());

    // Keep the device's local notification schedule in sync with
    // whatever the server currently has, any time the list changes.
    useEffect(() => {
        if (alarms) {
            void syncAlarmNotifications(alarms);
        }
    }, [alarms]);

    const handleToggle = (id: string, nextValue: boolean) => {
        updateAlarmMutation.mutate(
            { id, payload: { isActive: nextValue } },
            {
                onError: (error) => {
                    Alert.alert("ไม่สามารถอัปเดตได้", error instanceof Error ? error.message : "กรุณาลองใหม่อีกครั้ง");
                },
            }
        );
    };

    const handleDelete = (id: string) => {
        Alert.alert("ลบเวลาแจ้งเตือน", "คุณต้องการลบเวลาแจ้งเตือนนี้ใช่หรือไม่?", [
            { text: "ยกเลิก", style: "cancel" },
            {
                text: "ลบ",
                style: "destructive",
                onPress: () => {
                    deleteAlarmMutation.mutate(id, {
                        onError: (error) => {
                            Alert.alert(
                                "ลบไม่สำเร็จ",
                                error instanceof Error ? error.message : "กรุณาลองใหม่อีกครั้ง"
                            );
                        },
                    });
                },
            },
        ]);
    };

    const handleOpenPicker = () => setIsPickerVisible(true);

    const handlePickerChange = (event: { type: string }, selectedDate?: Date) => {
        if (Platform.OS === "android") {
            setIsPickerVisible(false);
        }

        if (event.type === "dismissed" || !selectedDate) return;

        const hours = String(selectedDate.getHours()).padStart(2, "0");
        const minutes = String(selectedDate.getMinutes()).padStart(2, "0");
        const timeString = `${hours}:${minutes}`;

        createAlarmMutation.mutate(
            { timeString },
            {
                onError: (error) => {
                    Alert.alert("เพิ่มไม่สำเร็จ", error instanceof Error ? error.message : "กรุณาลองใหม่อีกครั้ง");
                },
            }
        );

        if (Platform.OS === "ios") {
            setIsPickerVisible(false);
        }
    };

    return (
        <View style={styles.page}>
            <View style={styles.header}>
                <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
                    <MaterialCommunityIcons name="arrow-left" size={20} color="#2148C0" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>ตั้งเวลาแจ้งเตือน</Text>
                <View style={{ width: 40 }} />
            </View>

            <View style={styles.introCard}>
                <MaterialCommunityIcons name="bell-ring-outline" size={20} color="#2148C0" />
                <Text style={styles.introText}>
                    เพิ่มเวลาที่ต้องการให้ Stretchman เตือนให้คุณลุกมายืดเหยียด
                </Text>
            </View>

            {isLoading && (
                <ActivityIndicator size="large" color="#ffffff" style={{ marginTop: 30 }} />
            )}

            {isError && (
                <View style={styles.errorBox}>
                    <Text style={styles.errorText}>ไม่สามารถโหลดรายการแจ้งเตือนได้</Text>
                    <TouchableOpacity onPress={() => refetch()}>
                        <Text style={styles.retryText}>ลองใหม่อีกครั้ง</Text>
                    </TouchableOpacity>
                </View>
            )}

            <ScrollView contentContainerStyle={styles.list}>
                {alarms?.length === 0 && !isLoading && (
                    <Text style={styles.emptyText}>ยังไม่มีเวลาแจ้งเตือน กด "+ เพิ่มเวลาแจ้งเตือน" ด้านล่าง</Text>
                )}

                {alarms?.map((alarm) => (
                    <View key={alarm.id} style={styles.alarmRow}>
                        <View>
                            <Text style={styles.alarmTime}>{formatTimeLabel(alarm.timeString)}</Text>
                            {alarm.intervalMinutes && (
                                <Text style={styles.alarmSubtext}>
                                    เลื่อนแจ้งเตือนซ้ำทุก {alarm.intervalMinutes} นาที
                                </Text>
                            )}
                        </View>

                        <View style={styles.alarmActions}>
                            <Switch
                                value={alarm.isActive}
                                onValueChange={(value) => handleToggle(alarm.id, value)}
                                trackColor={{ false: "#cbd5e1", true: "#65a0ff" }}
                                thumbColor="#ffffff"
                            />
                            <TouchableOpacity
                                style={styles.deleteButton}
                                onPress={() => handleDelete(alarm.id)}
                            >
                                <MaterialCommunityIcons name="trash-can-outline" size={18} color="#c0392b" />
                            </TouchableOpacity>
                        </View>
                    </View>
                ))}
            </ScrollView>

            <TouchableOpacity
                style={[styles.addButton, createAlarmMutation.isPending && styles.buttonDisabled]}
                onPress={handleOpenPicker}
                disabled={createAlarmMutation.isPending}
            >
                <MaterialCommunityIcons name="plus" size={18} color="#2148C0" />
                <Text style={styles.addButtonText}>เพิ่มเวลาแจ้งเตือน</Text>
            </TouchableOpacity>

            {isPickerVisible && (
                <DateTimePicker
                    value={pickerValue}
                    mode="time"
                    is24Hour
                    display={Platform.OS === "ios" ? "spinner" : "default"}
                    onChange={(event, date) => {
                        if (date) setPickerValue(date);
                        handlePickerChange(event, date);
                    }}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    page: {
        flex: 1,
        backgroundColor: "#1638AE",
        paddingTop: 20,
        paddingHorizontal: 20,
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 16,
    },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: "#ffffff",
        alignItems: "center",
        justifyContent: "center",
    },
    headerTitle: {
        flex: 1,
        textAlign: "center",
        color: "#ffffff",
        fontSize: 17,
        fontWeight: "700",
    },
    introCard: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        backgroundColor: "#ffffff",
        borderRadius: 18,
        padding: 14,
        marginBottom: 16,
    },
    introText: {
        flex: 1,
        color: "#555555",
        fontSize: 12,
        lineHeight: 17,
    },
    errorBox: {
        alignItems: "center",
        marginTop: 20,
        gap: 8,
    },
    errorText: {
        color: "#ffb3b3",
        fontSize: 13,
    },
    retryText: {
        color: "#ffffff",
        fontSize: 13,
        fontWeight: "600",
        textDecorationLine: "underline",
    },
    list: {
        gap: 10,
        paddingBottom: 20,
    },
    emptyText: {
        color: "#bfcfff",
        fontSize: 13,
        textAlign: "center",
        marginTop: 30,
    },
    alarmRow: {
        backgroundColor: "#ffffff",
        borderRadius: 18,
        padding: 16,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },
    alarmTime: {
        color: "#153c91",
        fontSize: 20,
        fontWeight: "700",
    },
    alarmSubtext: {
        color: "#999999",
        fontSize: 10,
        marginTop: 3,
    },
    alarmActions: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    deleteButton: {
        width: 34,
        height: 34,
        borderRadius: 17,
        backgroundColor: "#fde8e8",
        alignItems: "center",
        justifyContent: "center",
    },
    addButton: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        backgroundColor: "#ffffff",
        borderRadius: 30,
        paddingVertical: 16,
        marginBottom: 20,
    },
    addButtonText: {
        color: "#2148C0",
        fontSize: 15,
        fontWeight: "700",
    },
    buttonDisabled: {
        opacity: 0.6,
    },
});