import { supabase } from "../config/supabase";
import { AppError } from "../middleware/errorHandler";
import { comparePassword, hashPassword } from "../utils/password";
import { signToken } from "../utils/jwt";
import type {
    AuthResult,
    GoogleTokenInfo,
    PublicUser,
    UserRow,
} from "../types";
import { toPublicUser } from "../types";
import { env } from "../config/env";
import type {
    ForgotPasswordInput,
    GoogleRegisterInput,
    LoginInput,
    RegisterInput,
} from "../schemas/auth.schema";

const USERS_TABLE = "users";

async function findUserByEmail(email: string): Promise<UserRow | null> {
    const { data, error } = await supabase
        .from(USERS_TABLE)
        .select("*")
        .eq("email", email)
        .maybeSingle();

    if (error) {
        throw new AppError("ไม่สามารถเชื่อมต่อฐานข้อมูลได้ กรุณาลองใหม่อีกครั้ง", 500);
    }

    return data as UserRow | null;
}

export async function login(input: LoginInput): Promise<AuthResult> {
    const user = await findUserByEmail(input.email);

    if (!user) {
        throw new AppError("ไม่พบบัญชีนี้ในระบบ กรุณาสมัครสมาชิกก่อน", 404);
    }

    if (user.auth_provider === "google" || !user.password_hash) {
        throw new AppError("บัญชีนี้สมัครผ่าน Google กรุณาเข้าสู่ระบบด้วย Google", 400);
    }

    const isPasswordValid = await comparePassword(input.password, user.password_hash);
    if (!isPasswordValid) {
        throw new AppError("อีเมลหรือรหัสผ่านไม่ถูกต้อง", 400);
    }

    const token = signToken({ sub: user.id, email: user.email });
    return { token, user: toPublicUser(user) };
}

export async function register(input: RegisterInput): Promise<AuthResult> {
    const existingUser = await findUserByEmail(input.email);
    if (existingUser) {
        throw new AppError("อีเมลนี้ถูกลงทะเบียนไว้แล้ว กรุณาเข้าสู่ระบบ", 409);
    }

    const passwordHash = await hashPassword(input.password);

    const { data, error } = await supabase
        .from(USERS_TABLE)
        .insert({
            title: input.title ?? null,
            first_name: input.firstName,
            last_name: input.lastName,
            email: input.email,
            password_hash: passwordHash,
            birth_date: input.birthDate ?? null,
            age: input.age ?? null,
            gender: input.gender ?? null,
            phone_number: input.phoneNumber ?? null,
            auth_provider: "email",
        })
        .select("*")
        .single();

    if (error || !data) {
        throw new AppError("ไม่สามารถสมัครสมาชิกได้ กรุณาลองใหม่อีกครั้ง", 500);
    }

    const user = data as UserRow;
    const token = signToken({ sub: user.id, email: user.email });
    return { token, user: toPublicUser(user) };
}

/**
 * Verifies a Google id_token issued to the mobile app, then
 * checks whether a user with that email already exists.
 *
 * - If the user exists  -> logs them in and returns { isNewUser: false, ...AuthResult }
 * - If the user is new  -> returns { isNewUser: true, googleProfile } so the
 *   app can prefill and route to /register for the remaining profile fields.
 */
export async function googleCheck(idToken: string): Promise<
    | ({ isNewUser: false } & AuthResult)
    | {
          isNewUser: true;
          googleProfile: { email: string; firstName: string; lastName: string; idToken: string };
      }
> {
    const tokenInfo = await verifyGoogleIdToken(idToken);

    const existingUser = await findUserByEmail(tokenInfo.email);

    if (existingUser) {
        const token = signToken({ sub: existingUser.id, email: existingUser.email });
        return { isNewUser: false, token, user: toPublicUser(existingUser) };
    }

    return {
        isNewUser: true,
        googleProfile: {
            email: tokenInfo.email,
            firstName: tokenInfo.given_name ?? tokenInfo.name ?? "",
            lastName: tokenInfo.family_name ?? "",
            idToken,
        },
    };
}

export async function googleRegister(input: GoogleRegisterInput): Promise<AuthResult> {
    const tokenInfo = await verifyGoogleIdToken(input.idToken);

    const existingUser = await findUserByEmail(tokenInfo.email);
    if (existingUser) {
        throw new AppError("อีเมลนี้ถูกลงทะเบียนไว้แล้ว กรุณาเข้าสู่ระบบ", 409);
    }

    const { data, error } = await supabase
        .from(USERS_TABLE)
        .insert({
            title: input.title ?? null,
            first_name: tokenInfo.given_name ?? tokenInfo.name ?? "",
            last_name: tokenInfo.family_name ?? "",
            email: tokenInfo.email,
            password_hash: null,
            birth_date: input.birthDate ?? null,
            age: input.age ?? null,
            gender: input.gender ?? null,
            phone_number: input.phoneNumber ?? null,
            auth_provider: "google",
        })
        .select("*")
        .single();

    if (error || !data) {
        throw new AppError("ไม่สามารถสมัครสมาชิกได้ กรุณาลองใหม่อีกครั้ง", 500);
    }

    const user = data as UserRow;
    const token = signToken({ sub: user.id, email: user.email });
    return { token, user: toPublicUser(user) };
}

export async function forgotPassword(input: ForgotPasswordInput): Promise<void> {
    const user = await findUserByEmail(input.email);

    // Always behave the same way regardless of whether the
    // account exists, to avoid leaking which emails are registered.
    if (!user || user.auth_provider === "google") {
        return;
    }

    const { error } = await supabase.auth.resetPasswordForEmail(input.email);
    if (error) {
        throw new AppError("ไม่สามารถส่งอีเมลรีเซ็ตรหัสผ่านได้ กรุณาลองใหม่อีกครั้ง", 500);
    }
}

async function verifyGoogleIdToken(idToken: string): Promise<GoogleTokenInfo> {
    let response: Response;

    try {
        response = await fetch(
            `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`
        );
    } catch {
        throw new AppError("ไม่สามารถตรวจสอบ Google Token ได้ กรุณาลองใหม่อีกครั้ง", 502);
    }

    if (!response.ok) {
        throw new AppError("Google Token ไม่ถูกต้องหรือหมดอายุ", 400);
    }

    const tokenInfo = (await response.json()) as GoogleTokenInfo;

    if (tokenInfo.aud !== env.googleClientId) {
        throw new AppError("Google Token ไม่ได้ออกให้กับแอปนี้", 400);
    }

    if (!tokenInfo.email || tokenInfo.email_verified === false || tokenInfo.email_verified === "false") {
        throw new AppError("อีเมล Google ยังไม่ได้รับการยืนยัน", 400);
    }

    return tokenInfo;
}

export type { PublicUser };