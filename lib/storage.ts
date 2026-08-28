import AsyncStorage from "@react-native-async-storage/async-storage";

/**
 * Zustand StateStorage adapter backed by AsyncStorage.
 * Used by useAuthStore (store/useAuthStore.ts) for cross-session persistence.
 */
export const storage = {
    set: (key: string, value: string): void => {
        void AsyncStorage.setItem(key, value);
    },

    /** Returns null synchronously; the store uses asyncStateStorage instead. */
    getString: (_key: string): string | null => {
        return null;
    },

    delete: (key: string): void => {
        void AsyncStorage.removeItem(key);
    },
};

/**
 * Async StateStorage adapter for Zustand createJSONStorage().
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
