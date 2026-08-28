import type { Request, Response } from "express";
import { asyncHandler } from "../middleware/asyncHandler";
import * as authService from "../services/auth.service";
import type { ApiSuccessBody, AuthResult } from "../types";
import type {
    ForgotPasswordInput,
    GoogleCheckInput,
    GoogleRegisterInput,
    LoginInput,
    RegisterInput,
} from "../schemas/auth.schema";

export const loginHandler = asyncHandler(async (req: Request, res: Response) => {
    const input = req.body as LoginInput;
    const result = await authService.login(input);

    const body: ApiSuccessBody<AuthResult> = {
        success: true,
        message: "เข้าสู่ระบบสำเร็จ",
        data: result,
    };
    res.status(200).json(body);
});

export const registerHandler = asyncHandler(async (req: Request, res: Response) => {
    const input = req.body as RegisterInput;
    const result = await authService.register(input);

    const body: ApiSuccessBody<AuthResult> = {
        success: true,
        message: "สมัครสมาชิกสำเร็จ",
        data: result,
    };
    res.status(201).json(body);
});

export const googleCheckHandler = asyncHandler(async (req: Request, res: Response) => {
    const input = req.body as GoogleCheckInput;
    const result = await authService.googleCheck(input.idToken);

    if (result.isNewUser) {
        const body: ApiSuccessBody<typeof result> = {
            success: true,
            message: "ยังไม่มีบัญชีนี้ในระบบ กรุณากรอกข้อมูลเพิ่มเติม",
            data: result,
        };
        res.status(200).json(body);
        return;
    }

    const body: ApiSuccessBody<AuthResult> = {
        success: true,
        message: "เข้าสู่ระบบด้วย Google สำเร็จ",
        data: { token: result.token, user: result.user },
    };
    res.status(200).json(body);
});

export const googleRegisterHandler = asyncHandler(async (req: Request, res: Response) => {
    const input = req.body as GoogleRegisterInput;
    const result = await authService.googleRegister(input);

    const body: ApiSuccessBody<AuthResult> = {
        success: true,
        message: "สมัครสมาชิกด้วย Google สำเร็จ",
        data: result,
    };
    res.status(201).json(body);
});

export const forgotPasswordHandler = asyncHandler(async (req: Request, res: Response) => {
    const input = req.body as ForgotPasswordInput;
    await authService.forgotPassword(input);

    const body: ApiSuccessBody<null> = {
        success: true,
        message: "หากอีเมลนี้มีอยู่ในระบบ เราได้ส่งลิงก์รีเซ็ตรหัสผ่านไปให้แล้ว",
        data: null,
    };
    res.status(200).json(body);
});