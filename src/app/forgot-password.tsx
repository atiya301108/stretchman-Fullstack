import { useState } from "react";
import {
    KeyboardAvoidingView,
    Platform,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { useRouter } from "expo-router";
import { flattenZodErrors, forgotPasswordSchema } from "../schemas/auth.schema";
import { useForgotPasswordMutation } from "../hooks/useAuthMutations";

export default function ForgotPasswordScreen() {
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    const [formError, setFormError] = useState<string | null>(null);
    const [isSent, setIsSent] = useState(false);

    const forgotPasswordMutation = useForgotPasswordMutation();

    const handleSubmit = async () => {
        setFormError(null);
        setFieldErrors({});

        const parsed = forgotPasswordSchema.safeParse({ email });
        if (!parsed.success) {
            setFieldErrors(flattenZodErrors(parsed.error));
            return;
        }

        try {
            await forgotPasswordMutation.mutateAsync(parsed.data);
            setIsSent(true);
        } catch (error) {
            setFormError(
                error instanceof Error ? error.message : "ไม่สามารถส่งอีเมลรีเซ็ตรหัสผ่านได้"
            );
        }
    };

    return (
        <View style={styles.page}>
            <KeyboardAvoidingView
                style={styles.flex}
                behavior={Platform.OS === "ios" ? "padding" : undefined}
            >
                <View style={styles.content}>
                    <Text style={styles.title}>ลืมรหัสผ่าน?</Text>
                    <Text style={styles.subtitle}>
                        กรอกอีเมลของคุณ เราจะส่งลิงก์สำหรับตั้งรหัสผ่านใหม่ให้
                    </Text>

                    {isSent ? (
                        <>
                            <View style={styles.successBox}>
                                <Text style={styles.successText}>
                                    หากอีเมลนี้มีอยู่ในระบบ เราได้ส่งลิงก์รีเซ็ตรหัสผ่านไปให้แล้ว
                                    กรุณาตรวจสอบกล่องจดหมายของคุณ
                                </Text>
                            </View>
                            <TouchableOpacity style={styles.submitButton} onPress={() => router.replace("/")}>
                                <Text style={styles.submitButtonText}>กลับไปหน้าเข้าสู่ระบบ</Text>
                            </TouchableOpacity>
                        </>
                    ) : (
                        <>
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Email</Text>
                                <TextInput
                                    value={email}
                                    onChangeText={setEmail}
                                    placeholder="name@example.com"
                                    placeholderTextColor="#a0a0a0"
                                    autoCapitalize="none"
                                    keyboardType="email-address"
                                    style={styles.input}
                                />
                                {fieldErrors.email && (
                                    <Text style={styles.errorText}>{fieldErrors.email}</Text>
                                )}
                            </View>

                            {formError && <Text style={styles.formError}>{formError}</Text>}

                            <TouchableOpacity
                                style={[
                                    styles.submitButton,
                                    forgotPasswordMutation.isPending && styles.buttonDisabled,
                                ]}
                                onPress={handleSubmit}
                                disabled={forgotPasswordMutation.isPending}
                            >
                                <Text style={styles.submitButtonText}>
                                    {forgotPasswordMutation.isPending ? "กำลังส่ง..." : "ส่งลิงก์รีเซ็ตรหัสผ่าน"}
                                </Text>
                            </TouchableOpacity>
                        </>
                    )}

                    <TouchableOpacity style={styles.backLink} onPress={() => router.back()}>
                        <Text style={styles.backLinkText}>ย้อนกลับ</Text>
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </View>
    );
}

const styles = StyleSheet.create({
    page: {
        flex: 1,
        backgroundColor: "#1638AE",
    },
    flex: {
        flex: 1,
        justifyContent: "center",
    },
    content: {
        paddingHorizontal: 28,
    },
    title: {
        color: "#ffffff",
        fontSize: 30,
        fontWeight: "700",
        textAlign: "center",
        marginBottom: 10,
    },
    subtitle: {
        color: "#bfcfff",
        fontSize: 13,
        textAlign: "center",
        marginBottom: 28,
        lineHeight: 20,
    },
    inputGroup: {
        marginBottom: 20,
    },
    label: {
        color: "#ffffff",
        fontSize: 13,
        marginBottom: 8,
    },
    input: {
        backgroundColor: "#ffffff",
        borderRadius: 30,
        paddingHorizontal: 20,
        paddingVertical: 15,
        fontSize: 16,
        color: "#202020",
    },
    errorText: {
        color: "#ffb3b3",
        fontSize: 12,
        marginTop: 6,
        marginLeft: 8,
    },
    formError: {
        color: "#ffb3b3",
        fontSize: 13,
        textAlign: "center",
        marginBottom: 12,
    },
    submitButton: {
        backgroundColor: "#ffffff",
        borderRadius: 32,
        paddingVertical: 16,
        alignItems: "center",
    },
    submitButtonText: {
        color: "#2148C0",
        fontSize: 16,
        fontWeight: "700",
    },
    buttonDisabled: {
        opacity: 0.6,
    },
    successBox: {
        backgroundColor: "rgba(255,255,255,0.12)",
        borderRadius: 18,
        padding: 18,
        marginBottom: 20,
    },
    successText: {
        color: "#ffffff",
        fontSize: 14,
        lineHeight: 21,
        textAlign: "center",
    },
    backLink: {
        marginTop: 22,
        alignItems: "center",
    },
    backLinkText: {
        color: "#bfcfff",
        fontSize: 13,
    },
});