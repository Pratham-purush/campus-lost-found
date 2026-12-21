import { CONFIG } from "./config.js";

import {
    supabase,
    getCurrentProfile,
    logoutCurrentSession
} from "./supabase.js";

import {
    escapeHTML,
    formatDate,
    truncateText,
    showToast,
    isValidUUID
} from "./utils.js";

function getCurrentPage() {
    return window.location.pathname
        .split("/")
        .pop() || "index.html";
}

function getActiveClass(page) {
    return getCurrentPage() === page
        ? "active"
        : "";
}

export async function renderNavbar() {
    const container = document.getElementById(
        "navbar-container"
    );

    if (!container) {
        return;
    }

    let user = null;

let isAdmin = false;

if (supabase) {
    try {
        const {
            data: { session }
        } = await supabase.auth.getSession();

        if (session?.user) {
            const profile =
                await getCurrentProfile();

            if (
                profile &&
                profile.id === session.user.id &&
                profile.account_status === "active" &&
                profile.email_verified
            ) {
                user = session.user;

                isAdmin = profile.role === "admin";
            }
        }
    } catch {
        user = null;
        isAdmin = false;
    }
}
    const guestActions = `
        <a
            href="login.html"
            class="btn btn-light nav-login-btn">
            Login
        </a>

        <a
            href="register.html"
            class="btn btn-primary">
            Register
            <i class="bi bi-arrow-right ms-1"></i>
        </a>
    `;

   const authenticatedActions = `
    <a
        href="notifications.html"
        class="notification-button"
        aria-label="Notifications">

        <i class="bi bi-bell"></i>

        <span
            id="notification-count"
            class="notification-count d-none">
            0
        </span>

    </a>

    <div class="dropdown">

        <button
            type="button"
            class="btn btn-primary dropdown-toggle"
            data-bs-toggle="dropdown"
            aria-expanded="false">

            <i class="bi bi-person-circle me-1"></i>

            ${isAdmin ? "Administrator" : "Account"}

        </button>

        <ul class="dropdown-menu dropdown-menu-end">

            ${
                isAdmin
                    ? `
                        <li>
                            <a
                                class="dropdown-item"
                                href="admin.html">

                                <i class="bi bi-shield-lock me-2"></i>

                                Admin Dashboard

                            </a>
                        </li>
                    `
                    : `
                        <li>
                            <a
                                class="dropdown-item"
                                href="dashboard.html">

                                <i class="bi bi-grid me-2"></i>

                                Dashboard

                            </a>
                        </li>

                        <li>
                            <a
                                class="dropdown-item"
                                href="my-reports.html">

                                <i class="bi bi-file-text me-2"></i>

                                My Reports

                            </a>
                        </li>

                        <li>
                            <a
                                class="dropdown-item"
                                href="my-claims.html">

                                <i class="bi bi-patch-check me-2"></i>

                                My Claims

                            </a>
                        </li>

                        <li>
                            <a
                                class="dropdown-item"
                                href="profile.html">

                                <i class="bi bi-person me-2"></i>

                                My Profile

                            </a>
                        </li>
                    `
            }

            <li>
                <hr class="dropdown-divider">
            </li>

            <li>

                <button
                    type="button"
                    class="dropdown-item text-danger"
                    id="logout-button">

                    <i class="bi bi-box-arrow-right me-2"></i>

                    Logout

                </button>

            </li>

        </ul>

    </div>
`;

    container.innerHTML = `
        <nav class="navbar navbar-expand-lg site-navbar">
            <div class="container">

                <a
                    class="navbar-brand brand"
                    href="index.html">

                    <span class="brand-icon">
                        <i class="bi bi-search-heart"></i>
                    </span>

                    <span>
                        Campus<span class="brand-accent">Find</span>

                        <small class="brand-caption">
                            LOST & FOUND PORTAL
                        </small>
                    </span>
                </a>

                <button
                    class="navbar-toggler"
                    type="button"
                    data-bs-toggle="collapse"
                    data-bs-target="#mainNavbar"
                    aria-controls="mainNavbar"
                    aria-expanded="false"
                    aria-label="Toggle navigation">
                    <span class="navbar-toggler-icon"></span>
                </button>

                <div
                    class="collapse navbar-collapse"
                    id="mainNavbar">

                    <ul class="navbar-nav mx-auto">

                        <li class="nav-item">
                            <a
                                class="nav-link ${getActiveClass("index.html")}"
                                href="index.html">
                                Home
                            </a>
                        </li>

                        <li class="nav-item">
                            <a
                                class="nav-link ${getActiveClass("browse.html")}"
                                href="browse.html">
                                Browse Items
                            </a>
                        </li>

                        <li class="nav-item">
                            <a
                                class="nav-link"
                                href="report.html?type=lost">
                                Report Lost
                            </a>
                        </li>

                        <li class="nav-item">
                            <a
                                class="nav-link"
                                href="report.html?type=found">
                                Report Found
                            </a>
                        </li>

                    </ul>

                    <div class="navbar-actions">
                        ${
                            user
                                ? authenticatedActions
                                : guestActions
                        }
                    </div>

                </div>
            </div>
        </nav>
    `;

    const logoutButton = document.getElementById(
        "logout-button"
    );

    logoutButton?.addEventListener(
        "click",
        handleLogout
    );

    if (user) {
        await refreshNotificationCount(user.id);
    }
}

