import { useState } from "react";
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useAuthStore } from "../store/useAuthStore";
import { useUpdateProfile } from "../hooks/useUpdateProfile";
import { titleOptions, genderOptions } from "../schemas/auth.schema";

export default function AccountScreen() {
    const router = useRouter();
    const user = useAuthStore((state) => state.user);
    const logout = useAuthStore((state) => state.logout);
    const updateProfileMutation = useUpdateProfile();

    const [isEditing, setIsEditing] = useState(false);
    const [title, setTitle] = useState(user?.title ?? "");
    const [firstName, setFirstName] = useState(user?.firstName ?? "");
    const [lastName, setLastName] = useState(user?.lastName ?? "");
    const [birthDate, setBirthDate] = useState(user?.birthDate ?? "");
    const [age, setAge] = useState(user?.age ? String(user.age) : "");
    const [gender, setGender] = useState(user?.gender ?? "");
    const [phoneNumber, setPhoneNumber] = useState(user?.phoneNumber ?? "");

    if (!user) {
        return (
            <View style={styles.centerPage}>
                <ActivityIndicator size="large" color="#ffffff" />
            </View>
        );
    }

    const handleStartEdit = () => setIsEditing(true);

    const handleCancelEdit = () => {
        setTitle(user.title ?? "");
        setFirstName(user.firstName);
        setLastName(user.lastName);
        setBirthDate(user.birthDate ?? "");
        setAge(user.age ? String(user.age) : "");
        setGender(user.gender ?? "");
        setPhoneNumber(user.phoneNumber ?? "");
        setIsEditing(false);
    };

    const handleSubmit = async () => {
        if (!firstName.trim() || !lastName.trim()) {
            Alert.alert("ข้อมูลไม่ครบ", "กรุณากรอกชื่อจริงและนามสกุล");
            return;
        }

        try {
            await updateProfileMutation.mutateAsync({
                title: (title || undefined) as typeof user.title,
                firstName: firstName.trim(),
                lastName: lastName.trim(),
                birthDate: birthDate || undefined,
                age: age ? Number(age) : undefined,
                gender: (gender || undefined) as typeof user.gender,
                phoneNumber: phoneNumber || undefined,
            });
            setIsEditing(false);
            Alert.alert("บันทึกสำเร็จ", "อัปเดตข้อมูลโปรไฟล์เรียบร้อยแล้ว");
        } catch (error) {
            Alert.alert("บันทึกไม่สำเร็จ", error instanceof Error ? error.message : "กรุณาลองใหม่อีกครั้ง");
        }
    };

    const handleLogout = () => {
        Alert.alert("ออกจากระบบ", "คุณต้องการออกจากระบบใช่หรือไม่?", [
            { text: "ยกเลิก", style: "cancel" },
            { text: "ออกจากระบบ", style: "destructive", onPress: logout },
        ]);
    };

    return (
        <View style={styles.page}>
            <View style={styles.header}>
                <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
                    <MaterialCommunityIcons name="arrow-left" size={20} color="#2148C0" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>บัญชีของฉัน</Text>
                <TouchableOpacity
                    style={styles.editToggle}
                    onPress={isEditing ? handleCancelEdit : handleStartEdit}
                >
                    <Text style={styles.editToggleText}>{isEditing ? "ยกเลิก" : "Edit"}</Text>
                </TouchableOpacity>
            </View>

            <KeyboardAvoidingView
                style={styles.flex}
                behavior={Platform.OS === "ios" ? "padding" : undefined}
            >
                <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
                    <View style={styles.profileCard}>
                        <View style={styles.avatarCircle}>
                            <MaterialCommunityIcons name="account" size={40} color="#2148C0" />
                        </View>
                        <Text style={styles.profileName}>
                            {user.title ? `${user.title} ` : ""}
                            {user.firstName} {user.lastName}
                        </Text>
                        <Text style={styles.profileUid}>UID:{user.id.slice(0, 8).toUpperCase()}</Text>
                    </View>

                    <View style={styles.titleRow}>
                        {titleOptions.map((option) => (
                            <TouchableOpacity
                                key={option}
                                style={[styles.chip, title === option && styles.chipSelected]}
                                onPress={() => isEditing && setTitle(option)}
                                disabled={!isEditing}
                            >
                                <Text style={[styles.chipText, title === option && styles.chipTextSelected]}>
                                    {option}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    <Field label="ชื่อจริง" value={firstName} onChangeText={setFirstName} editable={isEditing} />
                    <Field label="นามสกุล" value={lastName} onChangeText={setLastName} editable={isEditing} />

                    <Field label="อีเมล" value={user.email} onChangeText={() => {}} editable={false} />

                    <Field
                        label="วันเกิด (YYYY-MM-DD)"
                        value={birthDate}
                        onChangeText={setBirthDate}
                        editable={isEditing}
                        placeholder="1998-05-20"
                    />
                    <Field
                        label="อายุ"
                        value={age}
                        onChangeText={setAge}
                        editable={isEditing}
                        keyboardType="number-pad"
                    />

                    <Text style={styles.label}>เพศ</Text>
                    <View style={styles.titleRow}>
                        {genderOptions.map((option) => (
                            <TouchableOpacity
                                key={option}
                                style={[styles.chip, gender === option && styles.chipSelected]}
                                onPress={() => isEditing && setGender(option)}
                                disabled={!isEditing}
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
                        editable={isEditing}
                        keyboardType="phone-pad"
                    />

                    {isEditing && (
                        <TouchableOpacity
                            style={[styles.submitButton, updateProfileMutation.isPending && styles.buttonDisabled]}
                            onPress={handleSubmit}
                            disabled={updateProfileMutation.isPending}
                        >
                            <Text style={styles.submitButtonText}>
                                {updateProfileMutation.isPending ? "กำลังบันทึก..." : "Submit"}
                            </Text>
                        </TouchableOpacity>
                    )}

                    {!isEditing && (
                        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
                            <MaterialCommunityIcons name="logout" size={16} color="#c0392b" />
                            <Text style={styles.logoutButtonText}>ออกจากระบบ</Text>
                        </TouchableOpacity>
                    )}
                </ScrollView>
            </KeyboardAvoidingView>
        </View>
    );
}

interface FieldProps {
    label: string;
    value: string;
    onChangeText: (value: string) => void;
    editable: boolean;
    keyboardType?: "default" | "number-pad" | "phone-pad";
    placeholder?: string;
}

function Field({ label, value, onChangeText, editable, keyboardType = "default", placeholder }: FieldProps) {
    return (
        <View style={styles.inputGroup}>
            <Text style={styles.label}>{label}</Text>
            <TextInput
                value={value}
                onChangeText={onChangeText}
                editable={editable}
                keyboardType={keyboardType}
                placeholder={placeholder}
                placeholderTextColor="#a0a0a0"
                style={[styles.input, !editable && styles.inputReadOnly]}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    page: {
        flex: 1,
        backgroundColor: "#1638AE",
        paddingTop: 20,
        paddingHorizontal: 20,
    },
    flex: {
        flex: 1,
    },
    centerPage: {
        flex: 1,
        backgroundColor: "#1638AE",
        alignItems: "center",
        justifyContent: "center",
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 16,
    },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: "#ffffff",
        alignItems: "center",
        justifyContent: "center",
    },
    headerTitle: {
        flex: 1,
        textAlign: "center",
        color: "#ffffff",
        fontSize: 17,
        fontWeight: "700",
    },
    editToggle: {
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: 16,
        backgroundColor: "rgba(255,255,255,0.15)",
    },
    editToggleText: {
        color: "#ffffff",
        fontSize: 12,
        fontWeight: "600",
    },
    scrollContent: {
        paddingBottom: 40,
    },
    profileCard: {
        alignItems: "center",
        marginBottom: 20,
    },
    avatarCircle: {
        width: 76,
        height: 76,
        borderRadius: 38,
        backgroundColor: "#ffffff",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 10,
    },
    profileName: {
        color: "#ffffff",
        fontSize: 18,
        fontWeight: "700",
    },
    profileUid: {
        color: "#bfcfff",
        fontSize: 11,
        marginTop: 2,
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
    inputReadOnly: {
        backgroundColor: "#e5e9f5",
        color: "#777777",
    },
    submitButton: {
        backgroundColor: "#ffffff",
        borderRadius: 30,
        paddingVertical: 16,
        alignItems: "center",
        marginTop: 10,
    },
    submitButtonText: {
        color: "#2148C0",
        fontSize: 16,
        fontWeight: "700",
    },
    buttonDisabled: {
        opacity: 0.6,
    },
    logoutButton: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        paddingVertical: 14,
        marginTop: 10,
    },
    logoutButtonText: {
        color: "#ffb3b3",
        fontSize: 13,
        fontWeight: "600",
    },
});