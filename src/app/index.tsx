import { useState } from "react";
import {
    ImageBackground,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { Link, useRouter, Href } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import * as Google from "expo-auth-session/providers/google";
import { loginSchema, flattenZodErrors } from "../schemas/auth.schema";
import { useGoogleCheckMutation, useLoginMutation } from "../hooks/useAuthMutations";

WebBrowser.maybeCompleteAuthSession();

const GOOGLE_EXPO_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_EXPO_CLIENT_ID ?? "";
const GOOGLE_IOS_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ?? "";
const GOOGLE_ANDROID_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID ?? "";

export default function LoginScreen() {
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    const [formError, setFormError] = useState<string | null>(null);

    const loginMutation = useLoginMutation();
    const googleCheckMutation = useGoogleCheckMutation();

    const [, googleResponse, promptGoogleSignIn] = Google.useIdTokenAuthRequest({
        iosClientId: GOOGLE_IOS_CLIENT_ID,
        androidClientId: GOOGLE_ANDROID_CLIENT_ID,
        webClientId: GOOGLE_EXPO_CLIENT_ID,
    });

    const handleGoogleResponse = async () => {
        if (googleResponse?.type !== "success") return;

        const idToken = googleResponse.authentication?.idToken ?? googleResponse.params?.id_token;
        if (!idToken) {
            setFormError("ไม่สามารถรับข้อมูลจาก Google ได้ กรุณาลองใหม่อีกครั้ง");
            return;
        }

        try {
            const result = await googleCheckMutation.mutateAsync(idToken);

            if (result.isNewUser) {
                router.push({
                    pathname: "/register" as Href<string>,
                    params: {
                        isGoogleSignup: "true",
                        email: result.googleProfile?.email ?? "",
                        firstName: result.googleProfile?.firstName ?? "",
                        lastName: result.googleProfile?.lastName ?? "",
                        googleIdToken: result.googleProfile?.idToken ?? idToken,
                    },
                });
                return;
            }

            router.replace("/home" as Href<string>);
        } catch (error) {
            setFormError(error instanceof Error ? error.message : "Google Sign-In ล้มเหลว");
        }
    };

    if (googleResponse?.type === "success" && !googleCheckMutation.isPending) {
        void handleGoogleResponse();
    }

    const handleLogin = async () => {
        setFormError(null);
        setFieldErrors({});

        const parsed = loginSchema.safeParse({ email, password });
        if (!parsed.success) {
            setFieldErrors(flattenZodErrors(parsed.error));
            return;
        }

        try {
            await loginMutation.mutateAsync(parsed.data);
            router.replace("/home" as Href<string>);
        } catch (error) {
            setFormError(error instanceof Error ? error.message : "เข้าสู่ระบบไม่สำเร็จ");
        }
    };

    const isSubmitting = loginMutation.isPending || googleCheckMutation.isPending;

    return (
        <ImageBackground
            source={require("../../assets/images/login-bg.png")}
            style={styles.background}
            resizeMode="cover"
        >
            <KeyboardAvoidingView
                style={styles.flex}
                behavior={Platform.OS === "ios" ? "padding" : undefined}
            >
                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    keyboardShouldPersistTaps="handled"
                >
                    <Text style={styles.title}>Welcome!</Text>
                    <Text style={styles.subtitle}>Stretchman</Text>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Email</Text>
                        <TextInput
                            value={email}
                            onChangeText={setEmail}
                            placeholder="name@example.com"
                            placeholderTextColor="#8ea0d0"
                            autoCapitalize="none"
                            keyboardType="email-address"
                            style={styles.input}
                        />
                        {fieldErrors.email && <Text style={styles.errorText}>{fieldErrors.email}</Text>}
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Password</Text>
                        <TextInput
                            value={password}
                            onChangeText={setPassword}
                            placeholder="********"
                            placeholderTextColor="#8ea0d0"
                            secureTextEntry
                            style={styles.input}
                        />
                        {fieldErrors.password && (
                            <Text style={styles.errorText}>{fieldErrors.password}</Text>
                        )}
                    </View>

                    <Link href={"/forgot-password" as Href<string>} asChild>
                        <TouchableOpacity>
                            <Text style={styles.forgotLink}>Forgot password?</Text>
                        </TouchableOpacity>
                    </Link>

                    {formError && <Text style={styles.formError}>{formError}</Text>}

                    <TouchableOpacity
                        style={[styles.loginButton, isSubmitting && styles.buttonDisabled]}
                        onPress={handleLogin}
                        disabled={isSubmitting}
                    >
                        <Text style={styles.loginButtonText}>
                            {loginMutation.isPending ? "กำลังเข้าสู่ระบบ..." : "Login"}
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.googleButton, isSubmitting && styles.buttonDisabled]}
                        onPress={() => promptGoogleSignIn()}
                        disabled={isSubmitting}
                    >
                        <Text style={styles.googleButtonText}>
                            {googleCheckMutation.isPending
                                ? "กำลังตรวจสอบ..."
                                : "Sign in with Google"}
                        </Text>
                    </TouchableOpacity>

                    <View style={styles.registerRow}>
                        <Text style={styles.registerText}>ยังไม่มีบัญชี?</Text>
                        <Link href={"/register" as Href<string>} asChild>
                            <TouchableOpacity>
                                <Text style={styles.registerLink}> สมัครสมาชิก</Text>
                            </TouchableOpacity>
                        </Link>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </ImageBackground>
    );
}

const styles = StyleSheet.create({
    background: {
        flex: 1,
    },
    flex: {
        flex: 1,
    },
    scrollContent: {
        flexGrow: 1,
        justifyContent: "center",
        paddingHorizontal: 28,
        paddingVertical: 40,
    },
    title: {
        color: "#ffffff",
        fontSize: 42,
        fontWeight: "700",
        textAlign: "center",
    },
    subtitle: {
        color: "#bfcfff",
        fontSize: 16,
        textAlign: "center",
        marginBottom: 28,
    },
    inputGroup: {
        marginBottom: 16,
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
    forgotLink: {
        color: "#bfcfff",
        fontSize: 13,
        textAlign: "right",
        marginBottom: 12,
    },
    formError: {
        color: "#ffb3b3",
        fontSize: 13,
        textAlign: "center",
        marginBottom: 10,
    },
    loginButton: {
        borderWidth: 2,
        borderColor: "#ffffff",
        borderRadius: 32,
        paddingVertical: 16,
        alignItems: "center",
        marginTop: 8,
    },
    loginButtonText: {
        color: "#ffffff",
        fontSize: 18,
        fontWeight: "600",
    },
    googleButton: {
        backgroundColor: "#ffffff",
        borderRadius: 32,
        paddingVertical: 16,
        alignItems: "center",
        marginTop: 14,
    },
    googleButtonText: {
        color: "#2148C0",
        fontSize: 16,
        fontWeight: "600",
    },
    buttonDisabled: {
        opacity: 0.6,
    },
    registerRow: {
        flexDirection: "row",
        justifyContent: "center",
        marginTop: 24,
    },
    registerText: {
        color: "#bfcfff",
        fontSize: 13,
    },
    registerLink: {
        color: "#ffffff",
        fontSize: 13,
        fontWeight: "700",
    },
});