// ─── User & Auth ──────────────────────────────────────────────────────────────

export interface User {
    id: string;
    email: string;
    title?: string;
    firstName: string;
    lastName: string;
    birthDate?: string;
    age?: number;
    gender?: "male" | "female" | "other";
    phoneNumber?: string;
    xp: number;
    coins: number;
    role: "user" | "admin" | "support";
    createdAt: string;
    updatedAt: string;
}

export interface AuthSession {
    token: string;
    user: User;
}

export interface AuthState {
    token: string | null;
    user: User | null;
    isAuthenticated: boolean;
    isHydrated: boolean;
    setSession: (session: AuthSession) => void;
    updateUser: (user: User) => void;
    logout: () => void;
    setHydrated: () => void;
}

// ─── Google Auth ───────────────────────────────────────────────────────────────

export interface GoogleProfile {
    email: string;
    firstName: string;
    lastName: string;
    idToken: string;
}

export interface GoogleCheckResult {
    isNewUser: boolean;
    token: string;
    user: User;
    googleProfile: GoogleProfile;
}

// ─── Leveling / XP ────────────────────────────────────────────────────────────

export interface LevelStats {
    level: number;
    totalXp: number;
    currentLevelXp: number;
    nextLevelXpTarget: number;
    progressPercent: number;
}

export interface HomeProfileData {
    user: User;
    levelStats: LevelStats;
}

// ─── Pose / Keypoints ─────────────────────────────────────────────────────────

export interface PoseKeypoint {
    x: number;
    y: number;
    confidence: number;
}

export type PoseKeypointName =
    | "nose"
    | "left_eye"
    | "right_eye"
    | "left_ear"
    | "right_ear"
    | "left_shoulder"
    | "right_shoulder"
    | "left_elbow"
    | "right_elbow"
    | "left_wrist"
    | "right_wrist"
    | "left_hip"
    | "right_hip"
    | "left_knee"
    | "right_knee"
    | "left_ankle"
    | "right_ankle";

// ─── Chat ─────────────────────────────────────────────────────────────────────

export interface ChatMessage {
    id: string;
    senderId: string;
    receiverId: string;
    message: string;
    mediaUrl?: string | null;
    messageType: "text" | "image";
    isFromSupport: boolean;
    createdAt: string;
}

export interface ChatMessageRowRealtime {
    id: string;
    sender_id: string;
    receiver_id: string;
    message: string;
    media_url?: string | null;
    message_type: "text" | "image";
    created_at: string;
}

export interface SendMessagePayload {
    message: string;
    mediaUrl?: string;
    messageType?: "text" | "image";
}
