export function getFriendlyError(error) {
    if (!navigator.onLine) {
        return "You appear to be offline. Check your internet connection.";
    }

    const message = error?.message ?? "";

    const applicationErrors = {
        SUPABASE_NOT_CONFIGURED:
            "The database connection has not been configured.",

        ACTIVE_STUDENT_REQUIRED:
            "An active student account is required.",

        ACTIVE_ACCOUNT_REQUIRED:
            "Your account is not active. Please contact campus support.",

        ADMIN_REQUIRED:
            "Administrator access is required.",

        INVALID_COLLEGE_EMAIL:
            "Please use your official college email address.",

        INCOMPLETE_STUDENT_PROFILE:
            "Please complete all required student information.",

        INVALID_INCIDENT_DATE:
            "The incident date cannot be in the future.",

        INVALID_UPLOAD:
            "The uploaded file could not be verified. Please upload it again.",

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
            "Confirm the item handover before completing this claim.",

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
            "You do not have permission to perform this action."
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
            return "The selected record is missing or is linked to other information.";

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

        case "over_email_send_rate_limit":
            return "Too many email requests. Please wait before trying again.";

        case "user_already_exists":
            return "An account may already exist. Try logging in or recovering your password.";

        default:
            break;
    }

    if (
        error instanceof TypeError ||
        message.toLowerCase().includes("failed to fetch")
    ) {
        return "Unable to connect to the server. Please check your connection.";
    }

    return "Something went wrong. Please try again.";
}