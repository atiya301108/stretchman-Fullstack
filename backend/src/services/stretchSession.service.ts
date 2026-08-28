import { supabase } from "../config/supabase";
import { AppError } from "../middleware/errorHandler";
import { calculateLevelStats } from "../utils/gamification";
import type { CompleteSessionInput } from "../schemas/stretchSession.schema";
import type {
    CompleteSessionResponse,
    ExerciseRow,
    StretchSessionRow,
} from "../types";

interface UserStatsRow {
    total_xp: number;
    level: number;
    coins: number;
}

/**
 * Atomically completes a stretch session:
 *  1. Looks up the exercise's xp_reward/coin_reward (server is the
 *     single source of truth — the client never dictates its own reward).
 *  2. Inserts the stretch_sessions record.
 *  3. Adds XP + coins to the user, recomputes level via calculateLevelStats.
 *
 * Runs as two sequential writes (session insert, then user update)
 * rather than a DB transaction, since supabase-js doesn't expose
 * multi-statement transactions directly. If the second write fails
 * the session record still exists — acceptable trade-off for Phase 3;
 * revisit with a Postgres RPC/function if stronger atomicity is needed.
 */
export async function completeSession(
    userId: string,
    input: CompleteSessionInput
): Promise<CompleteSessionResponse> {
    const { data: exerciseData, error: exerciseError } = await supabase
        .from("exercises")
        .select("*")
        .eq("id", input.exerciseId)
        .maybeSingle();

    if (exerciseError || !exerciseData) {
        throw new AppError("ไม่พบท่ายืดเหยียดนี้", 404);
    }

    const exercise = exerciseData as ExerciseRow;

    // Anti-cheat: the client-reported duration must meet the exercise's
    // required hold time. The client is trusted for accuracyScore/peakAngle
    // (analytics only) but never for whether the reward should be paid out.
    if (input.durationSeconds < exercise.target_duration_seconds) {
        throw new AppError(
            `ระยะเวลาที่ทำได้ยังไม่ครบตามเป้าหมาย (ต้องการ ${exercise.target_duration_seconds} วินาที)`,
            400
        );
    }

    const { data: userData, error: userError } = await supabase
        .from("users")
        .select("total_xp, level, coins")
        .eq("id", userId)
        .maybeSingle();

    if (userError || !userData) {
        throw new AppError("ไม่พบข้อมูลผู้ใช้", 404);
    }

    const currentStats = userData as UserStatsRow;

    const { data: sessionData, error: sessionError } = await supabase
        .from("stretch_sessions")
        .insert({
            user_id: userId,
            exercise_id: exercise.id,
            pose_name: exercise.name_th,
            rom_angle: input.peakAngle ?? null,
            duration_seconds: input.durationSeconds,
            accuracy_score: Math.round(Math.min(100, Math.max(0, input.accuracyScore)) * 10) / 10,
            xp_earned: exercise.xp_reward,
            coins_earned: exercise.coin_reward,
        })
        .select("*")
        .single();

    if (sessionError || !sessionData) {
        throw new AppError("ไม่สามารถบันทึกผลการยืดเหยียดได้ กรุณาลองใหม่อีกครั้ง", 500);
    }

    const session = sessionData as StretchSessionRow;

    const newTotalXp = currentStats.total_xp + exercise.xp_reward;
    const newCoins = currentStats.coins + exercise.coin_reward;
    const newLevelStats = calculateLevelStats(newTotalXp);
    const levelUp = newLevelStats.level > currentStats.level;

    const { error: updateError } = await supabase
        .from("users")
        .update({
            total_xp: newTotalXp,
            coins: newCoins,
            level: newLevelStats.level,
        })
        .eq("id", userId);

    if (updateError) {
        throw new AppError(
            "บันทึกผลการยืดเหยียดสำเร็จ แต่ไม่สามารถอัปเดตคะแนนได้ กรุณาลองใหม่อีกครั้ง",
            500
        );
    }

    return {
        session: {
            id: session.id,
            exerciseId: exercise.id,
            poseName: exercise.name_th,
            durationSeconds: session.duration_seconds,
            accuracyScore: session.accuracy_score,
            xpEarned: session.xp_earned,
            coinsEarned: session.coins_earned,
            createdAt: session.created_at,
        },
        rewards: {
            xpEarned: exercise.xp_reward,
            coinsEarned: exercise.coin_reward,
        },
        userStats: {
            ...newLevelStats,
            coins: newCoins,
            levelUp,
        },
    };
}