import {
    requireSupabase,
    getCurrentProfile
} from "./supabase.js";

import {
    requireStudent,
    monitorProtectedSession
} from "./guards.js";

import {
    renderNavbar,
    renderFooter
} from "./components.js";

import {
    formatDate,
    getFriendlyError,
    renderErrorState,
    setButtonLoading,
    showToast
} from "./utils.js";

import {
    populateAcademicYears,
    getAcademicYearLabel,
    validateFullName,
    validateDepartment,
    validateAcademicYear,
    validateFields
} from "./validation.js";

const byId = id => document.getElementById(id);

const form = byId("profile-form");

const loading = byId("profile-loading");

const content = byId("profile-content");

const saveButton = byId("save-profile");

const cancelButton = byId("cancel-profile");

const fullName = byId("full-name");

const department = byId("department");

const academicYear = byId("academic-year");

let currentProfile = null;

function getInitials(name) {
    return name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(part => part[0])
        .join("")
        .toUpperCase();
}

function renderProfile(profile) {
    byId("profile-avatar").textContent =
        getInitials(profile.full_name);

    byId("profile-name").textContent =
        profile.full_name;

    byId("profile-email").textContent =
        profile.email;

    byId("summary-roll").textContent =
        profile.roll_number ?? "Not specified";

    byId("summary-department").textContent =
        profile.department ?? "Not specified";

    byId("summary-year").textContent =
        getAcademicYearLabel(
            profile.academic_year
        );

    byId("summary-created").textContent =
        formatDate(profile.created_at);

    fullName.value = profile.full_name;

    byId("email").value = profile.email;

    byId("roll-number").value =
        profile.roll_number ?? "";

    department.value =
        profile.department ?? "";

    academicYear.value =
        profile.academic_year ?? "";
}

function hasUnsavedChanges() {
    if (!currentProfile) {
        return false;
    }

    return (
        fullName.value.trim() !==
            currentProfile.full_name ||

        department.value.trim() !==
            currentProfile.department ||

        academicYear.value !==
            currentProfile.academic_year
    );
}

function initializeProfileForm() {
    form.addEventListener("submit", async event => {
        event.preventDefault();

        const valid = validateFields([
            {
                input: fullName,

                error: validateFullName(
                    fullName.value
                )
            },
            {
                input: department,

                error: validateDepartment(
                    department.value
                )
            },
            {
                input: academicYear,

                error: validateAcademicYear(
                    academicYear.value
                )
            }
        ]);

        if (!valid) {
            return;
        }

        if (!hasUnsavedChanges()) {
            showToast(
                "There are no changes to save.",
                "info"
            );

            return;
        }

        setButtonLoading(
            saveButton,
            true,
            "Saving..."
        );

        cancelButton.disabled = true;

        try {
            const client = requireSupabase();

            const { error } = await client.rpc(
                "update_my_profile",
                {
                    p_full_name:
                        fullName.value.trim(),

                    p_department:
                        department.value.trim(),

                    p_academic_year:
                        academicYear.value
                }
            );

            if (error) {
                throw error;
            }

            const refreshedProfile =
                await getCurrentProfile();

            if (!refreshedProfile) {
                throw new Error(
                    "PROFILE_NOT_FOUND"
                );
            }

            currentProfile = refreshedProfile;

            renderProfile(currentProfile);

            showToast(
                "Your profile was updated successfully."
            );

        } catch (error) {
            showToast(
                getFriendlyError(error),
                "error"
            );

        } finally {
            setButtonLoading(
                saveButton,
                false
            );

            cancelButton.disabled = false;
        }
    });

    cancelButton.addEventListener("click", () => {
        if (
            hasUnsavedChanges() &&
            !window.confirm(
                "Discard your unsaved changes?"
            )
        ) {
            return;
        }

        renderProfile(currentProfile);

        form.querySelectorAll(
            ".is-invalid"
        ).forEach(element => {
            element.classList.remove(
                "is-invalid"
            );

            element.removeAttribute(
                "aria-invalid"
            );
        });

        form.querySelectorAll(
            ".field-error"
        ).forEach(element => {
            element.textContent = "";
        });
    });
}

async function initializeProfile() {
    renderFooter();

    try {
        const account = await requireStudent();

        if (!account) {
            return;
        }

        currentProfile = account.profile;

        monitorProtectedSession();

        await renderNavbar();

        populateAcademicYears(academicYear);

        renderProfile(currentProfile);

        initializeProfileForm();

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

initializeProfile();