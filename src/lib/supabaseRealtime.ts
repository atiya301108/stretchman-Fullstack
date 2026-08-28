import { createClient, SupabaseClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";

let client: SupabaseClient | null = null;

/**
 * Returns a lazily-created Supabase client configured for Realtime only.
 * If SUPABASE_URL or SUPABASE_ANON_KEY are not set, the client is still
 * created (with empty strings) so imports never throw at module load time.
 */
export function getSupabaseRealtimeClient(): SupabaseClient {
    if (!client) {
        client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
            realtime: {
                params: {
                    eventsPerSecond: 10,
                },
            },
            auth: {
                persistSession: false,
                autoRefreshToken: false,
            },
        });
    }
    return client;
}

/**
 * Authenticate the realtime connection with a short-lived token minted by
 * the backend.  Must be called before subscribing to channels.
 */
export async function authenticateRealtime(token: string): Promise<void> {
    const supabase = getSupabaseRealtimeClient();
    await supabase.realtime.setAuth(token);
}
