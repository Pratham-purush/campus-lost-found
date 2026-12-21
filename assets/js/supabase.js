import { createClient } from
    "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm";

import { CONFIG } from "./config.js";

export const isConfigured = Boolean(
    CONFIG.supabaseUrl &&
    CONFIG.supabaseKey
);

export const supabase = isConfigured
    ? createClient(
        CONFIG.supabaseUrl,
        CONFIG.supabaseKey,
        {
            auth: {
                persistSession: true,
                autoRefreshToken: true,
                detectSessionInUrl: true
            }
        }
    )
    : null;

export function requireSupabase() {
    if (!supabase) {
        throw new Error("SUPABASE_NOT_CONFIGURED");
    }

    return supabase;
}