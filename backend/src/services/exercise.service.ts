import { supabase } from "../config/supabase";
import { AppError } from "../middleware/errorHandler";
import type { BodyPart, Exercise, ExerciseRow } from "../types";
import { toExercise } from "../types";

export async function getExercisesByBodyPart(bodyPart: BodyPart): Promise<Exercise[]> {
    const { data, error } = await supabase
        .from("exercises")
        .select("*")
        .eq("body_part", bodyPart)
        .order("created_at", { ascending: true });

    if (error) {
        throw new AppError("ไม่สามารถดึงข้อมูลท่ายืดเหยียดได้ กรุณาลองใหม่อีกครั้ง", 500);
    }

    return (data as ExerciseRow[]).map(toExercise);
}

export async function getExerciseById(id: string): Promise<Exercise> {
    const { data, error } = await supabase.from("exercises").select("*").eq("id", id).maybeSingle();

    if (error) {
        throw new AppError("ไม่สามารถดึงข้อมูลท่ายืดเหยียดได้ กรุณาลองใหม่อีกครั้ง", 500);
    }

    if (!data) {
        throw new AppError("ไม่พบท่ายืดเหยียดนี้", 404);
    }

    return toExercise(data as ExerciseRow);
}