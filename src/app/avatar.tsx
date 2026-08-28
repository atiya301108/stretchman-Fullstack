import { useMemo, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useAvatarShop, useBuyAvatarItem, useEquipAvatarItem } from "../hooks/useAvatarShop";
import type { AvatarCategory, AvatarItem } from "../types";

const CATEGORY_TABS: { id: AvatarCategory; label: string; icon: keyof typeof MaterialCommunityIcons.glyphMap }[] = [
    { id: "hat", label: "หมวก", icon: "hat-fedora" },
    { id: "shirt", label: "เสื้อ", icon: "tshirt-crew" },
    { id: "accessory", label: "เครื่องประดับ", icon: "sunglasses" },
];

export default function AvatarScreen() {
    const router = useRouter();
    const [activeCategory, setActiveCategory] = useState<AvatarCategory>("hat");

    const { data, isLoading, isError, error, refetch } = useAvatarShop();
    const buyMutation = useBuyAvatarItem();
    const equipMutation = useEquipAvatarItem();

    const itemsInCategory = useMemo(
        () => data?.catalog.filter((item) => item.category === activeCategory) ?? [],
        [data, activeCategory]
    );

    const equippedIdForCategory = (category: AvatarCategory): string | null => {
        if (!data) return null;
        if (category === "hat") return data.avatar.equippedHat;
        if (category === "shirt") return data.avatar.equippedShirt;
        return data.avatar.equippedAccessory;
    };

    const handleBuy = (item: AvatarItem) => {
        if (!data) return;

        if (data.coins < item.priceCoins) {
            Alert.alert("เหรียญไม่พอ", "คุณมีเหรียญไม่เพียงพอสำหรับซื้อไอเทมนี้");
            return;
        }

        buyMutation.mutate(item.id, {
            onError: (err) => {
                Alert.alert("ซื้อไม่สำเร็จ", err instanceof Error ? err.message : "กรุณาลองใหม่อีกครั้ง");
            },
        });
    };

    const handleEquip = (item: AvatarItem) => {
        equipMutation.mutate(item.id, {
            onError: (err) => {
                Alert.alert("สวมใส่ไม่สำเร็จ", err instanceof Error ? err.message : "กรุณาลองใหม่อีกครั้ง");
            },
        });
    };

    if (isLoading) {
        return (
            <View style={styles.loadingPage}>
                <ActivityIndicator size="large" color="#ffffff" />
            </View>
        );
    }

    if (isError || !data) {
        return (
            <View style={styles.loadingPage}>
                <Text style={styles.errorText}>
                    {error instanceof Error ? error.message : "ไม่สามารถโหลดร้านค้าได้"}
                </Text>
                <TouchableOpacity style={styles.retryButton} onPress={() => refetch()}>
                    <Text style={styles.retryButtonText}>ลองใหม่อีกครั้ง</Text>
                </TouchableOpacity>
            </View>
        );
    }

    const isMutating = buyMutation.isPending || equipMutation.isPending;

    return (
        <View style={styles.page}>
            <View style={styles.header}>
                <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
                    <MaterialCommunityIcons name="arrow-left" size={20} color="#2148C0" />
                </TouchableOpacity>

                <Text style={styles.headerTitle}>แต่งตัวละคร</Text>

                <View style={styles.coinBadge}>
                    <MaterialCommunityIcons name="circle-multiple" size={16} color="#FFC107" />
                    <Text style={styles.coinBadgeText}>{data.coins.toLocaleString()}</Text>
                </View>
            </View>

            {/* AVATAR PREVIEW */}
            <View style={styles.previewCard}>
                <View style={styles.previewCircle}>
                    <MaterialCommunityIcons name="account" size={72} color="#2148C0" />
                </View>
                <View style={styles.previewEquippedRow}>
                    <EquippedChip icon="hat-fedora" itemId={data.avatar.equippedHat} catalog={data.catalog} />
                    <EquippedChip icon="tshirt-crew" itemId={data.avatar.equippedShirt} catalog={data.catalog} />
                    <EquippedChip icon="sunglasses" itemId={data.avatar.equippedAccessory} catalog={data.catalog} />
                </View>
            </View>

            {/* CATEGORY TABS */}
            <View style={styles.tabRow}>
                {CATEGORY_TABS.map((tab) => {
                    const isActive = activeCategory === tab.id;
                    return (
                        <TouchableOpacity
                            key={tab.id}
                            style={[styles.tabButton, isActive && styles.tabButtonActive]}
                            onPress={() => setActiveCategory(tab.id)}
                        >
                            <MaterialCommunityIcons
                                name={tab.icon}
                                size={16}
                                color={isActive ? "#2148C0" : "#bfcfff"}
                            />
                            <Text style={[styles.tabButtonText, isActive && styles.tabButtonTextActive]}>
                                {tab.label}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </View>

            {/* ITEM GRID */}
            <ScrollView contentContainerStyle={styles.itemGrid}>
                {itemsInCategory.map((item) => {
                    const isUnlocked = data.avatar.unlockedItems.includes(item.id);
                    const isEquipped = equippedIdForCategory(item.category) === item.id;
                    const canAfford = data.coins >= item.priceCoins;

                    return (
                        <View key={item.id} style={styles.itemCard}>
                            <View style={styles.itemIconWrap}>
                                <MaterialCommunityIcons
                                    name={CATEGORY_TABS.find((t) => t.id === item.category)?.icon ?? "tshirt-crew"}
                                    size={30}
                                    color="#2148C0"
                                />
                            </View>

                            <Text style={styles.itemName} numberOfLines={1}>
                                {item.name}
                            </Text>

                            {isEquipped ? (
                                <View style={styles.equippedBadge}>
                                    <MaterialCommunityIcons name="check" size={12} color="#ffffff" />
                                    <Text style={styles.equippedBadgeText}>สวมใส่แล้ว</Text>
                                </View>
                            ) : isUnlocked ? (
                                <TouchableOpacity
                                    style={styles.equipButton}
                                    onPress={() => handleEquip(item)}
                                    disabled={isMutating}
                                >
                                    <Text style={styles.equipButtonText}>สวมใส่</Text>
                                </TouchableOpacity>
                            ) : (
                                <TouchableOpacity
                                    style={[styles.buyButton, !canAfford && styles.buyButtonDisabled]}
                                    onPress={() => handleBuy(item)}
                                    disabled={isMutating || !canAfford}
                                >
                                    <MaterialCommunityIcons name="circle-multiple" size={12} color="#FFC107" />
                                    <Text style={styles.buyButtonText}>{item.priceCoins}</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    );
                })}

                {itemsInCategory.length === 0 && (
                    <Text style={styles.emptyText}>ยังไม่มีไอเทมในหมวดนี้</Text>
                )}
            </ScrollView>
        </View>
    );
}

function EquippedChip({
    icon,
    itemId,
    catalog,
}: {
    icon: keyof typeof MaterialCommunityIcons.glyphMap;
    itemId: string | null;
    catalog: AvatarItem[];
}) {
    const item = catalog.find((candidate) => candidate.id === itemId);

    return (
        <View style={styles.equippedChip}>
            <MaterialCommunityIcons name={icon} size={14} color="#2148C0" />
            <Text style={styles.equippedChipText} numberOfLines={1}>
                {item?.name ?? "ว่าง"}
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    page: {
        flex: 1,
        backgroundColor: "#1638AE",
        paddingHorizontal: 20,
        paddingTop: 20,
    },
    loadingPage: {
        flex: 1,
        backgroundColor: "#1638AE",
        justifyContent: "center",
        alignItems: "center",
        paddingHorizontal: 24,
    },
    errorText: {
        color: "#ffffff",
        fontSize: 14,
        textAlign: "center",
        marginBottom: 16,
    },
    retryButton: {
        backgroundColor: "#ffffff",
        borderRadius: 24,
        paddingVertical: 12,
        paddingHorizontal: 24,
    },
    retryButtonText: {
        color: "#2148C0",
        fontWeight: "600",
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
    coinBadge: {
        backgroundColor: "#ffffff",
        flexDirection: "row",
        alignItems: "center",
        gap: 5,
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 18,
    },
    coinBadgeText: {
        fontWeight: "700",
        fontSize: 12,
        color: "#333333",
    },
    previewCard: {
        backgroundColor: "rgba(255,255,255,0.12)",
        borderRadius: 22,
        alignItems: "center",
        paddingVertical: 20,
        marginBottom: 16,
    },
    previewCircle: {
        width: 110,
        height: 110,
        borderRadius: 55,
        backgroundColor: "#ffffff",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 14,
    },
    previewEquippedRow: {
        flexDirection: "row",
        gap: 8,
    },
    equippedChip: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        backgroundColor: "#ffffff",
        borderRadius: 14,
        paddingVertical: 5,
        paddingHorizontal: 10,
        maxWidth: 100,
    },
    equippedChipText: {
        fontSize: 10,
        color: "#2148C0",
        fontWeight: "600",
    },
    tabRow: {
        flexDirection: "row",
        gap: 8,
        marginBottom: 16,
    },
    tabButton: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 6,
        paddingVertical: 10,
        borderRadius: 20,
        backgroundColor: "rgba(255,255,255,0.12)",
    },
    tabButtonActive: {
        backgroundColor: "#ffffff",
    },
    tabButtonText: {
        fontSize: 12,
        color: "#bfcfff",
        fontWeight: "600",
    },
    tabButtonTextActive: {
        color: "#2148C0",
    },
    itemGrid: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 12,
        paddingBottom: 30,
    },
    itemCard: {
        width: "47%",
        backgroundColor: "#ffffff",
        borderRadius: 18,
        padding: 14,
        alignItems: "center",
    },
    itemIconWrap: {
        width: 56,
        height: 56,
        borderRadius: 16,
        backgroundColor: "#dce9ff",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 10,
    },
    itemName: {
        fontSize: 12,
        fontWeight: "600",
        color: "#153c91",
        marginBottom: 10,
        textAlign: "center",
    },
    equippedBadge: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        backgroundColor: "#2cb26a",
        borderRadius: 14,
        paddingVertical: 6,
        paddingHorizontal: 10,
    },
    equippedBadgeText: {
        color: "#ffffff",
        fontSize: 10,
        fontWeight: "600",
    },
    equipButton: {
        backgroundColor: "#2360e8",
        borderRadius: 14,
        paddingVertical: 7,
        paddingHorizontal: 16,
    },
    equipButtonText: {
        color: "#ffffff",
        fontSize: 11,
        fontWeight: "600",
    },
    buyButton: {
        flexDirection: "row",
        alignItems: "center",
        gap: 5,
        backgroundColor: "#fff3d6",
        borderRadius: 14,
        paddingVertical: 7,
        paddingHorizontal: 14,
    },
    buyButtonDisabled: {
        opacity: 0.5,
    },
    buyButtonText: {
        color: "#a3760a",
        fontSize: 12,
        fontWeight: "700",
    },
    emptyText: {
        color: "#bfcfff",
        fontSize: 13,
        width: "100%",
        textAlign: "center",
        marginTop: 20,
    },
});