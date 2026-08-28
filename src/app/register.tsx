import { useState } from "react";
import {
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { Link, useLocalSearchParams, useRouter } from "expo-router";
import {
    genderOptions,
    registerSchema,
    titleOptions,
    flattenZodErrors,
} from "../schemas/auth.schema";
import { useGoogleRegisterMutation, useRegisterMutation } from "../hooks/useAuthMutations";

interface RegisterParams {
    isGoogleSignup?: string;
    email?: string;
    firstName?: string;
    lastName?: string;
    googleIdToken?: string;
}

export default function RegisterScreen() {
    const router = useRouter();
    const params = useLocalSearchParams<RegisterParams>();
    const isGoogleSignup = params.isGoogleSignup === "true";

    const [title, setTitle] = useState<string>("");
    const [firstName, setFirstName] = useState(params.firstName ?? "");
    const [lastName, setLastName] = useState(params.lastName ?? "");
    const [email, setEmail] = useState(params.email ?? "");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [birthDate, setBirthDate] = useState("");
    const [age, setAge] = useState("");
    const [gender, setGender] = useState<string>("");
    const [phoneNumber, setPhoneNumber] = useState("");

    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    const [formError, setFormError] = useState<string | null>(null);

    const registerMutation = useRegisterMutation();
    const googleRegisterMutation = useGoogleRegisterMutation();
    const isSubmitting = registerMutation.isPending || googleRegisterMutation.isPending;

    const handleSubmit = async () => {
        setFormError(null);
        setFieldErrors({});

        if (isGoogleSignup) {
            if (!params.googleIdToken) {
                setFormError("ไม่พบข้อมูล Google Token กรุณาเริ่มใหม่อีกครั้ง");
                return;
            }

            try {
                await googleRegisterMutation.mutateAsync({
                    idToken: params.googleIdToken,
                    title: title || undefined,
                    birthDate: birthDate || undefined,
                    age: age ? Number(age) : undefined,
                    gender: (gender || undefined) as "male" | "female" | "other" | undefined,
                    phoneNumber: phoneNumber || undefined,
                });
                router.replace("/home");
            } catch (error) {
                setFormError(error instanceof Error ? error.message : "สมัครสมาชิกไม่สำเร็จ");
            }
            return;
        }

        const parsed = registerSchema.safeParse({
            title: title || undefined,
            firstName,
            lastName,
            email,
            password,
            confirmPassword,
            birthDate,
            age,
            gender: gender || undefined,
            phoneNumber,
        });

        if (!parsed.success) {
            setFieldErrors(flattenZodErrors(parsed.error));
            return;
        }

        try {
            await registerMutation.mutateAsync({
                title: parsed.data.title,
                firstName: parsed.data.firstName,
                lastName: parsed.data.lastName,
                email: parsed.data.email,
                password: parsed.data.password,
                confirmPassword: parsed.data.confirmPassword,
                birthDate: parsed.data.birthDate || undefined,
                age: parsed.data.age ? Number(parsed.data.age) : undefined,
                gender: parsed.data.gender,
                phoneNumber: parsed.data.phoneNumber || undefined,
            });
            router.replace("/home");
        } catch (error) {
            setFormError(error instanceof Error ? error.message : "สมัครสมาชิกไม่สำเร็จ");
        }
    };

    return (
        <View style={styles.page}>
            <KeyboardAvoidingView
                style={styles.flex}
                behavior={Platform.OS === "ios" ? "padding" : undefined}
            >
                <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
                    <Text style={styles.title}>สมัครสมาชิก</Text>
                    <Text style={styles.subtitle}>
                        {isGoogleSignup
                            ? "กรอกข้อมูลเพิ่มเติมเพื่อสร้างโปรไฟล์ของคุณ"
                            : "สร้างบัญชี Stretchman ของคุณ"}
                    </Text>

                    <View style={styles.titleRow}>
                        {titleOptions.map((option) => (
                            <TouchableOpacity
                                key={option}
                                style={[styles.chip, title === option && styles.chipSelected]}
                                onPress={() => setTitle(option)}
                            >
                                <Text style={[styles.chipText, title === option && styles.chipTextSelected]}>
                                    {option}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    <Field
                        label="ชื่อจริง"
                        value={firstName}
                        onChangeText={setFirstName}
                        error={fieldErrors.firstName}
                        editable={!isGoogleSignup}
                    />
                    <Field
                        label="นามสกุล"
                        value={lastName}
                        onChangeText={setLastName}
                        error={fieldErrors.lastName}
                        editable={!isGoogleSignup}
                    />
                    <Field
                        label="อีเมล"
                        value={email}
                        onChangeText={setEmail}
                        error={fieldErrors.email}
                        keyboardType="email-address"
                        autoCapitalize="none"
                        editable={!isGoogleSignup}
                    />

                    {!isGoogleSignup && (
                        <>
                            <Field
                                label="รหัสผ่าน"
                                value={password}
                                onChangeText={setPassword}
                                error={fieldErrors.password}
                                secureTextEntry
                            />
                            <Field
                                label="ยืนยันรหัสผ่าน"
                                value={confirmPassword}
                                onChangeText={setConfirmPassword}
                                error={fieldErrors.confirmPassword}
                                secureTextEntry
                            />
                        </>
                    )}

                    <Field
                        label="วันเกิด (YYYY-MM-DD)"
                        value={birthDate}
                        onChangeText={setBirthDate}
                        error={fieldErrors.birthDate}
                        placeholder="1998-05-20"
                    />
                    <Field
                        label="อายุ"
                        value={age}
                        onChangeText={setAge}
                        error={fieldErrors.age}
                        keyboardType="number-pad"
                    />

                    <Text style={styles.label}>เพศ</Text>
                    <View style={styles.titleRow}>
                        {genderOptions.map((option) => (
                            <TouchableOpacity
                                key={option}
                                style={[styles.chip, gender === option && styles.chipSelected]}
                                onPress={() => setGender(option)}
                            >
                                <Text style={[styles.chipText, gender === option && styles.chipTextSelected]}>
                                    {option === "male" ? "ชาย" : option === "female" ? "หญิง" : "อื่น ๆ"}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    <Field
                        label="เบอร์โทรศัพท์"
                        value={phoneNumber}
                        onChangeText={setPhoneNumber}
                        error={fieldErrors.phoneNumber}
                        keyboardType="phone-pad"
                    />

                    {formError && <Text style={styles.formError}>{formError}</Text>}

                    <TouchableOpacity
                        style={[styles.submitButton, isSubmitting && styles.buttonDisabled]}
                        onPress={handleSubmit}
                        disabled={isSubmitting}
                    >
                        <Text style={styles.submitButtonText}>
                            {isSubmitting ? "กำลังสมัครสมาชิก..." : "สมัครสมาชิก"}
                        </Text>
                    </TouchableOpacity>

                    <View style={styles.loginRow}>
                        <Text style={styles.loginText}>มีบัญชีอยู่แล้ว?</Text>
                        <Link href="/" asChild>
                            <TouchableOpacity>
                                <Text style={styles.loginLink}> เข้าสู่ระบบ</Text>
                            </TouchableOpacity>
                        </Link>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </View>
    );
}

interface FieldProps {
    label: string;
    value: string;
    onChangeText: (value: string) => void;
    error?: string;
    secureTextEntry?: boolean;
    keyboardType?: "default" | "email-address" | "number-pad" | "phone-pad";
    autoCapitalize?: "none" | "sentences";
    placeholder?: string;
    editable?: boolean;
}

function Field({
    label,
    value,
    onChangeText,
    error,
    secureTextEntry,
    keyboardType = "default",
    autoCapitalize = "sentences",
    placeholder,
    editable = true,
}: FieldProps) {
    return (
        <View style={styles.inputGroup}>
            <Text style={styles.label}>{label}</Text>
            <TextInput
                value={value}
                onChangeText={onChangeText}
                secureTextEntry={secureTextEntry}
                keyboardType={keyboardType}
                autoCapitalize={autoCapitalize}
                placeholder={placeholder}
                placeholderTextColor="#a0a0a0"
                editable={editable}
                style={[styles.input, !editable && styles.inputDisabled]}
            />
            {error && <Text style={styles.errorText}>{error}</Text>}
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
    },
    scrollContent: {
        paddingHorizontal: 24,
        paddingVertical: 48,
    },
    title: {
        color: "#ffffff",
        fontSize: 30,
        fontWeight: "700",
        textAlign: "center",
    },
    subtitle: {
        color: "#bfcfff",
        fontSize: 13,
        textAlign: "center",
        marginBottom: 24,
    },
    inputGroup: {
        marginBottom: 14,
    },
    label: {
        color: "#ffffff",
        fontSize: 13,
        marginBottom: 6,
    },
    input: {
        backgroundColor: "#ffffff",
        borderRadius: 16,
        paddingHorizontal: 16,
        paddingVertical: 13,
        fontSize: 15,
        color: "#202020",
    },
    inputDisabled: {
        backgroundColor: "#e5e9f5",
        color: "#777777",
    },
    errorText: {
        color: "#ffb3b3",
        fontSize: 12,
        marginTop: 5,
        marginLeft: 6,
    },
    formError: {
        color: "#ffb3b3",
        fontSize: 13,
        textAlign: "center",
        marginTop: 6,
        marginBottom: 6,
    },
    titleRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 8,
        marginBottom: 14,
    },
    chip: {
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 20,
        backgroundColor: "rgba(255,255,255,0.15)",
    },
    chipSelected: {
        backgroundColor: "#ffffff",
    },
    chipText: {
        color: "#ffffff",
        fontSize: 13,
    },
    chipTextSelected: {
        color: "#2148C0",
        fontWeight: "600",
    },
    submitButton: {
        backgroundColor: "#ffffff",
        borderRadius: 30,
        paddingVertical: 16,
        alignItems: "center",
        marginTop: 18,
    },
    submitButtonText: {
        color: "#2148C0",
        fontSize: 17,
        fontWeight: "700",
    },
    buttonDisabled: {
        opacity: 0.6,
    },
    loginRow: {
        flexDirection: "row",
        justifyContent: "center",
        marginTop: 22,
    },
    loginText: {
        color: "#bfcfff",
        fontSize: 13,
    },
    loginLink: {
        color: "#ffffff",
        fontSize: 13,
        fontWeight: "700",
    },
});