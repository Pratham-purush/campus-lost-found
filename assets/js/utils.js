/* =====================================================
   CAMPUS LOST & FOUND PORTAL
   SHARED UTILITY FUNCTIONS
===================================================== */


/* =====================================================
   1. ESCAPE HTML
===================================================== */

export function escapeHTML(value) {
    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}


/* =====================================================
   2. FORMAT DATE
===================================================== */

export function formatDate(value) {
    if (!value) {
        return "Not available";
    }

    const date = /^\d{4}-\d{2}-\d{2}$/.test(value)
        ? new Date(`${value}T00:00:00`)
        : new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Not available";
    }

    return new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    }).format(date);
}


/* =====================================================
   3. FORMAT DATE AND TIME
===================================================== */

export function formatDateTime(value) {
    if (!value) {
        return "Not available";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Not available";
    }

    return new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    }).format(date);
}


/* =====================================================
   4. FORMAT NUMBERS
===================================================== */

export function formatNumber(value) {
    return new Intl.NumberFormat("en-IN").format(
        Number(value) || 0
    );
}


/* =====================================================
   5. TRUNCATE LONG TEXT
===================================================== */

export function truncateText(text, length = 100) {
    const value = String(text ?? "");

    if (value.length <= length) {
        return value;
    }

    return `${value.slice(0, length).trim()}…`;
}


/* =====================================================
   6. VALIDATE UUID
===================================================== */

export function isValidUUID(value) {
    const pattern =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    return pattern.test(value ?? "");
}


/* =====================================================
   7. GET URL QUERY PARAMETER
===================================================== */

export function getQueryParameter(name) {
    const parameters = new URLSearchParams(
        window.location.search
    );

    return parameters.get(name);
}


/* =====================================================
   8. BUTTON LOADING STATE
===================================================== */

export function setButtonLoading(
    button,
    loading,
    message = "Please wait..."
) {
    if (!button) {
        return;
    }

    if (loading) {
        if (!button.dataset.originalHtml) {
            button.dataset.originalHtml =
                button.innerHTML;
        }

        button.disabled = true;

        button.setAttribute(
            "aria-busy",
            "true"
        );

        const spinner = document.createElement(
            "span"
        );

        spinner.className =
            "spinner-border spinner-border-sm me-2";

        spinner.setAttribute(
            "aria-hidden",
            "true"
        );

        button.replaceChildren(
            spinner,
            document.createTextNode(message)
        );

        return;
    }

    button.disabled = false;

    button.removeAttribute("aria-busy");

    if (button.dataset.originalHtml) {
        button.innerHTML =
            button.dataset.originalHtml;

        delete button.dataset.originalHtml;
    }
}


/* =====================================================
   9. TOAST NOTIFICATIONS
===================================================== */

export function showToast(message, type = "success") {
    let container = document.getElementById(
        "toast-container"
    );

    if (!container) {
        container = document.createElement("div");

        container.id = "toast-container";

        container.className =
            "toast-container position-fixed bottom-0 end-0 p-3";

        container.setAttribute(
            "aria-live",
            "polite"
        );

        document.body.appendChild(container);
    }

    const variants = {
        success: "success",
        error: "danger",
        danger: "danger",
        warning: "warning",
        info: "primary"
    };

    const variant = variants[type] || "primary";

    const toast = document.createElement("div");

    toast.className = [
        "toast",
        "align-items-center",
        `text-bg-${variant}`,
        "border-0"
    ].join(" ");

    toast.setAttribute("role", "status");

    toast.innerHTML = `
        <div class="d-flex">

            <div class="toast-body"></div>

            <button
                type="button"
                class="btn-close me-2 m-auto"
                data-bs-dismiss="toast"
                aria-label="Close">
            </button>

        </div>
    `;

    toast.querySelector(".toast-body").textContent =
        message;

    container.appendChild(toast);

    if (window.bootstrap?.Toast) {
        const instance = new window.bootstrap.Toast(
            toast,
            {
                delay: 4500
            }
        );

        toast.addEventListener(
            "hidden.bs.toast",
            () => toast.remove()
        );

        instance.show();

    } else {
        // Fallback for pages without Bootstrap JavaScript.

        toast.classList.add("show");

        toast.querySelector(".btn-close")
            .addEventListener(
                "click",
                () => toast.remove()
            );

        setTimeout(() => {
            toast.remove();
        }, 4500);
    }
}


