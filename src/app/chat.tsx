import { useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Image,
    KeyboardAvoidingView,
    Platform,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useAuthStore } from "../store/useAuthStore";
import {
    useChatMessages,
    useSendChatMessage,
    useUploadChatImage,
} from "../hooks/useChatMessages";
import type { ChatMessage } from "../types";

function formatMessageTime(isoString: string): string {
    const date = new Date(isoString);
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    return `${hours}:${minutes}`;
}

export default function ChatScreen() {
    const router = useRouter();
    const user = useAuthStore((state) => state.user);

    const { data: messages, isLoading, isError, refetch, isRealtimeConnected } = useChatMessages();
    const sendMutation = useSendChatMessage();
    const uploadMutation = useUploadChatImage();

    const [draft, setDraft] = useState("");
    const listRef = useRef<FlatList<ChatMessage>>(null);

    useEffect(() => {
        if (messages && messages.length > 0) {
            requestAnimationFrame(() => {
                listRef.current?.scrollToEnd({ animated: true });
            });
        }
    }, [messages?.length]);

    const handleSendText = () => {
        const trimmed = draft.trim();
        if (!trimmed) return;

        setDraft("");
        sendMutation.mutate(
            { message: trimmed, messageType: "text" },
            {
                onError: (error) => {
                    Alert.alert("ส่งข้อความไม่สำเร็จ", error instanceof Error ? error.message : "กรุณาลองใหม่อีกครั้ง");
                    setDraft(trimmed);
                },
            }
        );
    };

    const handleAttachImage = async () => {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
            Alert.alert("ต้องการสิทธิ์เข้าถึงรูปภาพ", "กรุณาอนุญาตให้เข้าถึงคลังรูปภาพเพื่อแนบไฟล์");
            return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            quality: 0.7,
        });

        if (result.canceled || result.assets.length === 0) return;

        const asset = result.assets[0];
        const fileName = asset.fileName ?? `chat-${Date.now()}.jpg`;
        const mimeType = asset.mimeType ?? "image/jpeg";

        try {
            const url = await uploadMutation.mutateAsync({
                uri: asset.uri,
                fileName,
                mimeType,
            });

            await sendMutation.mutateAsync({
                mediaUrl: url,
                messageType: "image",
            });
        } catch (error) {
            Alert.alert(
                "ส่งรูปภาพไม่สำเร็จ",
                error instanceof Error ? error.message : "กรุณาลองใหม่อีกครั้ง"
            );
        }
    };

    const handleVoiceNote = () => {
        Alert.alert("เร็ว ๆ นี้", "ฟีเจอร์อัดข้อความเสียงจะเปิดใช้งานเร็ว ๆ นี้");
    };

    const isSending = sendMutation.isPending || uploadMutation.isPending;

    return (
        <KeyboardAvoidingView
            style={styles.page}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
            keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
        >
            <View style={styles.header}>
                <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
                    <MaterialCommunityIcons name="arrow-left" size={20} color="#2148C0" />
                </TouchableOpacity>

                <View style={styles.headerTitleBlock}>
                    <Text style={styles.headerTitle}>ทีมกายภาพบำบัด</Text>
                    <View style={styles.statusRow}>
                        <View
                            style={[styles.statusDot, isRealtimeConnected && styles.statusDotConnected]}
                        />
                        <Text style={styles.statusText}>
                            {isRealtimeConnected ? "ออนไลน์" : "กำลังเชื่อมต่อ..."}
                        </Text>
                    </View>
                </View>

                <View style={{ width: 40 }} />
            </View>

            {isLoading && (
                <View style={styles.centerFill}>
                    <ActivityIndicator size="large" color="#ffffff" />
                </View>
            )}

            {isError && !isLoading && (
                <View style={styles.centerFill}>
                    <Text style={styles.errorText}>ไม่สามารถโหลดข้อความได้</Text>
                    <TouchableOpacity onPress={() => refetch()}>
                        <Text style={styles.retryText}>ลองใหม่อีกครั้ง</Text>
                    </TouchableOpacity>
                </View>
            )}

            {!isLoading && !isError && (
                <FlatList
                    ref={listRef}
                    data={messages ?? []}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={styles.messageList}
                    onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
                    ListEmptyComponent={
                        <Text style={styles.emptyText}>
                            เริ่มพูดคุยกับทีมกายภาพบำบัดของเราได้เลย
                        </Text>
                    }
                    renderItem={({ item }) => <MessageBubble message={item} />}
                />
            )}

            <View style={styles.inputBar}>
                <TouchableOpacity
                    style={styles.iconButton}
                    onPress={handleAttachImage}
                    disabled={isSending}
                >
                    <MaterialCommunityIcons name="image-outline" size={20} color="#5d86dd" />
                </TouchableOpacity>

                <TouchableOpacity style={styles.iconButton} onPress={handleVoiceNote}>
                    <MaterialCommunityIcons name="microphone-outline" size={20} color="#5d86dd" />
                </TouchableOpacity>

                <TextInput
                    value={draft}
                    onChangeText={setDraft}
                    placeholder="พิมพ์ข้อความ..."
                    placeholderTextColor="#999999"
                    style={styles.textInput}
                    multiline
                    editable={!isSending}
                />

                <TouchableOpacity
                    style={[styles.sendButton, (!draft.trim() || isSending) && styles.sendButtonDisabled]}
                    onPress={handleSendText}
                    disabled={!draft.trim() || isSending}
                >
                    {isSending ? (
                        <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                        <MaterialCommunityIcons name="send" size={16} color="#ffffff" />
                    )}
                </TouchableOpacity>
            </View>

            {!user && (
                <View style={styles.centerFill}>
                    <ActivityIndicator size="large" color="#ffffff" />
                </View>
            )}
        </KeyboardAvoidingView>
    );
}

