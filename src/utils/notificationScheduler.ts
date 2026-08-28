import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { storage } from "../lib/storage";
import type { Alarm } from "../types";

const MAP_STORAGE_KEY = "alarm-notification-map";

/**
 * Call once, near app startup (see src/app/_layout.tsx), so
 * notifications that arrive while the app is foregrounded still
 * show a banner/sound instead of being silently swallowed.
 */
export function configureNotificationHandler(): void {
    Notifications.setNotificationHandler({
        handleNotification: async () => ({
            shouldShowAlert: true,
            shouldPlaySound: true,
            shouldSetBadge: false,
        }),
    });
}

export async function requestNotificationPermission(): Promise<boolean> {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;

    const requested = await Notifications.requestPermissionsAsync();
    return requested.granted;
}

function readMap(): Record<string, string> {
    const raw = storage.getString(MAP_STORAGE_KEY);
    if (!raw) return {};
    try {
        return JSON.parse(raw) as Record<string, string>;
    } catch {
        return {};
    }
}

function writeMap(map: Record<string, string>): void {
    storage.set(MAP_STORAGE_KEY, JSON.stringify(map));
}

/**
 * Schedules (or reschedules) a daily repeating local notification
 * for one alarm. `alarms.interval_minutes`, when set, is used for
 * the in-app Snooze action (see chat/alarm UI), not for the initial
 * schedule — the base alarm always fires once daily at time_string.
 */
export async function scheduleAlarmNotification(alarm: Alarm): Promise<void> {
    await cancelAlarmNotification(alarm.id);

    if (!alarm.isActive) return;

    const [hourStr, minuteStr] = alarm.timeString.split(":");
    const hour = Number(hourStr);
    const minute = Number(minuteStr);

    const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
            title: "ถึงเวลายืดเหยียดแล้ว!",
            body: "พักสายตา ยืดคอ-บ่า-ไหล่สักครู่ เพื่อสุขภาพที่ดีของคุณ",
            sound: Platform.OS === "ios" ? "default" : undefined,
        },
        trigger: {
            hour,
            minute,
            repeats: true,
        },
    });

    const map = readMap();
    map[alarm.id] = notificationId;
    writeMap(map);
}

export async function cancelAlarmNotification(alarmId: string): Promise<void> {
    const map = readMap();
    const notificationId = map[alarmId];

    if (notificationId) {
        await Notifications.cancelScheduledNotificationAsync(notificationId).catch(() => {
            // Already fired/cancelled — safe to ignore
        });
        delete map[alarmId];
        writeMap(map);
    }
}

/**
 * Reconciles the full local notification schedule against the
 * server's alarm list — call after fetching/mutating alarms so a
 * fresh install or a second device stays in sync.
 */
export async function syncAlarmNotifications(alarms: Alarm[]): Promise<void> {
    const hasPermission = await requestNotificationPermission();
    if (!hasPermission) return;

    const map = readMap();
    const currentAlarmIds = new Set(alarms.map((alarm) => alarm.id));

    // Cancel notifications for alarms that no longer exist server-side
    for (const alarmId of Object.keys(map)) {
        if (!currentAlarmIds.has(alarmId)) {
            await cancelAlarmNotification(alarmId);
        }
    }

    for (const alarm of alarms) {
        await scheduleAlarmNotification(alarm);
    }
}