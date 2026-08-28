import type { NextFunction, Request, Response } from "express";
import { verifyToken } from "../utils/jwt";
import { AppError } from "./errorHandler";

export interface AuthenticatedRequest extends Request {
    userId?: string;
}

/**
 * Verifies the `Authorization: Bearer <jwt>` header and attaches
 * the decoded user id to req.userId. Throws AppError(401) if the
 * header is missing or the token is invalid/expired — caught by
 * the global error handler since this runs synchronously.
 */
export function authenticate(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
    const header = req.headers.authorization;

    if (!header || !header.startsWith("Bearer ")) {
        throw new AppError("กรุณาเข้าสู่ระบบก่อนใช้งาน", 401);
    }

    const token = header.slice("Bearer ".length).trim();

    try {
        const payload = verifyToken(token);
        req.userId = payload.sub;
        next();
    } catch {
        throw new AppError("เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่อีกครั้ง", 401);
    }
}