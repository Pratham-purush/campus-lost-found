import {
    requireStudent,
    monitorProtectedSession
} from "./guards.js";

import {
    getCategories
} from "./supabase.js";

import {
    renderNavbar,
    renderFooter
} from "./components.js";

import {
    getQueryParameter,
    getFriendlyError,
    renderErrorState,
    setButtonLoading
} from "./utils.js";

import {
    validateFields,
    setFieldError
} from "./validation.js";

import {
    submitItemReport,
    populateCategories,
    getTodayDate
} from "./items.js";

import {
    prepareItemImage,
    uploadItemImage,
    getStorageError,
    formatFileSize
} from "./storage.js";

const byId = id => document.getElementById(id);

const form = byId("report-form");

const loading = byId("report-loading");

const content = byId("report-content");

const submitButton = byId("submit-report");

const cancelButton = byId("cancel-report");

const title = byId("item-title");

const category = byId("item-category");

const locationInput = byId("item-location");

const incidentDate = byId("incident-date");

const description = byId("item-description");

const privateDetails = byId("private-details");

const contactPreference = byId(
    "contact-preference"
);

const confirmation = byId(
    "report-confirmation"
);

const uploadZone = byId("upload-zone");

const imageInput = byId("item-image");

const preview = byId("image-preview");

const previewImage = byId("preview-image");

const removeImageButton = byId("remove-image");

let selectedImage = null;

let uploadedImagePath = null;

let previewUrl = null;

let isProcessingImage = false;

let isSubmitting = false;

let reportSubmitted = false;

let imageSelectionVersion = 0;

function getReportType() {
    return document.querySelector(
        'input[name="report-type"]:checked'
    )?.value ?? "lost";
}

function initializeReportType() {
    const requestedType =
        getQueryParameter("type");

    if (["lost", "found"].includes(requestedType)) {
        const input = document.querySelector(
            `input[name="report-type"][value="${requestedType}"]`
        );

        input.checked = true;
    }

    function updateLabels() {
        const type = getReportType();

        byId("location-label").textContent =
            type === "lost"
                ? "Where did you lose the item? *"
                : "Where did you find the item? *";

        const url = new URL(window.location.href);

        url.searchParams.set("type", type);

        window.history.replaceState(
            null,
            "",
            url
        );
    }

    document.querySelectorAll(
        'input[name="report-type"]'
    ).forEach(input => {
        input.addEventListener(
            "change",
            updateLabels
        );
    });

    updateLabels();
}

function initializeFormFeedback() {
    incidentDate.max = getTodayDate();

    description.addEventListener(
        "input",
        () => {
            byId("description-count").textContent =
                `${description.value.length} / 2000`;
        }
    );

    form.querySelectorAll(
        "input, textarea, select"
    ).forEach(field => {
        field.addEventListener("input", () => {
            setFieldError(field, "");
        });
    });
}

function setSubmissionMessage(
    message = "",
    type = "danger"
) {
    const element = byId("submission-message");

    if (!message) {
        element.className = "mt-3";
        element.textContent = "";

        return;
    }

    element.className =
        `alert alert-${type} mt-3`;

    element.textContent = message;
}

function clearSelectedImage() {
    imageSelectionVersion++;

    selectedImage = null;

    uploadedImagePath = null;

    imageInput.value = "";

    if (previewUrl) {
        URL.revokeObjectURL(previewUrl);

        previewUrl = null;
    }

    previewImage.removeAttribute("src");

    preview.classList.add("d-none");

    uploadZone.classList.remove("d-none");

    byId("image-error").textContent = "";

    isProcessingImage = false;

    if (!isSubmitting) {
        submitButton.disabled = false;
    }
}

async function handleImageSelection(file) {
    if (!file || isSubmitting) {
        return;
    }

    clearSelectedImage();

    const currentVersion = imageSelectionVersion;

    isProcessingImage = true;

    submitButton.disabled = true;

    byId("image-error").textContent = "";

    try {
        const preparedImage =
            await prepareItemImage(file);

        if (
            currentVersion !== imageSelectionVersion
        ) {
            return;
        }

        selectedImage = preparedImage;

        previewUrl = URL.createObjectURL(
            selectedImage
        );

        previewImage.src = previewUrl;

        byId("preview-name").textContent =
            file.name;

        byId("preview-size").textContent =
            `Prepared image: ${
                formatFileSize(selectedImage.size)
            }`;

        preview.classList.remove("d-none");

        uploadZone.classList.add("d-none");

    } catch (error) {
        if (
            currentVersion !== imageSelectionVersion
        ) {
            return;
        }

        byId("image-error").textContent =
            getStorageError(error) ??
            "Unable to prepare the image.";

    } finally {
        if (
            currentVersion === imageSelectionVersion
        ) {
            isProcessingImage = false;

            if (!isSubmitting) {
                submitButton.disabled = false;
            }
        }
    }
}

