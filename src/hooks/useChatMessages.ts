import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { chatService } from "../services/chatService";
import { authenticateRealtime, getSupabaseRealtimeClient } from "../lib/supabaseRealtime";
import { useAuthStore } from "../store/useAuthStore";
import type { ApiError } from "../lib/apiClient";
import type { ChatMessage, ChatMessageRowRealtime, SendMessagePayload } from "../types";

const MESSAGES_QUERY_KEY = ["chat", "messages"];

/**
 * Loads recent chat history via the Express API, then opens a
 * Supabase Realtime subscription (authenticated with a short-lived
 * token minted by the backend) so new messages — including replies
 * typed by Support from a different device/dashboard — appear live
 * without polling.
 */
export function useChatMessages() {
    const queryClient = useQueryClient();
    const userId = useAuthStore((state) => state.user?.id);
    const [isRealtimeConnected, setIsRealtimeConnected] = useState(false);
    const channelRef = useRef<RealtimeChannel | null>(null);

    const query = useQuery({
        queryKey: MESSAGES_QUERY_KEY,
        queryFn: () => chatService.listMessages(),
    });

    useEffect(() => {
        if (!userId) return;

        let isCancelled = false;

        async function connect() {
            try {
                const access = await chatService.getRealtimeAccess();
                if (isCancelled) return;

                await authenticateRealtime(access.token);
                const supabase = getSupabaseRealtimeClient();

                const channel = supabase
                    .channel(`chat:${userId}`)
                    .on(
                        "postgres_changes",
                        {
                            event: "INSERT",
                            schema: "public",
                            table: "chat_messages",
                        },
                        (payload) => {
                            const row = payload.new as ChatMessageRowRealtime;

                            // RLS already scopes this to the current user's
                            // thread, but double-check client-side too.
                            const belongsToThisThread =
                                row.sender_id === userId || row.receiver_id === userId;
                            if (!belongsToThisThread) return;

                            const incoming: ChatMessage = {
                                id: row.id,
                                senderId: row.sender_id,
                                receiverId: row.receiver_id,
                                message: row.message,
                                mediaUrl: row.media_url,
                                messageType: row.message_type,
                                isFromSupport: row.sender_id !== userId,
                                createdAt: row.created_at,
                            };

                            queryClient.setQueryData<ChatMessage[]>(MESSAGES_QUERY_KEY, (current) => {
                                if (!current) return [incoming];
                                if (current.some((existing) => existing.id === incoming.id)) {
                                    return current;
                                }
                                return [...current, incoming];
                            });
                        }
                    )
                    .subscribe((status) => {
                        setIsRealtimeConnected(status === "SUBSCRIBED");
                    });

                channelRef.current = channel;
            } catch {
                // Realtime is a nice-to-have live layer; if it fails to
                // connect (e.g. env vars not configured yet), the chat
                // still works via manual refetch — just not live-push.
                setIsRealtimeConnected(false);
            }
        }

        void connect();

        return () => {
            isCancelled = true;
            if (channelRef.current) {
                void getSupabaseRealtimeClient().removeChannel(channelRef.current);
                channelRef.current = null;
            }
        };
    }, [userId, queryClient]);

    return { ...query, isRealtimeConnected };
}

export function useSendChatMessage() {
    const queryClient = useQueryClient();

    return useMutation<ChatMessage, ApiError, SendMessagePayload>({
        mutationFn: (payload) => chatService.sendMessage(payload),
        onSuccess: (message) => {
            queryClient.setQueryData<ChatMessage[]>(MESSAGES_QUERY_KEY, (current) => {
                if (!current) return [message];
                if (current.some((existing) => existing.id === message.id)) return current;
                return [...current, message];
            });
        },
    });
}

export function useUploadChatImage() {
    return useMutation<string, ApiError, { uri: string; fileName: string; mimeType: string }>({
        mutationFn: ({ uri, fileName, mimeType }) => chatService.uploadImage(uri, fileName, mimeType),
    });
}