import {
    supabase,
    isConfigured
} from "./supabase.js";

import {
    renderNavbar,
    renderFooter,
    createItemCard,
    loadItemImages
} from "./components.js";

import {
    formatNumber,
    renderEmptyState,
    renderErrorState,
    getFriendlyError
} from "./utils.js";

const elements = {
    searchForm: document.getElementById(
        "hero-search-form"
    ),

    searchInput: document.getElementById(
        "hero-search-input"
    ),

    recentItems: document.getElementById(
        "recent-items-container"
    ),

    statsPanel: document.getElementById(
        "stats-panel"
    ),

    statsMessage: document.getElementById(
        "stats-message"
    ),

    totalItems: document.getElementById(
        "stat-total"
    ),

    returnedItems: document.getElementById(
        "stat-returned"
    ),

    activeReports: document.getElementById(
        "stat-active"
    ),

    registeredStudents: document.getElementById(
        "stat-students"
    )
};

function initializeSearch() {
    elements.searchForm.addEventListener(
        "submit",
        event => {
            event.preventDefault();

            const query =
                elements.searchInput.value.trim();

            const destination = new URL(
                "browse.html",
                window.location.href
            );

            if (query) {
                destination.searchParams.set(
                    "q",
                    query.slice(0, 120)
                );
            }

            window.location.assign(
                destination.toString()
            );
        }
    );
}

function renderSkeletonCards(count = 6) {
    elements.recentItems.setAttribute(
        "aria-busy",
        "true"
    );

    elements.recentItems.innerHTML = Array.from(
        { length: count },
        () => `
            <div
                class="col-xl-4 col-md-6"
                aria-hidden="true">

                <div class="skeleton-card">

                    <div class="skeleton skeleton-image">
                    </div>

                    <div class="skeleton-content">

                        <div class="skeleton skeleton-line short">
                        </div>

                        <div class="skeleton skeleton-line medium">
                        </div>

                        <div class="skeleton skeleton-line">
                        </div>

                        <div class="skeleton skeleton-line">
                        </div>

                    </div>

                </div>
            </div>
        `
    ).join("");
}

function showStatisticsUnavailable(message) {
    elements.totalItems.textContent = "—";

    elements.returnedItems.textContent = "—";

    elements.activeReports.textContent = "—";

    elements.registeredStudents.textContent = "—";

    elements.statsMessage.textContent = message;

    elements.statsMessage.classList.remove(
        "d-none"
    );

    elements.statsPanel.setAttribute(
        "aria-busy",
        "false"
    );
}

function animateCounter(element, targetValue) {
    const target = Number(targetValue);

    if (!Number.isSafeInteger(target) || target < 0) {
        element.textContent = "—";
        return;
    }

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    if (reducedMotion || target === 0) {
        element.textContent = formatNumber(target);
        return;
    }

    const duration = 850;

    const startTime = performance.now();

    function updateCounter(currentTime) {
        const elapsedTime = currentTime - startTime;

        const progress = Math.min(
            elapsedTime / duration,
            1
        );

        const easedProgress =
            1 - Math.pow(1 - progress, 3);

        const currentValue = Math.floor(
            target * easedProgress
        );

        element.textContent = formatNumber(
            currentValue
        );

        if (progress < 1) {
            requestAnimationFrame(updateCounter);
            return;
        }

        element.textContent = formatNumber(target);
    }

    requestAnimationFrame(updateCounter);
}

async function loadStatistics() {
    elements.statsPanel.setAttribute(
        "aria-busy",
        "true"
    );

    elements.statsMessage.classList.add(
        "d-none"
    );

    if (!isConfigured) {
        showStatisticsUnavailable(
            "Statistics will be available after database configuration."
        );

        return;
    }

    try {
        const { data, error } = await supabase.rpc(
            "get_public_stats"
        );

        if (error) {
            throw error;
        }

        const stats = Array.isArray(data)
            ? data[0]
            : data;

        if (!stats) {
            throw new Error(
                "NO_STATISTICS_RETURNED"
            );
        }

        animateCounter(
            elements.totalItems,
            stats.total_items
        );

        animateCounter(
            elements.returnedItems,
            stats.returned_items
        );

        animateCounter(
            elements.activeReports,
            stats.active_reports
        );

        animateCounter(
            elements.registeredStudents,
            stats.registered_students
        );
    } catch {
        showStatisticsUnavailable(
            "Statistics are temporarily unavailable."
        );
    } finally {
        elements.statsPanel.setAttribute(
            "aria-busy",
            "false"
        );
    }
}

async function loadRecentItems() {
    renderSkeletonCards();

    if (!isConfigured) {
        renderEmptyState(
            elements.recentItems,
            {
                icon: "bi-database",
                title: "Database configuration required",
                message:
                    "Recent reports will appear once the Supabase connection is configured."
            }
        );

        elements.recentItems.setAttribute(
            "aria-busy",
            "false"
        );

        return;
    }

    try {
        const { data: items, error } = await supabase
            .from("public_items")
            .select(`
                id,
                title,
                description,
                category,
                type,
                location,
                incident_date,
                image_path,
                created_at
            `)
            .order("created_at", {
                ascending: false
            })
            .limit(6);

        if (error) {
            throw error;
        }

        if (!items || items.length === 0) {
            renderEmptyState(
                elements.recentItems,
                {
                    icon: "bi-inbox",
                    title: "No published reports yet",
                    message:
                        "Approved lost and found reports will appear here."
                }
            );

            return;
        }

        elements.recentItems.innerHTML = items
            .map(createItemCard)
            .join("");

        await loadItemImages(
            items,
            elements.recentItems
        );
    } catch (error) {
        renderErrorState(
            elements.recentItems,
            getFriendlyError(error),
            loadRecentItems
        );
    } finally {
        elements.recentItems.setAttribute(
            "aria-busy",
            "false"
        );
    }
}

async function initializeHomepage() {
    renderFooter();

    initializeSearch();

    await Promise.allSettled([
        renderNavbar(),
        loadStatistics(),
        loadRecentItems()
    ]);
}

initializeHomepage();