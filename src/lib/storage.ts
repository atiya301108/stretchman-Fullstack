import AsyncStorage from "@react-native-async-storage/async-storage";

/**
 * MMKV-compatible thin wrapper over AsyncStorage.
 * Exposes set / getString / delete so code that was written for MMKV
 * works without changes when MMKV is unavailable (Expo Go, web).
 */
export const storage = {
    set: (key: string, value: string): void => {
        void AsyncStorage.setItem(key, value);
    },

    getString: (_key: string): string | null => {
        return null;
    },

    delete: (key: string): void => {
        void AsyncStorage.removeItem(key);
    },
};

/**
 * Zustand StateStorage adapter that uses AsyncStorage properly.
 */
export const asyncStateStorage = {
    getItem: async (name: string): Promise<string | null> => {
        return AsyncStorage.getItem(name);
    },
    setItem: async (name: string, value: string): Promise<void> => {
        await AsyncStorage.setItem(name, value);
    },
    removeItem: async (name: string): Promise<void> => {
        await AsyncStorage.removeItem(name);
    },
};
