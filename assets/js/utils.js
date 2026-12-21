export function escapeHTML(value) {
    const element = document.createElement("div");

    element.textContent = String(value ?? "");

    return element.innerHTML
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}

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

export function formatNumber(value) {
    return new Intl.NumberFormat("en-IN").format(
        Number(value) || 0
    );
}

export function truncateText(text, length = 100) {
    const value = String(text ?? "");

    if (value.length <= length) {
        return value;
    }

    return `${value.slice(0, length).trim()}…`;
}

export function isValidUUID(value) {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
        .test(value ?? "");
}

export function getQueryParameter(name) {
    return new URLSearchParams(
        window.location.search
    ).get(name);
}

export function showToast(message, type = "success") {
    const container = document.getElementById(
        "toast-container"
    );

    if (!container) {
        return;
    }

    const variants = {
        success: "success",
        error: "danger",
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

    const instance = new bootstrap.Toast(toast, {
        delay: 4500
    });

    toast.addEventListener(
        "hidden.bs.toast",
        () => toast.remove()
    );

    instance.show();
}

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

        button.innerHTML = `
            <span
                class="spinner-border spinner-border-sm me-2"
                aria-hidden="true">
            </span>
            ${escapeHTML(message)}
        `;

        return;
    }

    button.disabled = false;

    if (button.dataset.originalHtml) {
        button.innerHTML =
            button.dataset.originalHtml;

        delete button.dataset.originalHtml;
    }
}

export function renderEmptyState(
    container,
    {
        icon = "bi-inbox",
        title = "Nothing here yet",
        message = "No records are available."
    } = {}
) {
    container.innerHTML = `
        <div class="col-12">
            <div class="empty-state">
                <div class="empty-icon">
                    <i class="bi ${escapeHTML(icon)}"></i>
                </div>

                <h3>${escapeHTML(title)}</h3>

                <p>${escapeHTML(message)}</p>
            </div>
        </div>
    `;
}

export function renderErrorState(
    container,
    message,
    retryCallback
) {
    container.innerHTML = `
        <div class="col-12">
            <div class="empty-state">
                <div class="empty-icon error-icon">
                    <i class="bi bi-exclamation-triangle"></i>
                </div>

                <h3>Unable to load information</h3>

                <p>${escapeHTML(message)}</p>

                <button
                    type="button"
                    class="btn btn-outline-primary retry-button">
                    <i class="bi bi-arrow-clockwise me-1"></i>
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

export function getFriendlyError(error) {
    if (!navigator.onLine) {
        return "You appear to be offline. Check your internet connection.";
    }

    if (error?.message === "SUPABASE_NOT_CONFIGURED") {
        return "The database connection has not been configured.";
    }

    switch (error?.code) {
        case "23505":
            return "This record already exists.";

        case "42501":
            return "You do not have permission to perform this action.";

        case "23503":
            return "This record is linked to other information and cannot be removed.";

        case "23514":
        case "22P02":
            return "Please check the information you entered.";

        case "PGRST116":
            return "The requested record could not be found.";

        case "PGRST202":
            return "The required database function is not available.";

        case "PGRST301":
            return "Your session has expired. Please sign in again.";

        default:
            return "Something went wrong. Please try again.";
    }
}