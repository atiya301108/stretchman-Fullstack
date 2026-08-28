import { supabase } from "../config/supabase";
import { AppError } from "../middleware/errorHandler";
import type {
    AvatarCategory,
    AvatarItem,
    AvatarItemRow,
    AvatarShopResponse,
    UserAvatarRow,
} from "../types";
import { toAvatarItem, toUserAvatarState } from "../types";

const DEFAULT_UNLOCKED_ITEMS = ["hat_default", "shirt_default"];

function categoryToColumn(category: AvatarCategory): "equipped_hat" | "equipped_shirt" | "equipped_accessory" {
    switch (category) {
        case "hat":
            return "equipped_hat";
        case "shirt":
            return "equipped_shirt";
        case "accessory":
            return "equipped_accessory";
    }
}

async function getCatalog(): Promise<AvatarItem[]> {
    const { data, error } = await supabase
        .from("avatar_items")
        .select("*")
        .order("category", { ascending: true })
        .order("price_coins", { ascending: true });

    if (error) {
        throw new AppError("ไม่สามารถดึงข้อมูลร้านค้าได้ กรุณาลองใหม่อีกครั้ง", 500);
    }

    return (data as AvatarItemRow[]).map(toAvatarItem);
}

/**
 * Fetches the user's avatar row, lazily creating one with the
 * default hat/shirt equipped if this is their first visit to
 * the shop (registration does not pre-create this row).
 */
async function getOrCreateUserAvatarRow(userId: string): Promise<UserAvatarRow> {
    const { data: existing, error: fetchError } = await supabase
        .from("user_avatars")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();

    if (fetchError) {
        throw new AppError("ไม่สามารถดึงข้อมูลอวาตาร์ได้ กรุณาลองใหม่อีกครั้ง", 500);
    }

    if (existing) {
        return existing as UserAvatarRow;
    }

    const { data: created, error: insertError } = await supabase
        .from("user_avatars")
        .insert({
            user_id: userId,
            equipped_hat: "hat_default",
            equipped_shirt: "shirt_default",
            equipped_accessory: null,
            unlocked_items: DEFAULT_UNLOCKED_ITEMS,
        })
        .select("*")
        .single();

    if (insertError || !created) {
        throw new AppError("ไม่สามารถสร้างข้อมูลอวาตาร์เริ่มต้นได้", 500);
    }

    return created as UserAvatarRow;
}

async function getUserCoins(userId: string): Promise<number> {
    const { data, error } = await supabase
        .from("users")
        .select("coins")
        .eq("id", userId)
        .maybeSingle();

    if (error || !data) {
        throw new AppError("ไม่พบข้อมูลผู้ใช้", 404);
    }

    return (data as { coins: number }).coins;
}

export async function getShop(userId: string): Promise<AvatarShopResponse> {
    const [catalog, avatarRow, coins] = await Promise.all([
        getCatalog(),
        getOrCreateUserAvatarRow(userId),
        getUserCoins(userId),
    ]);

    return {
        catalog,
        avatar: toUserAvatarState(avatarRow),
        coins,
    };
}

export async function buyItem(userId: string, itemId: string): Promise<AvatarShopResponse> {
    const { data: itemData, error: itemError } = await supabase
        .from("avatar_items")
        .select("*")
        .eq("id", itemId)
        .maybeSingle();

    if (itemError || !itemData) {
        throw new AppError("ไม่พบไอเทมนี้ในร้านค้า", 404);
    }

    const item = toAvatarItem(itemData as AvatarItemRow);
    const avatarRow = await getOrCreateUserAvatarRow(userId);
    const unlockedItems = avatarRow.unlocked_items ?? [];

    if (unlockedItems.includes(item.id)) {
        throw new AppError("คุณมีไอเทมนี้อยู่แล้ว", 400);
    }

    const coins = await getUserCoins(userId);
    if (coins < item.priceCoins) {
        throw new AppError("เหรียญไม่เพียงพอสำหรับซื้อไอเทมนี้", 400);
    }

    const { error: coinsError } = await supabase
        .from("users")
        .update({ coins: coins - item.priceCoins })
        .eq("id", userId);

    if (coinsError) {
        throw new AppError("ไม่สามารถหักเหรียญได้ กรุณาลองใหม่อีกครั้ง", 500);
    }

    const equippedColumn = categoryToColumn(item.category);
    const updatedUnlockedItems = [...unlockedItems, item.id];

    const { data: updatedAvatar, error: avatarUpdateError } = await supabase
        .from("user_avatars")
        .update({
            unlocked_items: updatedUnlockedItems,
            [equippedColumn]: item.id, // auto-equip on purchase
        })
        .eq("user_id", userId)
        .select("*")
        .single();

    if (avatarUpdateError || !updatedAvatar) {
        throw new AppError("ซื้อไอเทมสำเร็จ แต่ไม่สามารถอัปเดตอวาตาร์ได้ กรุณาลองใหม่อีกครั้ง", 500);
    }

    const catalog = await getCatalog();

    return {
        catalog,
        avatar: toUserAvatarState(updatedAvatar as UserAvatarRow),
        coins: coins - item.priceCoins,
    };
}

export async function equipItem(userId: string, itemId: string): Promise<AvatarShopResponse> {
    const { data: itemData, error: itemError } = await supabase
        .from("avatar_items")
        .select("*")
        .eq("id", itemId)
        .maybeSingle();

    if (itemError || !itemData) {
        throw new AppError("ไม่พบไอเทมนี้ในร้านค้า", 404);
    }

    const item = toAvatarItem(itemData as AvatarItemRow);
    const avatarRow = await getOrCreateUserAvatarRow(userId);
    const unlockedItems = avatarRow.unlocked_items ?? [];

    if (!unlockedItems.includes(item.id)) {
        throw new AppError("คุณยังไม่ได้ปลดล็อกไอเทมนี้ กรุณาซื้อก่อน", 400);
    }

    const equippedColumn = categoryToColumn(item.category);

    const { data: updatedAvatar, error: updateError } = await supabase
        .from("user_avatars")
        .update({ [equippedColumn]: item.id })
        .eq("user_id", userId)
        .select("*")
        .single();

    if (updateError || !updatedAvatar) {
        throw new AppError("ไม่สามารถสวมใส่ไอเทมนี้ได้ กรุณาลองใหม่อีกครั้ง", 500);
    }

    const [catalog, coins] = await Promise.all([getCatalog(), getUserCoins(userId)]);

    return {
        catalog,
        avatar: toUserAvatarState(updatedAvatar as UserAvatarRow),
        coins,
    };
}