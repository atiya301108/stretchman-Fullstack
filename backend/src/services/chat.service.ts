import { randomUUID } from "node:crypto";
import { supabase } from "../config/supabase";
import { AppError } from "../middleware/errorHandler";
import { mintRealtimeToken } from "../utils/realtimeToken";
import { SUPPORT_USER_ID, toChatMessage } from "../types";
import type { ChatMessage, ChatMessageRow } from "../types";
import type { SendMessageInput } from "../schemas/chat.schema";

const CHAT_MEDIA_BUCKET = "chat-media";

export async function listMessages(userId: string, limit: number): Promise<ChatMessage[]> {
    const { data, error } = await supabase
        .from("chat_messages")
        .select("*")
        .or(
            `and(sender_id.eq.${userId},receiver_id.eq.${SUPPORT_USER_ID}),and(sender_id.eq.${SUPPORT_USER_ID},receiver_id.eq.${userId})`
        )
        .order("created_at", { ascending: false })
        .limit(limit);

    if (error) {
        throw new AppError("ไม่สามารถโหลดข้อความได้ กรุณาลองใหม่อีกครั้ง", 500);
    }

    // Fetched newest-first (for LIMIT to grab the most recent N), but
    // the chat UI wants oldest-first for a natural top-to-bottom read.
    return (data as ChatMessageRow[]).map(toChatMessage).reverse();
}

export async function sendMessage(userId: string, input: SendMessageInput): Promise<ChatMessage> {
    const { data, error } = await supabase
        .from("chat_messages")
        .insert({
            sender_id: userId,
            receiver_id: SUPPORT_USER_ID,
            message: input.message ?? null,
            media_url: input.mediaUrl ?? null,
            message_type: input.messageType,
        })
        .select("*")
        .single();

    if (error || !data) {
        throw new AppError("ไม่สามารถส่งข้อความได้ กรุณาลองใหม่อีกครั้ง", 500);
    }

    return toChatMessage(data as ChatMessageRow);
}

const ALLOWED_IMAGE_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8MB

export async function uploadChatImage(
    userId: string,
    file: { buffer: Buffer; mimetype: string; size: number }
): Promise<string> {
    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype)) {
        throw new AppError("รองรับเฉพาะไฟล์รูปภาพ JPEG, PNG หรือ WEBP เท่านั้น", 400);
    }

    if (file.size > MAX_IMAGE_BYTES) {
        throw new AppError("ไฟล์รูปภาพมีขนาดใหญ่เกินไป (สูงสุด 8MB)", 400);
    }

    const extension = file.mimetype === "image/png" ? "png" : file.mimetype === "image/webp" ? "webp" : "jpg";
    const path = `${userId}/${randomUUID()}.${extension}`;

    const { error: uploadError } = await supabase.storage
        .from(CHAT_MEDIA_BUCKET)
        .upload(path, file.buffer, { contentType: file.mimetype, upsert: false });

    if (uploadError) {
        throw new AppError("ไม่สามารถอัปโหลดรูปภาพได้ กรุณาลองใหม่อีกครั้ง", 500);
    }

    const { data } = supabase.storage.from(CHAT_MEDIA_BUCKET).getPublicUrl(path);

    if (!data?.publicUrl) {
        throw new AppError("อัปโหลดสำเร็จ แต่ไม่สามารถสร้างลิงก์รูปภาพได้", 500);
    }

    return data.publicUrl;
}

export function getRealtimeAccess(userId: string): { token: string; expiresIn: number; supportUserId: string } {
    const { token, expiresIn } = mintRealtimeToken(userId);
    return { token, expiresIn, supportUserId: SUPPORT_USER_ID };
}