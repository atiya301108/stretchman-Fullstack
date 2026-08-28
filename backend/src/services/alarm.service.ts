import { supabase } from "../config/supabase";
import { AppError } from "../middleware/errorHandler";
import type { Alarm, AlarmRow } from "../types";
import { toAlarm } from "../types";
import type { CreateAlarmInput, UpdateAlarmInput } from "../schemas/alarm.schema";

export async function listAlarms(userId: string): Promise<Alarm[]> {
    const { data, error } = await supabase
        .from("alarms")
        .select("*")
        .eq("user_id", userId)
        .order("time_string", { ascending: true });

    if (error) {
        throw new AppError("ไม่สามารถดึงรายการแจ้งเตือนได้ กรุณาลองใหม่อีกครั้ง", 500);
    }

    return (data as AlarmRow[]).map(toAlarm);
}

export async function createAlarm(userId: string, input: CreateAlarmInput): Promise<Alarm> {
    const { data, error } = await supabase
        .from("alarms")
        .insert({
            user_id: userId,
            time_string: input.timeString,
            interval_minutes: input.intervalMinutes ?? null,
            is_active: true,
        })
        .select("*")
        .single();

    if (error || !data) {
        throw new AppError("ไม่สามารถเพิ่มเวลาแจ้งเตือนได้ กรุณาลองใหม่อีกครั้ง", 500);
    }

    return toAlarm(data as AlarmRow);
}

async function assertOwnership(userId: string, alarmId: string): Promise<void> {
    const { data, error } = await supabase
        .from("alarms")
        .select("id")
        .eq("id", alarmId)
        .eq("user_id", userId)
        .maybeSingle();

    if (error) {
        throw new AppError("ไม่สามารถดำเนินการได้ กรุณาลองใหม่อีกครั้ง", 500);
    }

    if (!data) {
        throw new AppError("ไม่พบเวลาแจ้งเตือนนี้", 404);
    }
}

export async function updateAlarm(
    userId: string,
    alarmId: string,
    input: UpdateAlarmInput
): Promise<Alarm> {
    await assertOwnership(userId, alarmId);

    const patch: Record<string, unknown> = {};
    if (input.timeString !== undefined) patch.time_string = input.timeString;
    if (input.isActive !== undefined) patch.is_active = input.isActive;
    if (input.intervalMinutes !== undefined) patch.interval_minutes = input.intervalMinutes;

    const { data, error } = await supabase
        .from("alarms")
        .update(patch)
        .eq("id", alarmId)
        .select("*")
        .single();

    if (error || !data) {
        throw new AppError("ไม่สามารถอัปเดตเวลาแจ้งเตือนได้ กรุณาลองใหม่อีกครั้ง", 500);
    }

    return toAlarm(data as AlarmRow);
}

export async function deleteAlarm(userId: string, alarmId: string): Promise<void> {
    await assertOwnership(userId, alarmId);

    const { error } = await supabase.from("alarms").delete().eq("id", alarmId);

    if (error) {
        throw new AppError("ไม่สามารถลบเวลาแจ้งเตือนได้ กรุณาลองใหม่อีกครั้ง", 500);
    }
}