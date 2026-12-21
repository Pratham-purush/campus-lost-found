import {
    getCategories
} from "./supabase.js";

import {
    renderNavbar,
    renderFooter,
    createItemCard,
    loadItemImages
} from "./components.js";

import {
    searchPublicItems,
    getPublicLocations,
    populateCategories
} from "./items.js";

import {
    formatNumber,
    renderEmptyState,
    renderErrorState,
    getFriendlyError
} from "./utils.js";

const byId = id => document.getElementById(id);

const grid = byId("items-grid");

const searchForm = byId("browse-search-form");

const searchInput = byId("search-input");

const typeFilter = byId("type-filter");

const categoryFilter = byId("category-filter");

const locationFilter = byId("location-filter");

const sortFilter = byId("sort-filter");

const resetButton = byId("reset-filters");

const resultsCount = byId("results-count");

const pagination = byId("pagination");

const PAGE_SIZE = 9;

let currentPage = 1;

let requestVersion = 0;

let debounceTimer = null;

function readURLParameters() {
    const params = new URLSearchParams(
        window.location.search
    );

    searchInput.value = (
        params.get("q") ?? ""
    ).slice(0, 120);

    const type = params.get("type");

    typeFilter.value = ["lost", "found"]
        .includes(type)
            ? type
            : "";

    const category = params.get("category");

    if (
        Array.from(categoryFilter.options)
            .some(option => option.value === category)
    ) {
        categoryFilter.value = category;
    }

    const location = params.get("location");

    if (
        Array.from(locationFilter.options)
            .some(option => option.value === location)
    ) {
        locationFilter.value = location;
    }

    sortFilter.value =
        params.get("sort") === "oldest"
            ? "oldest"
            : "newest";

    const page = Number(params.get("page"));

    currentPage =
        Number.isInteger(page) &&
        page >= 1 &&
        page <= 1000000
            ? page
            : 1;
}

function updateURL() {
    const url = new URL(window.location.href);

    const params = new URLSearchParams();

    if (searchInput.value.trim()) {
        params.set(
            "q",
            searchInput.value.trim()
        );
    }

    if (typeFilter.value) {
        params.set("type", typeFilter.value);
    }

    if (categoryFilter.value) {
        params.set(
            "category",
            categoryFilter.value
        );
    }

    if (locationFilter.value) {
        params.set(
            "location",
            locationFilter.value
        );
    }

    if (sortFilter.value !== "newest") {
        params.set("sort", sortFilter.value);
    }

    if (currentPage > 1) {
        params.set("page", currentPage);
    }

    url.search = params.toString();

    window.history.replaceState(
        null,
        "",
        url
    );
}

