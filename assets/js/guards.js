import {
    getCurrentUser,
    getCurrentProfile,
    getDashboardUrl,
    logoutCurrentSession,
    requireSupabase
} from "./supabase.js";

const RETURN_TO_KEY = "campusfind-return-to";

const studentPages = new Set([
    "dashboard.html",
    "report.html",
    "my-reports.html",
    "my-claims.html",
    "profile.html",
    "notifications.html"
]);

const sharedPages = new Set([
    "item-details.html",
    "browse.html",
    "notifications.html"
]);

function getCurrentPage() {
    return window.location.pathname
        .split("/")
        .pop();
}

export function saveReturnDestination() {
    const currentPage = getCurrentPage();

    if (
        !studentPages.has(currentPage) &&
        !sharedPages.has(currentPage)
    ) {
        return;
    }

    const destination =
        currentPage + window.location.search;

    sessionStorage.setItem(
        RETURN_TO_KEY,
        destination
    );
}

export function getSafeReturnDestination(profile) {
    const storedDestination =
        sessionStorage.getItem(RETURN_TO_KEY);

    sessionStorage.removeItem(RETURN_TO_KEY);

    if (profile?.role === "admin") {
        return "admin.html";
    }

    if (!storedDestination) {
        return getDashboardUrl(profile);
    }

    try {
        const url = new URL(
            storedDestination,
            window.location.origin
        );

        const page = url.pathname
            .split("/")
            .pop();

        const permitted =
            studentPages.has(page) ||
            sharedPages.has(page);

        if (
            url.origin !== window.location.origin ||
            !permitted ||
            url.pathname !== `/${page}`
        ) {
            return getDashboardUrl(profile);
        }

        return `${page}${url.search}`;
    } catch {
        return getDashboardUrl(profile);
    }
}

export async function requireAuth({
    allowedRoles = ["student", "admin"]
} = {}) {
    const user = await getCurrentUser();

    if (!user) {
        saveReturnDestination();

        window.location.replace(
            "login.html?reason=required"
        );

        return null;
    }

    const profile = await getCurrentProfile();

    if (!profile || profile.id !== user.id) {
        await logoutCurrentSession();

        window.location.replace(
            "login.html?reason=profile"
        );

        return null;
    }

    if (profile.account_status !== "active") {
        await logoutCurrentSession();

        window.location.replace(
            "login.html?reason=suspended"
        );

        return null;
    }

    if (!profile.email_verified) {
        await logoutCurrentSession();

        window.location.replace(
            "login.html?reason=unverified"
        );

        return null;
    }

    if (!allowedRoles.includes(profile.role)) {
        window.location.replace(
            getDashboardUrl(profile)
        );

        return null;
    }

    return {
        user,
        profile
    };
}

export function requireStudent() {
    return requireAuth({
        allowedRoles: ["student"]
    });
}

export function requireAdmin() {
    return requireAuth({
        allowedRoles: ["admin"]
    });
}

export async function redirectAuthenticatedUser() {
    const user = await getCurrentUser();

    if (!user) {
        return false;
    }

    const profile = await getCurrentProfile();

    if (
        !profile ||
        profile.id !== user.id ||
        profile.account_status !== "active" ||
        !profile.email_verified
    ) {
        await logoutCurrentSession();

        return false;
    }

    window.location.replace(
        getDashboardUrl(profile)
    );

    return true;
}

export function monitorProtectedSession() {
    const client = requireSupabase();

    const {
        data: { subscription }
    } = client.auth.onAuthStateChange(
        event => {
            if (event === "SIGNED_OUT") {
                window.location.replace(
                    "login.html"
                );
            }
        }
    );

    window.addEventListener(
        "pagehide",
        () => {
            subscription.unsubscribe();
        },
        { once: true }
    );

    window.addEventListener("pageshow", event => {
        if (event.persisted) {
            window.location.reload();
        }
    });
}