/* =====================================================
   10. LOADING STATE
===================================================== */

export function renderLoadingState(
    container,
    message = "Loading..."
) {
    if (!container) {
        return;
    }

    container.setAttribute(
        "aria-busy",
        "true"
    );

    container.innerHTML = `
        <div class="col-12">

            <div class="loading-state">

                <div
                    class="spinner-border text-primary"
                    role="status">

                    <span class="visually-hidden">
                        Loading...
                    </span>

                </div>

                <p>${escapeHTML(message)}</p>

            </div>

        </div>
    `;
}


/* =====================================================
   11. EMPTY STATE
===================================================== */

export function renderEmptyState(
    container,
    {
        icon = "bi-inbox",
        title = "Nothing here yet",
        message = "No records are available."
    } = {}
) {
    if (!container) {
        return;
    }

    container.setAttribute(
        "aria-busy",
        "false"
    );

    container.innerHTML = `
        <div class="col-12">

            <div class="empty-state">

                <div class="empty-icon">
                    <i class="bi ${escapeHTML(icon)}"></i>
                </div>

                <h3>
                    ${escapeHTML(title)}
                </h3>

                <p>
                    ${escapeHTML(message)}
                </p>

            </div>

        </div>
    `;
}


/* =====================================================
   12. ERROR STATE
===================================================== */

export function renderErrorState(
    container,
    message,
    retryCallback
) {
    if (!container) {
        return;
    }

    container.setAttribute(
        "aria-busy",
        "false"
    );

    container.innerHTML = `
        <div class="col-12">

            <div class="empty-state">

                <div class="empty-icon error-icon">

                    <i class="bi bi-exclamation-triangle"></i>

                </div>

                <h3>
                    Unable to load information
                </h3>

                <p>
                    ${escapeHTML(message)}
                </p>

                <button
                    type="button"
                    class="btn btn-outline-primary retry-button">

                    <i class="bi bi-arrow-clockwise me-2"></i>

                    Try Again

                </button>

            </div>

        </div>
    `;

    const retryButton = container.querySelector(
        ".retry-button"
    );

    if (typeof retryCallback === "function") {
        retryButton.addEventListener(
            "click",
            retryCallback
        );
    } else {
        retryButton.remove();
    }
}


/* =====================================================
   13. USER-FRIENDLY ERROR MESSAGES
===================================================== */

