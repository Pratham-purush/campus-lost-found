export const ACADEMIC_YEARS = [
    { value: "1", label: "First Year" },
    { value: "2", label: "Second Year" },
    { value: "3", label: "Third Year" },
    { value: "4", label: "Fourth Year" },
    { value: "5", label: "Fifth Year" },
    { value: "6", label: "Sixth Year" },
    { value: "PG", label: "Postgraduate" },
    { value: "PhD", label: "Doctoral / PhD" }
];

export function populateAcademicYears(select) {
    if (!select) {
        return;
    }

    select.replaceChildren();

    const placeholder = new Option(
        "Select academic year",
        ""
    );

    select.add(placeholder);

    ACADEMIC_YEARS.forEach(year => {
        select.add(
            new Option(year.label, year.value)
        );
    });
}

export function getAcademicYearLabel(value) {
    return ACADEMIC_YEARS.find(
        year => year.value === String(value)
    )?.label ?? "Not specified";
}

export function validateFullName(value) {
    const name = value.trim();

    if (name.length < 2 || name.length > 100) {
        return "Full name must contain 2 to 100 characters.";
    }

    if (!/\p{L}/u.test(name)) {
        return "Please enter a valid full name.";
    }

    if (/[\u0000-\u001F\u007F]/u.test(name)) {
        return "Please enter a valid full name.";
    }

    return "";
}

export function validateEmail(value, domain = "") {
    const email = value.trim().toLowerCase();

    const pattern =
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!email || email.length > 254) {
        return "Please enter your college email address.";
    }

    if (!pattern.test(email)) {
        return "Please enter a valid email address.";
    }

    if (domain) {
        const emailDomain = email.split("@")[1];

        if (
            emailDomain !== domain.trim().toLowerCase()
        ) {
            return `Use your official @${domain} email address.`;
        }
    }

    return "";
}

export function validateRollNumber(value) {
    const rollNumber = value.trim().toUpperCase();

    if (!/^[A-Z0-9/_-]{2,30}$/.test(rollNumber)) {
        return "Use 2–30 letters, numbers, hyphens, underscores or slashes.";
    }

    return "";
}

export function validateDepartment(value) {
    const department = value.trim();

    if (
        department.length < 2 ||
        department.length > 100
    ) {
        return "Department must contain 2 to 100 characters.";
    }

    return "";
}

export function validateAcademicYear(value) {
    const valid = ACADEMIC_YEARS.some(
        year => year.value === value
    );

    return valid
        ? ""
        : "Please select your academic year.";
}

export function getPasswordChecks(password) {
    return {
        length: password.length >= 10,

        uppercase: /[A-Z]/.test(password),

        lowercase: /[a-z]/.test(password),

        number: /[0-9]/.test(password),

        special: /[^A-Za-z0-9\s]/.test(password)
    };
}

export function validatePassword(password) {
    if (!password) {
        return "Please enter a password.";
    }

    if (password.length > 128) {
        return "Password cannot exceed 128 characters.";
    }

    const checks = getPasswordChecks(password);

    if (!Object.values(checks).every(Boolean)) {
        return "Your password must meet all listed requirements.";
    }

    return "";
}

export function validatePasswordConfirmation(
    password,
    confirmation
) {
    if (!confirmation) {
        return "Please confirm your password.";
    }

    if (password !== confirmation) {
        return "Passwords do not match.";
    }

    return "";
}

export function setFieldError(input, message) {
    if (!input) {
        return false;
    }

    const errorElement = document.getElementById(
        `${input.id}-error`
    );

    if (message) {
        input.classList.add("is-invalid");

        input.setAttribute(
            "aria-invalid",
            "true"
        );

        if (errorElement) {
            errorElement.textContent = message;

            input.setAttribute(
                "aria-describedby",
                errorElement.id
            );
        }

        return false;
    }

    input.classList.remove("is-invalid");

    input.removeAttribute("aria-invalid");

    if (errorElement) {
        errorElement.textContent = "";
    }

    return true;
}

export function validateFields(fields) {
    let isValid = true;
    let firstInvalid = null;

    for (const { input, error } of fields) {
        const valid = setFieldError(input, error);

        if (!valid) {
            isValid = false;

            if (!firstInvalid) {
                firstInvalid = input;
            }
        }
    }

    firstInvalid?.focus();

    return isValid;
}

export function initializePasswordStrength(input) {
    if (!input) {
        return;
    }

    const strengthContainer =
        document.getElementById("password-strength");

    if (!strengthContainer) {
        return;
    }

    const bars = strengthContainer.querySelectorAll(
        ".strength-bars span"
    );

    const text = document.getElementById(
        "strength-text"
    );

    function updateStrength() {
        const password = input.value;

        const checks = getPasswordChecks(
            password
        );

        const score = Object.values(checks)
            .filter(Boolean).length;

        let strengthClass = "weak";
        let strengthLabel = "Weak";

        if (score >= 3) {
            strengthClass = "medium";
            strengthLabel = "Moderate";
        }

        if (score === 5) {
            strengthClass = "strong";
            strengthLabel = "Meets requirements";
        }

        bars.forEach((bar, index) => {
            bar.className = "";

            if (index < score) {
                bar.classList.add(strengthClass);
            }
        });

        if (text) {
            text.textContent = password
                ? `Password strength: ${strengthLabel}`
                : "Enter a password";
        }

        Object.entries(checks).forEach(
            ([rule, passed]) => {
                const element =
                    document.querySelector(
                        `[data-rule="${rule}"]`
                    );

                if (!element) {
                    return;
                }

                element.classList.toggle(
                    "valid",
                    passed
                );

                const icon =
                    element.querySelector("i");

                if (icon) {
                    icon.className = passed
                        ? "bi bi-check-circle-fill"
                        : "bi bi-circle";
                }
            }
        );
    }

    input.addEventListener(
        "input",
        updateStrength
    );

    updateStrength();
}

export function initializePasswordToggles() {
    const buttons = document.querySelectorAll(
        "[data-password-toggle]"
    );

    buttons.forEach(button => {
        button.addEventListener("click", () => {
            const inputId =
                button.dataset.passwordToggle;

            const input =
                document.getElementById(inputId);

            if (!input) {
                return;
            }

            const showPassword =
                input.type === "password";

            input.type = showPassword
                ? "text"
                : "password";

            button.setAttribute(
                "aria-label",
                showPassword
                    ? "Hide password"
                    : "Show password"
            );

            button.setAttribute(
                "aria-pressed",
                String(showPassword)
            );

            const icon = button.querySelector("i");

            if (icon) {
                icon.className = showPassword
                    ? "bi bi-eye-slash"
                    : "bi bi-eye";
            }
        });
    });
}