function initializeImageUpload() {
    uploadZone.addEventListener("click", () => {
        imageInput.click();
    });

    imageInput.addEventListener("change", () => {
        const file = imageInput.files?.[0];

        if (file) {
            handleImageSelection(file);
        }
    });

    removeImageButton.addEventListener(
        "click",
        clearSelectedImage
    );

    ["dragenter", "dragover"].forEach(eventName => {
        uploadZone.addEventListener(
            eventName,
            event => {
                event.preventDefault();

                uploadZone.classList.add(
                    "drag-active"
                );
            }
        );
    });

    ["dragleave", "drop"].forEach(eventName => {
        uploadZone.addEventListener(
            eventName,
            event => {
                event.preventDefault();

                uploadZone.classList.remove(
                    "drag-active"
                );
            }
        );
    });

    uploadZone.addEventListener(
        "drop",
        event => {
            const files = event.dataTransfer?.files;

            if (!files?.length) {
                return;
            }

            if (files.length > 1) {
                byId("image-error").textContent =
                    "Please select only one photograph.";

                return;
            }

            handleImageSelection(files[0]);
        }
    );

    window.addEventListener("pagehide", event => {
        if (!event.persisted && previewUrl) {
            URL.revokeObjectURL(previewUrl);
        }
    });
}

function validateReportForm() {
    const itemTitle = title.value.trim();

    const itemDescription =
        description.value.trim();

    const itemLocation =
        locationInput.value.trim();

    const validIncidentDate =
        incidentDate.value &&
        incidentDate.validity.valid &&
        incidentDate.value <= getTodayDate();

    return validateFields([
        {
            input: title,

            error:
                itemTitle.length < 3 ||
                itemTitle.length > 120
                    ? "Item name must contain 3 to 120 characters."
                    : ""
        },

        {
            input: category,

            error: !category.value
                ? "Please select an item category."
                : ""
        },

        {
            input: incidentDate,

            error: !validIncidentDate
                ? "Select a valid date that is not in the future."
                : ""
        },

        {
            input: locationInput,

            error:
                itemLocation.length < 2 ||
                itemLocation.length > 150
                    ? "Location must contain 2 to 150 characters."
                    : ""
        },

        {
            input: description,

            error:
                itemDescription.length < 10 ||
                itemDescription.length > 2000
                    ? "Description must contain 10 to 2000 characters."
                    : ""
        },

        {
            input: privateDetails,

            error:
                privateDetails.value.trim().length > 2000
                    ? "Private information cannot exceed 2000 characters."
                    : ""
        },

        {
            input: confirmation,

            error: !confirmation.checked
                ? "Please confirm the accuracy of your report."
                : ""
        }
    ]);
}

function showReportSuccess(reportId) {
    reportSubmitted = true;

    content.classList.add("d-none");

    byId("report-reference").textContent =
        reportId;

    byId("report-success").classList.remove(
        "d-none"
    );

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

async function handleReportSubmission(event) {
    event.preventDefault();

    if (
        isSubmitting ||
        isProcessingImage ||
        reportSubmitted
    ) {
        return;
    }

    setSubmissionMessage();

    if (!validateReportForm()) {
        return;
    }

    const confirmed = window.confirm(
        "Submit this report for administrator approval?"
    );

    if (!confirmed) {
        return;
    }

    const report = {
        title: title.value.trim(),

        category: category.value,

        type: getReportType(),

        location: locationInput.value.trim(),

        incidentDate: incidentDate.value,

        description: description.value.trim(),

        privateDetails:
            privateDetails.value.trim(),

        contactPreference:
            contactPreference.value
    };

    isSubmitting = true;

    const controls = form.querySelectorAll(
        "input, select, textarea, button"
    );

    controls.forEach(control => {
        control.disabled = true;
    });

    setButtonLoading(
        submitButton,
        true,
        selectedImage
            ? "Uploading photograph..."
            : "Submitting report..."
    );

    try {
        if (selectedImage && !uploadedImagePath) {
            uploadedImagePath =
                await uploadItemImage(selectedImage);
        }

        report.imagePath = uploadedImagePath;

        setButtonLoading(
            submitButton,
            true,
            "Submitting report..."
        );

        const reportId =
            await submitItemReport(report);

        showReportSuccess(reportId);

    } catch (error) {
        const message =
            getStorageError(error) ??
            getFriendlyError(error);

        setSubmissionMessage(message);

    } finally {
        isSubmitting = false;

        controls.forEach(control => {
            control.disabled = false;
        });

        setButtonLoading(
            submitButton,
            false
        );
    }
}

function initializeCancelButton() {
    cancelButton.addEventListener(
        "click",
        () => {
            const confirmed = window.confirm(
                "Discard this report and return to your dashboard?"
            );

            if (confirmed) {
                window.location.assign(
                    "dashboard.html"
                );
            }
        }
    );
}

async function initializeReportPage() {
    renderFooter();

    try {
        const account = await requireStudent();

        if (!account) {
            return;
        }

        monitorProtectedSession();

        await renderNavbar();

        const categories = await getCategories();

        if (categories.length === 0) {
            throw new Error(
                "CATEGORIES_UNAVAILABLE"
            );
        }

        populateCategories(
            category,
            categories
        );

        initializeReportType();

        initializeFormFeedback();

        initializeImageUpload();

        initializeCancelButton();

        form.addEventListener(
            "submit",
            handleReportSubmission
        );

        loading.classList.add("d-none");

        content.classList.remove("d-none");

    } catch (error) {
        renderErrorState(
            loading,

            error?.message === "CATEGORIES_UNAVAILABLE"
                ? "No item categories are configured. Contact campus support."
                : getFriendlyError(error),

            () => window.location.reload()
        );
    }
}

initializeReportPage();