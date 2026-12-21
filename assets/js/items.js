import {
    requireSupabase
} from "./supabase.js";

import {
    isValidUUID
} from "./utils.js";

/* =========================================
   SUBMIT AN ITEM REPORT
========================================= */

export async function submitItemReport(report) {
    const client = requireSupabase();

    const { data, error } = await client.rpc(
        "submit_item",
        {
            p_title: report.title,

            p_description: report.description,

            p_category: report.category,

            p_type: report.type,

            p_location: report.location,

            p_incident_date: report.incidentDate,

            p_image_path: report.imagePath ?? null,

            p_private_details:
                report.privateDetails || null,

            p_contact_preference:
                report.contactPreference
        }
    );

    if (error) {
        throw error;
    }

    if (!isValidUUID(data)) {
        throw new Error(
            "REPORT_SUBMISSION_FAILED"
        );
    }

    return data;
}

/* =========================================
   SEARCH PUBLIC ITEMS
========================================= */

export async function searchPublicItems({
    query = "",
    type = "",
    category = "",
    location = "",
    sort = "newest",
    page = 1,
    pageSize = 9
} = {}) {
    const client = requireSupabase();

    const { data, error } = await client.rpc(
        "search_public_items",
        {
            p_query: query.trim() || null,

            p_type: type || null,

            p_category: category || null,

            p_location: location || null,

            p_sort: sort,

            p_page: page,

            p_page_size: pageSize
        }
    );

    if (error) {
        throw error;
    }

    if (!data || !Array.isArray(data.items)) {
        throw new Error(
            "INVALID_SEARCH_RESPONSE"
        );
    }

    return {
        items: data.items,

        total: Number(data.total) || 0,

        page: Number(data.page) || 1,

        pageSize: Number(data.page_size) || pageSize
    };
}

/* =========================================
   GET AVAILABLE LOCATIONS
========================================= */

export async function getPublicLocations() {
    const client = requireSupabase();

    const { data, error } = await client.rpc(
        "get_public_locations"
    );

    if (error) {
        throw error;
    }

    return (data ?? [])
        .map(item => item.location)
        .filter(Boolean);
}

/* =========================================
   GET PUBLIC ITEM DETAILS
========================================= */

export async function getPublicItem(itemId) {
    if (!isValidUUID(itemId)) {
        throw new Error("INVALID_ITEM_ID");
    }

    const client = requireSupabase();

    const { data, error } = await client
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
            approval_status,
            resolution_status,
            created_at,
            updated_at
        `)
        .eq("id", itemId)
        .maybeSingle();

    if (error) {
        throw error;
    }

    return data;
}

/* =========================================
   ITEM OWNERSHIP CHECK
========================================= */

export async function isMyItem(itemId) {
    if (!isValidUUID(itemId)) {
        return false;
    }

    const client = requireSupabase();

    const { data, error } = await client.rpc(
        "is_my_item",
        {
            p_item_id: itemId
        }
    );

    if (error) {
        throw error;
    }

    return data === true;
}

/* =========================================
   POPULATE CATEGORY SELECT
========================================= */

export function populateCategories(
    select,
    categories,
    placeholder = "Select category"
) {
    if (!select) {
        return;
    }

    select.replaceChildren();

    select.add(
        new Option(placeholder, "")
    );

    categories.forEach(category => {
        select.add(
            new Option(
                category.name,
                category.name
            )
        );
    });
}

/* =========================================
   GET CURRENT LOCAL DATE
========================================= */

export function getTodayDate() {
    const date = new Date();

    const year = date.getFullYear();

    const month = String(
        date.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
        date.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

/* =========================================
   RESOLUTION STATUS LABEL
========================================= */

export function getResolutionLabel(status) {
    const labels = {
        open: "Open",
        under_review: "Under Review",
        resolved: "Resolved",
        closed: "Closed"
    };

    return labels[status] ?? "Unavailable";
}