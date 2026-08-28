import { supabase } from "../config/supabase";
import { AppError } from "../middleware/errorHandler";
import { calculateLevelStats } from "../utils/gamification";
import { toPublicUser } from "../types";
import type { HomeProfileResponse, PublicUser, UpdateProfileInput, UserRow } from "../types";

export async function getMe(userId: string): Promise<HomeProfileResponse> {
    const { data, error } = await supabase
        .from("users")
        .select("*")
        .eq("id", userId)
        .maybeSingle();

    if (error || !data) {
        throw new AppError("ไม่พบข้อมูลผู้ใช้", 404);
    }

    const row = data as UserRow;

    return {
        user: toPublicUser(row),
        levelStats: calculateLevelStats(row.total_xp),
    };
}

/**
 * Partial update of the caller's own profile fields. Email is
 * intentionally never accepted here — it's read-only in this
 * version of the app (see Phase 4 decision log).
 */
export async function updateProfile(userId: string, input: UpdateProfileInput): Promise<PublicUser> {
    const patch: Record<string, unknown> = {};

    if (input.title !== undefined) patch.title = input.title;
    if (input.firstName !== undefined) patch.first_name = input.firstName;
    if (input.lastName !== undefined) patch.last_name = input.lastName;
    if (input.birthDate !== undefined) patch.birth_date = input.birthDate;
    if (input.age !== undefined) patch.age = input.age;
    if (input.gender !== undefined) patch.gender = input.gender;
    if (input.phoneNumber !== undefined) patch.phone_number = input.phoneNumber;

    const { data, error } = await supabase
        .from("users")
        .update(patch)
        .eq("id", userId)
        .select("*")
        .single();

    if (error || !data) {
        throw new AppError("ไม่สามารถอัปเดตข้อมูลโปรไฟล์ได้ กรุณาลองใหม่อีกครั้ง", 500);
    }

    return toPublicUser(data as UserRow);
}