function renderSkeletonCards() {
    grid.setAttribute("aria-busy", "true");

    grid.innerHTML = Array.from(
        { length: 6 },
        () => `
            <div class="col-xl-4 col-md-6">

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

function createPaginationButton(
    label,
    page,
    {
        active = false,
        disabled = false
    } = {}
) {
    const button = document.createElement(
        "button"
    );

    button.type = "button";

    button.className = active
        ? "pagination-button active"
        : "pagination-button";

    button.textContent = label;

    button.disabled = disabled || active;

    if (active) {
        button.setAttribute(
            "aria-current",
            "page"
        );
    }

    button.addEventListener("click", () => {
        currentPage = page;

        loadItems();

        document.querySelector(
            ".results-heading"
        ).scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    });

    return button;
}

function renderPagination(total) {
    pagination.replaceChildren();

    const totalPages = Math.ceil(
        total / PAGE_SIZE
    );

    if (totalPages <= 1) {
        return;
    }

    pagination.appendChild(
        createPaginationButton(
            "Previous",
            currentPage - 1,
            {
                disabled: currentPage === 1
            }
        )
    );

    const start = Math.max(
        1,
        Math.min(
            currentPage - 2,
            totalPages - 4
        )
    );

    const end = Math.min(
        totalPages,
        start + 4
    );

    for (let page = start; page <= end; page++) {
        pagination.appendChild(
            createPaginationButton(
                String(page),
                page,
                {
                    active: page === currentPage
                }
            )
        );
    }

    pagination.appendChild(
        createPaginationButton(
            "Next",
            currentPage + 1,
            {
                disabled: currentPage === totalPages
            }
        )
    );
}

async function loadItems() {
    const version = ++requestVersion;

    updateURL();

    renderSkeletonCards();

    resultsCount.textContent =
        "Loading reports...";

    pagination.replaceChildren();

    try {
        const result = await searchPublicItems({
            query: searchInput.value,

            type: typeFilter.value,

            category: categoryFilter.value,

            location: locationFilter.value,

            sort: sortFilter.value,

            page: currentPage,

            pageSize: PAGE_SIZE
        });

        if (version !== requestVersion) {
            return;
        }

        const {
            items,
            total
        } = result;

        const totalPages = Math.max(
            1,
            Math.ceil(total / PAGE_SIZE)
        );

        if (currentPage > totalPages) {
            currentPage = totalPages;

            return loadItems();
        }

        if (!items.length) {
            resultsCount.textContent =
                "0 reports found";

            renderEmptyState(grid, {
                icon: "bi-search",

                title: "No matching items found",

                message:
                    "Try a different search term or reset your filters."
            });

            return;
        }

        const first =
            (currentPage - 1) * PAGE_SIZE + 1;

        const last =
            first + items.length - 1;

        resultsCount.textContent =
            `Showing ${formatNumber(first)}–` +
            `${formatNumber(last)} of ` +
            `${formatNumber(total)} reports`;

        grid.innerHTML = items
            .map(createItemCard)
            .join("");

        renderPagination(total);

        await loadItemImages(items, grid);

    } catch (error) {
        if (version !== requestVersion) {
            return;
        }

        resultsCount.textContent =
            "Unable to retrieve reports";

        renderErrorState(
            grid,
            getFriendlyError(error),
            loadItems
        );

    } finally {
        if (version === requestVersion) {
            grid.setAttribute(
                "aria-busy",
                "false"
            );
        }
    }
}

function resetFilters() {
    clearTimeout(debounceTimer);

    searchInput.value = "";

    typeFilter.value = "";

    categoryFilter.value = "";

    locationFilter.value = "";

    sortFilter.value = "newest";

    currentPage = 1;

    loadItems();
}

function initializeEvents() {
    searchForm.addEventListener(
        "submit",
        event => {
            event.preventDefault();

            clearTimeout(debounceTimer);

            currentPage = 1;

            loadItems();
        }
    );

    searchInput.addEventListener(
        "input",
        () => {
            clearTimeout(debounceTimer);

            debounceTimer = setTimeout(
                () => {
                    currentPage = 1;

                    loadItems();
                },
                400
            );
        }
    );

    [
        typeFilter,
        categoryFilter,
        locationFilter,
        sortFilter
    ].forEach(filter => {
        filter.addEventListener(
            "change",
            () => {
                clearTimeout(debounceTimer);

                currentPage = 1;

                loadItems();
            }
        );
    });

    resetButton.addEventListener(
        "click",
        resetFilters
    );
}

async function initializeBrowsePage() {
    renderFooter();

    renderNavbar();

    renderSkeletonCards();

    try {
        const [
            categories,
            locations
        ] = await Promise.all([
            getCategories(),
            getPublicLocations()
        ]);

        populateCategories(
            categoryFilter,
            categories,
            "All Categories"
        );

        locationFilter.replaceChildren();

        locationFilter.add(
            new Option("All Locations", "")
        );

        locations.forEach(location => {
            locationFilter.add(
                new Option(location, location)
            );
        });

        readURLParameters();

        initializeEvents();

        await loadItems();

    } catch (error) {
        resultsCount.textContent =
            "Unable to initialize item browsing.";

        renderErrorState(
            grid,
            getFriendlyError(error),
            () => window.location.reload()
        );
    }
}

initializeBrowsePage();