async function handleLogout() {
    const confirmed = window.confirm(
        "Are you sure you want to log out?"
    );

    if (!confirmed || !supabase) {
        return;
    }

    const button = document.getElementById(
        "logout-button"
    );

    if (button) {
        button.disabled = true;
    }

    try {
        await logoutCurrentSession();

        window.location.replace(
            "index.html"
        );

    } catch {
        showToast(
            "Unable to log out. Please try again.",
            "error"
        );

        if (button) {
            button.disabled = false;
        }
    }
}

export async function refreshNotificationCount(userId) {
    const badge = document.getElementById(
        "notification-count"
    );

    if (!badge || !supabase || !userId) {
        return;
    }

    try {
        const { count, error } = await supabase
            .from("notifications")
            .select("id", {
                count: "exact",
                head: true
            })
            .eq("user_id", userId)
            .eq("is_read", false);

        if (error || !count) {
            badge.classList.add("d-none");
            return;
        }

        badge.textContent = count > 99
            ? "99+"
            : String(count);

        badge.classList.remove("d-none");
    } catch {
        badge.classList.add("d-none");
    }
}

export function renderFooter() {
    const container = document.getElementById(
        "footer-container"
    );

    if (!container) {
        return;
    }

    const year = new Date().getFullYear();

    const contact = CONFIG.supportEmail
        ? `
            <a href="mailto:${escapeHTML(CONFIG.supportEmail)}">
                ${escapeHTML(CONFIG.supportEmail)}
            </a>
        `
        : `
            <a href="help.html">
                Contact campus support
            </a>
        `;

    container.innerHTML = `
        <footer class="site-footer">
            <div class="container">

                <div class="row g-5">

                    <div class="col-lg-5 col-md-6">
                        <a
                            href="index.html"
                            class="brand footer-brand">

                            <span class="brand-icon">
                                <i class="bi bi-search-heart"></i>
                            </span>

                            <span>CampusFind</span>
                        </a>

                        <p class="footer-description">
                            A centralized campus platform connecting
                            students who have lost belongings with
                            those who have found them.
                        </p>

                        <p class="footer-tagline">
                            Lost Something? Let's Help You Find It.
                        </p>
                    </div>

                    <div class="col-lg-2 col-md-6">
                        <h3>Explore</h3>

                        <ul class="footer-links">
                            <li>
                                <a href="index.html">Home</a>
                            </li>

                            <li>
                                <a href="browse.html">Browse Items</a>
                            </li>

                            <li>
                                <a href="report.html?type=lost">
                                    Report Lost
                                </a>
                            </li>

                            <li>
                                <a href="report.html?type=found">
                                    Report Found
                                </a>
                            </li>
                        </ul>
                    </div>

                    <div class="col-lg-2 col-md-6">
                        <h3>Resources</h3>

                        <ul class="footer-links">
                            <li>
                                <a href="help.html">
                                    Help & Support
                                </a>
                            </li>

                            <li>
                                <a href="privacy.html">
                                    Privacy Policy
                                </a>
                            </li>

                            <li>
                                <a href="terms.html">
                                    Terms & Conditions
                                </a>
                            </li>
                        </ul>
                    </div>

                    <div class="col-lg-3 col-md-6">
                        <h3>Get in touch</h3>

                        <p class="footer-description">
                            Need help recovering an item?
                            Contact your campus support team.
                        </p>

                        <div class="footer-contact">
                            <i class="bi bi-envelope"></i>
                            ${contact}
                        </div>
                    </div>

                </div>

                <div class="footer-bottom">
                    <span>
                        © ${year} Campus Lost & Found Portal.
                    </span>

                    <span>
                        Built for the campus community.
                    </span>
                </div>

            </div>
        </footer>
    `;
}

