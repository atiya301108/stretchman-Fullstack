import { apiClient } from "../lib/apiClient";
import { useAuthStore } from "../store/useAuthStore";
import type { ChatMessage, SendMessagePayload } from "../types";

function getToken(): string {
    return useAuthStore.getState().token ?? "";
}

export const chatService = {
    listMessages: (): Promise<ChatMessage[]> =>
        apiClient.get<ChatMessage[]>("/api/chat/messages", getToken()),

    sendMessage: (payload: SendMessagePayload): Promise<ChatMessage> =>
        apiClient.post<ChatMessage>("/api/chat/messages", payload, getToken()),

    getRealtimeAccess: (): Promise<{ token: string }> =>
        apiClient.get<{ token: string }>("/api/chat/realtime-token", getToken()),

    uploadImage: async (uri: string, fileName: string, mimeType: string): Promise<string> => {
        const token = getToken();
        const formData = new FormData();
        formData.append("file", {
            uri,
            name: fileName,
            type: mimeType,
        } as unknown as Blob);

        const BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL ?? "http://localhost:3000";
        const response = await fetch(`${BASE_URL}/api/chat/upload`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${token}`,
            },
            body: formData,
        });

        if (!response.ok) {
            throw new Error("Upload failed");
        }

        const data = await response.json() as { url: string };
        return data.url;
    },
};
