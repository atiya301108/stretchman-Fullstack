import { Router } from "express";
import { validateBody } from "../middleware/validateRequest";
import {
    forgotPasswordSchema,
    googleCheckSchema,
    googleRegisterSchema,
    loginSchema,
    registerSchema,
} from "../schemas/auth.schema";
import {
    forgotPasswordHandler,
    googleCheckHandler,
    googleRegisterHandler,
    loginHandler,
    registerHandler,
} from "../controllers/auth.controller";

const router = Router();

router.post("/login", validateBody(loginSchema), loginHandler);
router.post("/register", validateBody(registerSchema), registerHandler);
router.post("/google-check", validateBody(googleCheckSchema), googleCheckHandler);
router.post("/google-register", validateBody(googleRegisterSchema), googleRegisterHandler);
router.post("/forgot-password", validateBody(forgotPasswordSchema), forgotPasswordHandler);

export default router;