export function createItemCard(item) {
    if (!isValidUUID(item?.id)) {
        return "";
    }

    const isLost = item.type === "lost";

    const badgeClass = isLost
        ? "badge-lost"
        : "badge-found";

    const badgeText = isLost
        ? "Lost"
        : "Found";

    const badgeIcon = isLost
        ? "bi-search"
        : "bi-check-circle";

    return `
        <div class="col-xl-4 col-md-6">
            <article class="item-card h-100">

                <div class="item-image-wrapper">

                    <img
                        class="item-image"
                        src="assets/images/placeholder.svg"
                        alt="${escapeHTML(item.title)}"
                        data-item-id="${item.id}"
                        loading="lazy">

                    <span class="item-status ${badgeClass}">
                        <i class="bi ${badgeIcon}"></i>
                        ${badgeText}
                    </span>

                </div>

                <div class="item-card-content">

                    <span class="item-category">
                        ${escapeHTML(item.category)}
                    </span>

                    <h3 class="item-title">
                        ${escapeHTML(item.title)}
                    </h3>

                    <p class="item-description">
                        ${escapeHTML(
                            truncateText(item.description, 105)
                        )}
                    </p>

                    <div class="item-meta">
                        <span>
                            <i class="bi bi-geo-alt"></i>
                            ${escapeHTML(item.location)}
                        </span>

                        <span>
                            <i class="bi bi-calendar3"></i>
                            ${escapeHTML(
                                formatDate(item.created_at)
                            )}
                        </span>
                    </div>

                    <a
                        class="btn btn-outline-primary w-100 mt-4"
                        href="item-details.html?id=${item.id}">
                        View Details
                        <i class="bi bi-arrow-right ms-2"></i>
                    </a>

                </div>
            </article>
        </div>
    `;
}

export async function loadItemImages(items, container) {
    if (!supabase) {
        return;
    }

    const itemsWithImages = items.filter(
        item =>
            item.image_path &&
            isValidUUID(item.id)
    );

    await Promise.allSettled(
        itemsWithImages.map(async item => {
            const image = container.querySelector(
                `[data-item-id="${item.id}"]`
            );

            if (!image) {
                return;
            }

            const { data, error } = await supabase
                .storage
                .from("item-images")
                .createSignedUrl(item.image_path, 3600);

            if (error || !data?.signedUrl) {
                return;
            }

            image.addEventListener(
                "error",
                () => {
                    image.src =
                        "assets/images/placeholder.svg";
                },
                { once: true }
            );

            image.src = data.signedUrl;
        })
    );
}