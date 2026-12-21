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
        return localStorage.getItem(
            SESSION_MODE_KEY
        ) === "persistent"
            ? "persistent"
            : "session";
    } catch {
        return "session";
    }
}

export function setSessionMode(rememberMe) {
    const mode = rememberMe
        ? "persistent"
        : "session";

    if (getSessionMode() === mode) {
        return;
    }

    localStorage.removeItem(AUTH_STORAGE_KEY);

    sessionStorage.removeItem(AUTH_STORAGE_KEY);

    if (rememberMe) {
        localStorage.setItem(
            SESSION_MODE_KEY,
            "persistent"
        );
    } else {
        localStorage.removeItem(
            SESSION_MODE_KEY
        );
    }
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

                detectSessionInUrl: false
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

    const { data: sessionData, error: sessionError } =
        await client.auth.getSession();

    if (sessionError) {
        throw sessionError;
    }

    if (!sessionData.session) {
        return null;
    }

    const {
        data: { user },
        error
    } = await client.auth.getUser();

    if (error) {
        if (
            error.status === 401 ||
            error.status === 403
        ) {
            return null;
        }

        throw error;
    }

    return user ?? null;
}

export async function getCurrentProfile() {
    const client = requireSupabase();

    const { data, error } = await client
        .rpc("get_my_account")
        .maybeSingle();

    if (error) {
        throw error;
    }

    return data ?? null;
}

export async function getRegistrationSettings() {
    const client = requireSupabase();

    const { data, error } = await client.rpc(
        "get_registration_settings"
    );

    if (error) {
        throw error;
    }

    if (!data?.college_email_domain) {
        throw new Error(
            "REGISTRATION_NOT_CONFIGURED"
        );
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

export async function logoutCurrentSession() {
    const client = requireSupabase();

    const { error } = await client.auth.signOut({
        scope: "local"
    });

    if (error) {
        throw error;
    }

    sessionStorage.removeItem(
        "campusfind-return-to"
    );
}

export function getDashboardUrl(profile) {
    return profile?.role === "admin"
        ? "admin.html"
        : "dashboard.html";
}