import {
    requireStudent,
    requireAdmin,
    monitorProtectedSession
} from "./guards.js";

import {
    renderNavbar,
    renderFooter
} from "./components.js";

import {
    requireSupabase
} from "./supabase.js";

import {
    formatNumber,
    getFriendlyError,
    renderErrorState
} from "./utils.js";

const dashboardRole =
    document.body.dataset.dashboardRole;

const loading = document.getElementById(
    "dashboard-loading"
);

const content = document.getElementById(
    "dashboard-content"
);

const statistics = document.getElementById(
    "dashboard-statistics"
);

function createStatisticCard({
    title,
    value,
    icon
}) {
    const column = document.createElement("div");

    column.className =
        "col-12 col-sm-6 col-lg-4";

    const card = document.createElement("article");

    card.className =
        "account-card account-stat h-100";

    const iconElement = document.createElement("i");

    iconElement.className = `bi ${icon}`;

    iconElement.setAttribute(
        "aria-hidden",
        "true"
    );

    const number = document.createElement(
        "strong"
    );

    number.textContent = formatNumber(value);

    const label = document.createElement("span");

    label.textContent = title;

    card.append(
        iconElement,
        number,
        label
    );

    column.appendChild(card);

    return column;
}

async function getStudentCount(
    table,
    userColumn,
    userId,
    applyFilter = null
) {
    const client = requireSupabase();

    let query = client
        .from(table)
        .select("id", {
            count: "exact",
            head: true
        })
        .eq(userColumn, userId);

    if (applyFilter) {
        query = applyFilter(query);
    }

    const { count, error } = await query;

    if (error) {
        throw error;
    }

    return count ?? 0;
}

async function loadStudentStatistics(userId) {
    const [
        totalReports,
        lostReports,
        foundReports,
        activeClaims,
        resolvedReports,
        unreadNotifications
    ] = await Promise.all([
        getStudentCount(
            "items",
            "user_id",
            userId
        ),

        getStudentCount(
            "items",
            "user_id",
            userId,
            query => query.eq("type", "lost")
        ),

        getStudentCount(
            "items",
            "user_id",
            userId,
            query => query.eq("type", "found")
        ),

        getStudentCount(
            "claims",
            "claimant_id",
            userId,
            query => query.in(
                "status",
                ["pending", "approved"]
            )
        ),

        getStudentCount(
            "items",
            "user_id",
            userId,
            query => query.eq(
                "resolution_status",
                "resolved"
            )
        ),

        getStudentCount(
            "notifications",
            "user_id",
            userId,
            query => query.eq(
                "is_read",
                false
            )
        )
    ]);

    return [
        {
            title: "Total Reports",
            value: totalReports,
            icon: "bi-clipboard-data"
        },

        {
            title: "Lost Reports",
            value: lostReports,
            icon: "bi-search"
        },

        {
            title: "Found Reports",
            value: foundReports,
            icon: "bi-box-seam"
        },

        {
            title: "Active Claims",
            value: activeClaims,
            icon: "bi-hourglass-split"
        },

        {
            title: "Resolved Reports",
            value: resolvedReports,
            icon: "bi-check-circle"
        },

        {
            title: "Unread Notifications",
            value: unreadNotifications,
            icon: "bi-bell"
        }
    ];
}

async function loadAdminStatistics() {
    const client = requireSupabase();

    const { data, error } = await client.rpc(
        "get_admin_stats"
    );

    if (error) {
        throw error;
    }

    if (!data) {
        throw new Error(
            "ADMIN_STATISTICS_UNAVAILABLE"
        );
    }

    return [
        {
            title: "Registered Students",
            value: data.total_students,
            icon: "bi-people"
        },

        {
            title: "Total Reports",
            value: data.total_reports,
            icon: "bi-clipboard-data"
        },

        {
            title: "Lost Reports",
            value: data.lost_reports,
            icon: "bi-search"
        },

        {
            title: "Found Reports",
            value: data.found_reports,
            icon: "bi-box-seam"
        },

        {
            title: "Pending Approvals",
            value: data.pending_reports,
            icon: "bi-hourglass-split"
        },

        {
            title: "Pending Claims",
            value: data.pending_claims,
            icon: "bi-patch-check"
        },

        {
            title: "Returned Items",
            value: data.returned_items,
            icon: "bi-check-circle"
        },

        {
            title: "Suspended Accounts",
            value: data.suspended_students,
            icon: "bi-person-lock"
        },

        {
            title: "Pending Item Tips",
            value: data.pending_tips,
            icon: "bi-chat-left-text"
        }
    ];
}

async function initializeDashboard() {
    renderFooter();

    try {
        const account = dashboardRole === "admin"
            ? await requireAdmin()
            : await requireStudent();

        if (!account) {
            return;
        }

        monitorProtectedSession();

        await renderNavbar();

        const { profile } = account;

        document.getElementById(
            "welcome-heading"
        ).textContent =
            `Welcome, ${profile.full_name}!`;

        document.getElementById(
            "account-description"
        ).textContent =
            `Signed in as ${profile.email}`;

        const cards = dashboardRole === "admin"
            ? await loadAdminStatistics()
            : await loadStudentStatistics(
                profile.id
            );

        statistics.replaceChildren();

        cards.forEach(card => {
            statistics.appendChild(
                createStatisticCard(card)
            );
        });

        loading.classList.add("d-none");

        content.classList.remove("d-none");

    } catch (error) {
        renderErrorState(
            loading,
            getFriendlyError(error),
            () => window.location.reload()
        );
    }
}

initializeDashboard();