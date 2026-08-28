import { z } from "zod";

// ─── Option arrays ────────────────────────────────────────────────────────────

export const titleOptions = ["นาย", "นาง", "นางสาว"] as const;
export const genderOptions = ["male", "female", "other"] as const;

// ─── Schemas ──────────────────────────────────────────────────────────────────

export const loginSchema = z.object({
    email: z
        .string({ required_error: "กรุณากรอกอีเมล" })
        .email("รูปแบบอีเมลไม่ถูกต้อง"),
    password: z
        .string({ required_error: "กรุณากรอกรหัสผ่าน" })
        .min(6, "รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร"),
});

export const registerSchema = z
    .object({
        title: z.string().optional(),
        firstName: z
            .string({ required_error: "กรุณากรอกชื่อจริง" })
            .min(1, "กรุณากรอกชื่อจริง"),
        lastName: z
            .string({ required_error: "กรุณากรอกนามสกุล" })
            .min(1, "กรุณากรอกนามสกุล"),
        email: z
            .string({ required_error: "กรุณากรอกอีเมล" })
            .email("รูปแบบอีเมลไม่ถูกต้อง"),
        password: z
            .string({ required_error: "กรุณากรอกรหัสผ่าน" })
            .min(6, "รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร"),
        confirmPassword: z
            .string({ required_error: "กรุณายืนยันรหัสผ่าน" })
            .min(6, "รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร"),
        birthDate: z.string().optional(),
        age: z.union([z.string(), z.number()]).optional(),
        gender: z.enum(genderOptions).optional(),
        phoneNumber: z.string().optional(),
    })
    .refine((data) => data.password === data.confirmPassword, {
        message: "รหัสผ่านไม่ตรงกัน",
        path: ["confirmPassword"],
    });

// ─── Inferred types ───────────────────────────────────────────────────────────

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;

// ─── Error helper ─────────────────────────────────────────────────────────────

/**
 * Flatten a ZodError into a plain { field: message } map for rendering
 * individual field errors next to inputs.
 */
export function flattenZodErrors(error: z.ZodError): Record<string, string> {
    const map: Record<string, string> = {};
    for (const issue of error.issues) {
        const key = issue.path.join(".");
        if (key && !map[key]) {
            map[key] = issue.message;
        }
    }
    return map;
}