export function getFriendlyError(error) {
    if (!navigator.onLine) {
        return "You appear to be offline. Check your internet connection.";
    }

    const message = error?.message ?? "";

    const applicationErrors = {
        SUPABASE_NOT_CONFIGURED:
            "The database connection has not been configured.",

        REGISTRATION_NOT_CONFIGURED:
            "Registration settings are unavailable.",

        ACTIVE_STUDENT_REQUIRED:
            "An active student account is required.",

        ACTIVE_ACCOUNT_REQUIRED:
            "Your account is not active. Contact campus support.",

        ADMIN_REQUIRED:
            "Administrator access is required.",

        INVALID_COLLEGE_EMAIL:
            "Please use your official college email address.",

        INCOMPLETE_STUDENT_PROFILE:
            "Please complete all required student information.",

        INVALID_INCIDENT_DATE:
            "The incident date cannot be in the future.",

        INVALID_UPLOAD:
            "The uploaded file could not be verified.",

        INVALID_DECISION:
            "Please select a valid review decision.",

        REMARKS_REQUIRED:
            "Administrator remarks are required.",

        ITEM_NOT_EDITABLE:
            "Only your own pending reports can be edited.",

        ITEM_NOT_REMOVABLE:
            "This report cannot be removed at its current stage.",

        ITEM_NOT_REVIEWABLE:
            "This report has already been reviewed or is unavailable.",

        ITEM_NOT_CLAIMABLE:
            "This item is not currently available for claims.",

        ITEM_NOT_RESOLVABLE:
            "This report cannot be marked as resolved.",

        DUPLICATE_ACTIVE_CLAIM:
            "You already have an active claim for this item.",

        OWN_ITEM_CLAIM_NOT_ALLOWED:
            "You cannot claim an item you reported.",

        CLAIM_NOT_FOUND:
            "The requested ownership claim could not be found.",

        CLAIM_NOT_REVIEWABLE:
            "This claim is no longer awaiting review.",

        CLAIM_NOT_COMPLETABLE:
            "This claim must be approved before completion.",

        OWNERSHIP_VERIFICATION_REQUIRED:
            "Ownership must be verified before approving this claim.",

        HANDOVER_CONFIRMATION_REQUIRED:
            "Confirm the handover before completing this claim.",

        APPROVAL_NOT_REVOCABLE:
            "This approval cannot be withdrawn.",

        ITEM_ALREADY_UNDER_REVIEW:
            "Another ownership claim is already approved for this item.",

        CLAIMANT_INACTIVE:
            "The claimant's account is currently inactive.",

        REPORTER_INACTIVE:
            "The reporting student's account is inactive.",

        SELF_REVIEW_NOT_ALLOWED:
            "You cannot review your own submission.",

        TIP_NOT_ALLOWED:
            "Information cannot be submitted for this report.",

        TIP_NOT_FOUND:
            "The submitted information could not be found.",

        TIP_NOT_REVIEWABLE:
            "This information is no longer awaiting review.",

        INVALID_ACCOUNT_STATUS:
            "Please select a valid account status.",

        STUDENT_NOT_FOUND:
            "The requested student account was not found.",

        CATEGORY_NOT_FOUND:
            "The selected category no longer exists.",

        NOTIFICATION_NOT_FOUND:
            "This notification is no longer available.",

        NOT_AUTHORIZED:
            "You do not have permission to perform this action.",

        PROFILE_NOT_FOUND:
            "Your profile could not be loaded.",

        EMAIL_VERIFICATION_FAILED:
            "Email verification failed. Please request a new verification link.",

        INVALID_RECOVERY_SESSION:
            "Your password recovery session is invalid or expired."
    };

    if (
        Object.prototype.hasOwnProperty.call(
            applicationErrors,
            message
        )
    ) {
        return applicationErrors[message];
    }

    switch (error?.code) {
        case "23505":
            return "A matching record already exists.";

        case "42501":
            return "You do not have permission to perform this action.";

        case "23503":
            return "The selected record is missing or linked to other information.";

        case "23514":
            return "Please check the information you entered.";

        case "23502":
            return "Please complete all required fields.";

        case "22001":
            return "One or more fields contain too many characters.";

        case "22P02":
            return "The supplied information is invalid.";

        case "PGRST116":
            return "The requested record could not be found.";

        case "PGRST202":
            return "The required database operation is unavailable.";

        case "PGRST301":
            return "Your session has expired. Please sign in again.";

        case "invalid_credentials":
            return "Incorrect email address or password.";

        case "email_not_confirmed":
            return "Please verify your email address before logging in.";

        case "weak_password":
            return "Please choose a stronger password.";

        case "same_password":
            return "Choose a password different from your current password.";

        case "over_email_send_rate_limit":
        case "over_request_rate_limit":
            return "Too many requests. Please wait before trying again.";

        case "user_already_exists":
            return "An account may already exist. Try logging in or recovering your password.";

        case "otp_expired":
            return "This verification link has expired or has already been used.";

        default:
            break;
    }

    if (
        error instanceof TypeError ||
        message.toLowerCase().includes("failed to fetch")
    ) {
        return "Unable to connect to the server. Check your internet connection.";
    }

    return "Something went wrong. Please try again.";
}