import { createClient } from
    "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm";

import { CONFIG } from "./config.js";

const SESSION_MODE_KEY = "campusfind-session-mode";

const AUTH_STORAGE_KEY = "campusfind-auth";

export const isConfigured = Boolean(
    CONFIG.supabaseUrl &&
    CONFIG.supabaseKey
);

export function getSessionMode() {
    try {
        const persistentMode = localStorage.getItem(
            SESSION_MODE_KEY
        );

        return persistentMode === "persistent"
            ? "persistent"
            : "session";
    } catch {
        return "session";
    }
}

export function setSessionMode(rememberMe) {
    if (rememberMe) {
        sessionStorage.removeItem(
            AUTH_STORAGE_KEY
        );

        localStorage.setItem(
            SESSION_MODE_KEY,
            "persistent"
        );

        return;
    }

    localStorage.removeItem(
        AUTH_STORAGE_KEY
    );

    localStorage.removeItem(
        SESSION_MODE_KEY
    );
}

function getAuthStorage() {
    return getSessionMode() === "persistent"
        ? localStorage
        : sessionStorage;
}

const authStorage = {
    getItem(key) {
        try {
            return getAuthStorage().getItem(key);
        } catch {
            return null;
        }
    },

    setItem(key, value) {
        getAuthStorage().setItem(key, value);
    },

    removeItem(key) {
        localStorage.removeItem(key);

        sessionStorage.removeItem(key);
    }
};

export const supabase = isConfigured
    ? createClient(
        CONFIG.supabaseUrl,
        CONFIG.supabaseKey,
        {
            auth: {
                storage: authStorage,

                storageKey: AUTH_STORAGE_KEY,

                persistSession: true,

                autoRefreshToken: true,

                detectSessionInUrl: true
            }
        }
    )
    : null;

export function requireSupabase() {
    if (!supabase) {
        throw new Error(
            "SUPABASE_NOT_CONFIGURED"
        );
    }

    return supabase;
}

export async function getCurrentUser() {
    const client = requireSupabase();

    const {
        data: { user },
        error
    } = await client.auth.getUser();

    if (error || !user) {
        return null;
    }

    return user;
}

export async function getCurrentProfile() {
    const client = requireSupabase();

    const user = await getCurrentUser();

    if (!user) {
        return null;
    }

    const { data, error } = await client
        .from("profiles")
        .select(`
            id,
            full_name,
            email,
            roll_number,
            department,
            academic_year,
            role,
            account_status,
            created_at
        `)
        .eq("id", user.id)
        .maybeSingle();

    if (error) {
        throw error;
    }

    return data;
}

export async function getCategories() {
    const client = requireSupabase();

    const { data, error } = await client
        .from("categories")
        .select(`
            id,
            name,
            description
        `)
        .order("name", {
            ascending: true
        });

    if (error) {
        throw error;
    }

    return data ?? [];
}