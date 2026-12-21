import {
    renderNavbar,
    renderFooter
} from "./components.js";

import {
    getCurrentUser,
    getCurrentProfile
} from "./supabase.js";

import {
    saveReturnDestination
} from "./guards.js";

import {
    getPublicItem,
    isMyItem,
    getResolutionLabel
} from "./items.js";

import {
    getItemImageUrl
} from "./storage.js";

import {
    getQueryParameter,
    isValidUUID,
    formatDate,
    renderEmptyState,
    renderErrorState,
    getFriendlyError
} from "./utils.js";

const byId = id => document.getElementById(id);

const loading = byId("details-loading");

const content = byId("details-content");

const actions = byId("details-actions");

const itemId = getQueryParameter("id");

function renderItemDetails(item) {
    const isLost = item.type === "lost";

    document.title =
        `${item.title} | CampusFind`;

    byId("details-title").textContent =
        item.title;

    byId("details-category").textContent =
        item.category;

    byId("details-type").className =
        `item-status ${
            isLost ? "badge-lost" : "badge-found"
        }`;

    byId("details-type").textContent =
        isLost ? "Lost Item" : "Found Item";

    byId("details-location-label").textContent =
        isLost
            ? "Last Seen At"
            : "Found At";

    byId("details-location").textContent =
        item.location;

    byId("details-incident-date").textContent =
        formatDate(item.incident_date);

    byId("details-reported-date").textContent =
        formatDate(item.created_at);

    byId("details-status").textContent =
        getResolutionLabel(
            item.resolution_status
        );

    byId("details-description").textContent =
        item.description;
}

async function renderItemImage(item) {
    const image = byId("details-image");

    image.alt = item.title;

    image.addEventListener(
        "error",
        () => {
            image.src =
                "assets/images/placeholder.svg";
        },
        { once: true }
    );

    image.src = await getItemImageUrl(
        item.image_path
    );
}

function showActionMessage(
    message,
    type = "info"
) {
    const notice = document.createElement("div");

    notice.className =
        `alert alert-${type} mb-0`;

    notice.textContent = message;

    actions.replaceChildren(notice);
}

async function renderRecoveryActions(item) {
    actions.replaceChildren();

    if (item.resolution_status === "under_review") {
        showActionMessage(
            "Ownership verification is currently in progress. New claims are temporarily unavailable.",
            "warning"
        );

        return;
    }

    const user = await getCurrentUser();

    if (!user) {
        const loginButton = document.createElement(
            "a"
        );

        loginButton.href = "login.html";

        loginButton.className =
            "btn btn-primary btn-lg w-100";

        loginButton.textContent =
            item.type === "found"
                ? "Sign In to Claim This Item"
                : "Sign In to Provide Information";

        loginButton.addEventListener(
            "click",
            saveReturnDestination
        );

        actions.appendChild(loginButton);

        return;
    }

    const profile = await getCurrentProfile();

    if (
        !profile ||
        profile.account_status !== "active" ||
        !profile.email_verified
    ) {
        showActionMessage(
            "An active, verified student account is required for recovery actions.",
            "warning"
        );

        return;
    }

    if (profile.role === "admin") {
        const adminLink = document.createElement(
            "a"
        );

        adminLink.href = "admin.html";

        adminLink.className =
            "btn btn-primary w-100";

        adminLink.textContent =
            "Open Administrator Dashboard";

        actions.appendChild(adminLink);

        return;
    }

    const owner = await isMyItem(item.id);

    if (owner) {
        showActionMessage(
            "You submitted this report. You cannot claim your own item.",
            "info"
        );

        return;
    }

    // Stage 6 will replace this message with the
    // ownership claim or lost-item tip submission form.

    showActionMessage(
        item.type === "found"
            ? "This found item is open for ownership verification. The claim submission interface will be added in Stage 6."
            : "Information about this lost item will be shared through the administrator-reviewed submission process in Stage 6.",
        "info"
    );
}

async function initializeItemDetails() {
    renderFooter();

    renderNavbar();

    if (!isValidUUID(itemId)) {
        renderEmptyState(
            loading,
            {
                icon: "bi-exclamation-circle",

                title: "Invalid item reference",

                message:
                    "Please open an item from the Browse Items page."
            }
        );

        return;
    }

    try {
        const item = await getPublicItem(itemId);

        if (!item) {
            renderEmptyState(
                loading,
                {
                    icon: "bi-inbox",

                    title: "Item unavailable",

                    message:
                        "This report may be pending approval, resolved, removed or no longer publicly available."
                }
            );

            return;
        }

        renderItemDetails(item);

        loading.classList.add("d-none");

        content.classList.remove("d-none");

        await Promise.all([
            renderItemImage(item),

            renderRecoveryActions(item)
                .catch(() => {
                    showActionMessage(
                        "Recovery options could not be loaded. Please refresh the page.",
                        "warning"
                    );
                })
        ]);

    } catch (error) {
        content.classList.add("d-none");

        loading.classList.remove("d-none");

        renderErrorState(
            loading,
            getFriendlyError(error),
            () => window.location.reload()
        );
    }
}

initializeItemDetails();