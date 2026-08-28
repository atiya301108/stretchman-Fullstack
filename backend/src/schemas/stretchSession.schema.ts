import { z } from "zod";

export const completeSessionSchema = z.object({
    exerciseId: z.string().uuid("exerciseId ไม่ถูกต้อง"),
    durationSeconds: z
        .number({ invalid_type_error: "durationSeconds ต้องเป็นตัวเลข" })
        .int()
        .min(1, "ระยะเวลาต้องมากกว่า 0 วินาที")
        .max(600, "ระยะเวลาผิดปกติ"),
    accuracyScore: z
        .number({ invalid_type_error: "accuracyScore ต้องเป็นตัวเลข" })
        .min(0)
        .max(100),
    /** Optional peak angle reached during the hold, for reference/analytics only */
    peakAngle: z.number().optional(),
});

export type CompleteSessionInput = z.infer<typeof completeSessionSchema>;