function MessageBubble({ message }: { message: ChatMessage }) {
    const isMine = !message.isFromSupport;

    return (
        <View style={[styles.bubbleRow, isMine ? styles.bubbleRowMine : styles.bubbleRowTheirs]}>
            <View style={[styles.bubble, isMine ? styles.bubbleMine : styles.bubbleTheirs]}>
                {message.messageType === "image" && message.mediaUrl ? (
                    <Image source={{ uri: message.mediaUrl }} style={styles.bubbleImage} resizeMode="cover" />
                ) : message.messageType === "voice" ? (
                    <View style={styles.voicePlaceholder}>
                        <MaterialCommunityIcons
                            name="microphone"
                            size={14}
                            color={isMine ? "#ffffff" : "#2148C0"}
                        />
                        <Text style={[styles.bubbleText, isMine && styles.bubbleTextMine]}>
                            ข้อความเสียง
                        </Text>
                    </View>
                ) : (
                    <Text style={[styles.bubbleText, isMine && styles.bubbleTextMine]}>
                        {message.message}
                    </Text>
                )}

                <Text style={[styles.bubbleTime, isMine && styles.bubbleTimeMine]}>
                    {formatMessageTime(message.createdAt)}
                </Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    page: {
        flex: 1,
        backgroundColor: "#123b91",
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        paddingTop: 20,
        paddingHorizontal: 20,
        paddingBottom: 14,
    },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: "#ffffff",
        alignItems: "center",
        justifyContent: "center",
    },
    headerTitleBlock: {
        flex: 1,
        alignItems: "center",
    },
    headerTitle: {
        color: "#ffffff",
        fontSize: 16,
        fontWeight: "700",
    },
    statusRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 5,
        marginTop: 2,
    },
    statusDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: "#ffb300",
    },
    statusDotConnected: {
        backgroundColor: "#2cff76",
    },
    statusText: {
        color: "#bfcfff",
        fontSize: 10,
    },
    centerFill: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
    },
    errorText: {
        color: "#ffb3b3",
        fontSize: 13,
    },
    retryText: {
        color: "#ffffff",
        fontSize: 13,
        fontWeight: "600",
        textDecorationLine: "underline",
    },
    messageList: {
        paddingHorizontal: 16,
        paddingVertical: 12,
        flexGrow: 1,
    },
    emptyText: {
        color: "#bfcfff",
        fontSize: 13,
        textAlign: "center",
        marginTop: 40,
    },
    bubbleRow: {
        marginBottom: 10,
        flexDirection: "row",
    },
    bubbleRowMine: {
        justifyContent: "flex-end",
    },
    bubbleRowTheirs: {
        justifyContent: "flex-start",
    },
    bubble: {
        maxWidth: "78%",
        borderRadius: 18,
        paddingVertical: 10,
        paddingHorizontal: 14,
    },
    bubbleMine: {
        backgroundColor: "#2360e8",
        borderBottomRightRadius: 4,
    },
    bubbleTheirs: {
        backgroundColor: "#ffffff",
        borderBottomLeftRadius: 4,
    },
    bubbleText: {
        color: "#153c91",
        fontSize: 14,
        lineHeight: 19,
    },
    bubbleTextMine: {
        color: "#ffffff",
    },
    bubbleImage: {
        width: 200,
        height: 200,
        borderRadius: 12,
        marginBottom: 4,
    },
    voicePlaceholder: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
    },
    bubbleTime: {
        color: "#999999",
        fontSize: 9,
        marginTop: 4,
        alignSelf: "flex-end",
    },
    bubbleTimeMine: {
        color: "rgba(255,255,255,0.7)",
    },
    inputBar: {
        flexDirection: "row",
        alignItems: "flex-end",
        gap: 8,
        backgroundColor: "#0e2c73",
        paddingHorizontal: 14,
        paddingVertical: 10,
        paddingBottom: Platform.OS === "ios" ? 24 : 10,
    },
    iconButton: {
        width: 38,
        height: 38,
        borderRadius: 19,
        backgroundColor: "rgba(255,255,255,0.12)",
        alignItems: "center",
        justifyContent: "center",
    },
    textInput: {
        flex: 1,
        backgroundColor: "#ffffff",
        borderRadius: 20,
        paddingHorizontal: 16,
        paddingVertical: 10,
        maxHeight: 100,
        fontSize: 14,
        color: "#202020",
    },
    sendButton: {
        width: 38,
        height: 38,
        borderRadius: 19,
        backgroundColor: "#2360e8",
        alignItems: "center",
        justifyContent: "center",
    },
    sendButtonDisabled: {
        opacity: 0.5,
    },
});