import {
    requireSupabase,
    getCurrentProfile,
    getRegistrationSettings,
    setSessionMode,
    logoutCurrentSession
} from "./supabase.js";

import {
    redirectAuthenticatedUser,
    getSafeReturnDestination
} from "./guards.js";

import {
    validateFullName,
    validateEmail,
    validateRollNumber,
    validateDepartment,
    validateAcademicYear,
    validatePassword,
    validatePasswordConfirmation,
    validateFields,
    initializePasswordStrength,
    initializePasswordToggles,
    setFieldError
} from "./validation.js";

import {
    getFriendlyError,
    setButtonLoading
} from "./utils.js";

const page = document.body.dataset.authPage;

const alertContainer =
    document.getElementById("auth-alert");

const byId = id => document.getElementById(id);

let registrationDomain = "";

function renderBrandPanel() {
    const panel = byId("auth-brand-panel");

    if (!panel) {
        return;
    }

    panel.innerHTML = `
        <a class="auth-brand" href="index.html">

            <span class="brand-icon">
                <i class="bi bi-search-heart"></i>
            </span>

            <span>CampusFind</span>

        </a>

        <div class="auth-brand-content">

            <h1>
                Lost something?
                <span>Let's help you find it.</span>
            </h1>

            <p>
                A better way to report missing belongings,
                discover found items and reconnect with
                what matters.
            </p>

            <ul class="auth-benefits">

                <li>
                    <i class="bi bi-file-earmark-plus"></i>
                    Report lost or found belongings
                </li>

                <li>
                    <i class="bi bi-search"></i>
                    Discover campus-wide reports
                </li>

                <li>
                    <i class="bi bi-shield-check"></i>
                    Administrator-reviewed ownership claims
                </li>

                <li>
                    <i class="bi bi-bell"></i>
                    Track important updates
                </li>

            </ul>

        </div>

        <div class="auth-brand-footer">

            © ${new Date().getFullYear()}
            Campus Lost & Found Portal

        </div>
    `;
}

function renderPasswordRequirements() {
    const container = byId("password-strength");

    if (!container) {
        return;
    }

    container.classList.add("password-strength");

    container.innerHTML = `
        <div class="strength-bars">
            <span></span>
            <span></span>
            <span></span>
            <span></span>
            <span></span>
        </div>

        <small
            id="strength-text"
            class="strength-text"
            aria-live="polite">
            Enter a password
        </small>

        <ul class="password-rules">

            <li data-rule="length">
                <i class="bi bi-circle"></i>
                Minimum 10 characters
            </li>

            <li data-rule="uppercase">
                <i class="bi bi-circle"></i>
                Uppercase letter
            </li>

            <li data-rule="lowercase">
                <i class="bi bi-circle"></i>
                Lowercase letter
            </li>

            <li data-rule="number">
                <i class="bi bi-circle"></i>
                At least one number
            </li>

            <li data-rule="special">
                <i class="bi bi-circle"></i>
                Special character
            </li>

        </ul>
    `;
}

function showMessage(message, type = "danger") {
    alertContainer.className =
        `alert alert-${type} auth-alert`;

    alertContainer.textContent = message;
}

function clearMessage() {
    alertContainer.className = "auth-alert";

    alertContainer.textContent = "";
}

function getAuthError(error) {
    switch (error?.code) {
        case "invalid_credentials":
            return "Incorrect email address or password.";

        case "email_not_confirmed":
            return "Please verify your college email before signing in.";

        case "weak_password":
            return "Your password does not meet the security requirements.";

        case "same_password":
            return "Choose a password different from your current password.";

        case "user_already_exists":
            return "An account may already exist. Try signing in or recovering your password.";

        case "otp_expired":
            return "This verification link has expired or has already been used.";

        case "over_request_rate_limit":
        case "over_email_send_rate_limit":
            return "Too many requests. Please wait before trying again.";

        case "signup_disabled":
            return "New registrations are currently unavailable.";

        case "unexpected_failure":
            return "Registration could not be completed. Check your college email, roll number and profile details.";

        default:
            break;
    }

    if (error?.message === "REGISTRATION_NOT_CONFIGURED") {
        return "Registration is not configured. Please contact campus support.";
    }

    return getFriendlyError(error);
}

function initializeFieldFeedback() {
    const fields = document.querySelectorAll(
        ".auth-form input, .auth-form select"
    );

    fields.forEach(field => {
        const event = field.tagName === "SELECT"
            ? "change"
            : "input";

        field.addEventListener(event, () => {
            setFieldError(field, "");
        });
    });

    const password = byId("password");

    const confirmation = byId("confirm-password");

    if (password && confirmation) {
        confirmation.addEventListener(
            "blur",
            () => {
                setFieldError(
                    confirmation,
                    validatePasswordConfirmation(
                        password.value,
                        confirmation.value
                    )
                );
            }
        );
    }
}

function getEmailLinkToken(expectedType) {
    const parameters = new URLSearchParams(
        window.location.hash.slice(1)
    );

    const token = parameters.get("token_hash");

    const type = parameters.get("type");

    // Remove the verification token from the address bar.
    window.history.replaceState(
        null,
        "",
        window.location.pathname
    );

    if (
        type !== expectedType ||
        !token ||
        token.length > 2048
    ) {
        return null;
    }

    return token;
}

/* =========================================
   REGISTRATION
========================================= */

async function initializeRegistration() {
    const form = byId("register-form");

    const button = byId("register-button");

    const fullName = byId("full-name");

    const email = byId("email");

    const rollNumber = byId("roll-number");

    const department = byId("department");

    const academicYear = byId("academic-year");

    const password = byId("password");

    const confirmation = byId("confirm-password");

    

    const settings = await getRegistrationSettings();

    registrationDomain =
        settings.college_email_domain;

    email.placeholder =
        `student@${registrationDomain}`;

    byId("email-help").textContent =
        `Use your official @${registrationDomain} email address.`;

    button.disabled = false;

    email.addEventListener("blur", () => {
        setFieldError(
            email,
            validateEmail(
                email.value,
                registrationDomain
            )
        );
    });

    rollNumber.addEventListener("blur", () => {
        rollNumber.value =
            rollNumber.value.trim().toUpperCase();

        setFieldError(
            rollNumber,
            validateRollNumber(rollNumber.value)
        );
    });

    form.addEventListener("submit", async event => {
        event.preventDefault();

        clearMessage();

        const isValid = validateFields([
            {
                input: fullName,
                error: validateFullName(fullName.value)
            },
            {
                input: email,
                error: validateEmail(
                    email.value,
                    registrationDomain
                )
            },
            {
                input: rollNumber,
                error: validateRollNumber(
                    rollNumber.value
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
            },
            {
                input: password,
                error: validatePassword(
                    password.value
                )
            },
            {
                input: confirmation,
                error: validatePasswordConfirmation(
                    password.value,
                    confirmation.value
                )
            }
        ]);

        if (!isValid) {
            return;
        }

        setButtonLoading(
            button,
            true,
            "Creating account..."
        );

        try {
            const client = requireSupabase();

            const { data, error } =
                await client.auth.signUp({
                    email: email.value
                        .trim()
                        .toLowerCase(),

                    password: password.value,

                    options: {
                        data: {
                            full_name:
                                fullName.value.trim(),

                            roll_number:
                                rollNumber.value
                                    .trim()
                                    .toUpperCase(),

                            department:
                                department.value.trim(),

                            academic_year:
                                academicYear.value
                        },

                        emailRedirectTo:
                            `${window.location.origin}/verify-email.html`
                    }
                });

            if (error) {
                throw error;
            }

            password.value = "";
            confirmation.value = "";

            if (data.session) {
                // Require the normal login flow even if
                // confirmation was disabled in project settings.

                await logoutCurrentSession();
            }

            form.classList.add("d-none");

            showMessage(
                "If your registration was accepted, a verification email will be sent. Check your inbox and spam folder, then sign in.",
                "success"
            );

            const loginLink =
                document.createElement("a");

            loginLink.href = "login.html";

            loginLink.className =
                "btn btn-primary w-100";

            loginLink.textContent =
                "Continue to Login";

            form.after(loginLink);

        } catch (error) {
            showMessage(
                getAuthError(error)
            );
        } finally {
            setButtonLoading(button, false);
        }
    });
}

/* =========================================
   LOGIN
========================================= */

function showLoginReason() {
    const params = new URLSearchParams(
        window.location.search
    );

    const reason = params.get("reason");

    const messages = {
        required: {
            message:
                "Please sign in to access this page.",

            type: "info"
        },

        suspended: {
            message:
                "Your account is suspended. Please contact campus support.",

            type: "danger"
        },

        profile: {
            message:
                "Your account profile is unavailable. Please contact campus support.",

            type: "danger"
        },

        unverified: {
            message:
                "Please verify your college email before signing in.",

            type: "warning"
        },

        verified: {
            message:
                "Email verified successfully. You can now sign in.",

            type: "success"
        },

        password_updated: {
            message:
                "Password updated successfully. Sign in using your new password.",

            type: "success"
        }
    };

    if (
        Object.prototype.hasOwnProperty.call(
            messages,
            reason
        )
    ) {
        showMessage(
            messages[reason].message,
            messages[reason].type
        );
    }
}

function initializeLogin() {
    const form = byId("login-form");

    const button = byId("login-button");

    const email = byId("email");

    const password = byId("password");

    const rememberMe = byId("remember-me");

    const resendButton = byId(
        "resend-verification"
    );

    showLoginReason();

    button.disabled = false;

    form.addEventListener("submit", async event => {
        event.preventDefault();

        clearMessage();

        resendButton.classList.add("d-none");

        const valid = validateFields([
            {
                input: email,
                error: validateEmail(email.value)
            },
            {
                input: password,
                error: password.value
                    ? ""
                    : "Please enter your password."
            }
        ]);

        if (!valid) {
            return;
        }

        setButtonLoading(
            button,
            true,
            "Signing in..."
        );

        try {
            setSessionMode(rememberMe.checked);

            const client = requireSupabase();

            const { data, error } =
                await client.auth.signInWithPassword({
                    email: email.value
                        .trim()
                        .toLowerCase(),

                    password: password.value
                });

            if (error) {
                if (
                    error.code === "email_not_confirmed"
                ) {
                    resendButton.classList.remove(
                        "d-none"
                    );
                }

                throw error;
            }

            password.value = "";

            const profile =
                await getCurrentProfile();

            if (
                !profile ||
                profile.id !== data.user?.id
            ) {
                await logoutCurrentSession();

                showMessage(
                    "Your profile could not be loaded. Contact campus support."
                );

                return;
            }

            if (profile.account_status !== "active") {
                await logoutCurrentSession();

                showMessage(
                    "Your account is suspended. Please contact campus support."
                );

                return;
            }

            if (!profile.email_verified) {
                await logoutCurrentSession();

                resendButton.classList.remove(
                    "d-none"
                );

                showMessage(
                    "Please verify your email address before signing in."
                );

                return;
            }

            showMessage(
                "Login successful. Opening your dashboard...",
                "success"
            );

            window.location.replace(
                getSafeReturnDestination(profile)
            );

        } catch (error) {
            showMessage(
                getAuthError(error)
            );
        } finally {
            setButtonLoading(button, false);
        }
    });

    resendButton.addEventListener(
        "click",
        async () => {
            const errorMessage = validateEmail(
                email.value
            );

            if (errorMessage) {
                setFieldError(email, errorMessage);
                return;
            }

            setButtonLoading(
                resendButton,
                true,
                "Sending..."
            );

            try {
                const client = requireSupabase();

                const { error } =
                    await client.auth.resend({
                        type: "signup",

                        email: email.value
                            .trim()
                            .toLowerCase(),

                        options: {
                            emailRedirectTo:
                                `${window.location.origin}/verify-email.html`
                        }
                    });

                if (error) {
                    throw error;
                }

                showMessage(
                    "If verification is required, a new confirmation email will be sent.",
                    "success"
                );

            } catch (error) {
                showMessage(
                    getAuthError(error)
                );
            } finally {
                setButtonLoading(
                    resendButton,
                    false
                );
            }
        }
    );
}

/* =========================================
   FORGOT PASSWORD
========================================= */

function initializeForgotPassword() {
    const form = byId("forgot-form");

    const email = byId("email");

    const button = byId("forgot-button");

    button.disabled = false;

    form.addEventListener("submit", async event => {
        event.preventDefault();

        clearMessage();

        const valid = validateFields([
            {
                input: email,
                error: validateEmail(email.value)
            }
        ]);

        if (!valid) {
            return;
        }

        setButtonLoading(
            button,
            true,
            "Sending recovery email..."
        );

        try {
            const client = requireSupabase();

            const { error } =
                await client.auth.resetPasswordForEmail(
                    email.value.trim().toLowerCase(),
                    {
                        redirectTo:
                            `${window.location.origin}/reset-password.html`
                    }
                );

            if (error) {
                throw error;
            }

            showMessage(
                "If an account exists for this email, password recovery instructions will be sent.",
                "success"
            );

            form.reset();

        } catch (error) {
            showMessage(
                getAuthError(error)
            );
        } finally {
            setButtonLoading(button, false);
        }
    });
}

/* =========================================
   EMAIL VERIFICATION
========================================= */

function initializeEmailVerification(token) {
    const button = byId("verify-button");

    if (!token) {
        showMessage(
            "This verification link is invalid. Request a new verification email from the login page."
        );

        button.classList.add("d-none");

        return;
    }

    button.disabled = false;

    button.addEventListener("click", async () => {
        setButtonLoading(
            button,
            true,
            "Verifying email..."
        );

        try {
            const client = requireSupabase();

            const { data, error } =
                await client.auth.verifyOtp({
                    token_hash: token,
                    type: "email"
                });

            if (error) {
                throw error;
            }

            if (!data.user) {
                throw new Error(
                    "EMAIL_VERIFICATION_FAILED"
                );
            }

            token = null;

            await logoutCurrentSession();

            window.location.replace(
                "login.html?reason=verified"
            );

        } catch (error) {
            showMessage(
                error?.code === "otp_expired"
                    ? "This verification link has expired or was already used."
                    : getAuthError(error)
            );
        } finally {
            setButtonLoading(button, false);
        }
    });
}

/* =========================================
   PASSWORD RESET
========================================= */

function initializeResetPassword(token) {
    const verifyButton = byId(
        "verify-recovery"
    );

    const form = byId("reset-form");

    const password = byId("password");

    const confirmation = byId(
        "confirm-password"
    );

    const resetButton = byId("reset-button");

    let recoveryUserId = null;

    if (!token) {
        showMessage(
            "This recovery link is missing or invalid. Request a new password recovery email."
        );

        verifyButton.classList.add("d-none");

        return;
    }

    verifyButton.disabled = false;

    verifyButton.addEventListener(
        "click",
        async () => {
            setButtonLoading(
                verifyButton,
                true,
                "Verifying recovery link..."
            );

            try {
                const client = requireSupabase();

                const { data, error } =
                    await client.auth.verifyOtp({
                        token_hash: token,
                        type: "recovery"
                    });

                if (error) {
                    throw error;
                }

                if (!data.session || !data.user) {
                    throw new Error(
                        "INVALID_RECOVERY_SESSION"
                    );
                }

                recoveryUserId = data.user.id;

                token = null;

                verifyButton.classList.add(
                    "d-none"
                );

                form.classList.remove("d-none");

                clearMessage();

                password.focus();

            } catch {
                showMessage(
                    "The recovery link could not be verified. It may have expired or already been used. Request a new link."
                );
            } finally {
                setButtonLoading(
                    verifyButton,
                    false
                );
            }
        }
    );

    form.addEventListener("submit", async event => {
        event.preventDefault();

        clearMessage();

        if (!recoveryUserId) {
            showMessage(
                "Verify your recovery link before continuing."
            );

            return;
        }

        const valid = validateFields([
            {
                input: password,

                error: validatePassword(
                    password.value
                )
            },
            {
                input: confirmation,

                error: validatePasswordConfirmation(
                    password.value,
                    confirmation.value
                )
            }
        ]);

        if (!valid) {
            return;
        }

        setButtonLoading(
            resetButton,
            true,
            "Updating password..."
        );

        try {
            const client = requireSupabase();

            const {
                data: { user },
                error: userError
            } = await client.auth.getUser();

            if (
                userError ||
                user?.id !== recoveryUserId
            ) {
                showMessage(
                    "Your recovery session is no longer valid. Request a new recovery link."
                );

                return;
            }

            const { error } =
                await client.auth.updateUser({
                    password: password.value
                });

            if (error) {
                throw error;
            }

            form.reset();

            recoveryUserId = null;

            form.classList.add("d-none");

            const { error: logoutError } =
                await client.auth.signOut({
                    scope: "global"
                });

            if (logoutError) {
                showMessage(
                    "Your password was updated, but not all sessions could be signed out. Please sign out manually.",
                    "warning"
                );

                return;
            }

            window.location.replace(
                "login.html?reason=password_updated"
            );

        } catch (error) {
            showMessage(
                getAuthError(error)
            );
        } finally {
            setButtonLoading(
                resetButton,
                false
            );
        }
    });
}

/* =========================================
   INITIALIZE AUTHENTICATION PAGE
========================================= */

async function initializeAuthentication() {
    renderBrandPanel();

    renderPasswordRequirements();

    initializePasswordToggles();

    initializePasswordStrength(
        byId("password")
    );

    initializeFieldFeedback();

    let token = null;

    if (page === "verify-email") {
        token = getEmailLinkToken("email");
    }

    if (page === "reset-password") {
        token = getEmailLinkToken("recovery");
    }

    try {
        requireSupabase();

        if (page === "login" || page === "register") {
            const redirected =
                await redirectAuthenticatedUser();

            if (redirected) {
                return;
            }
        }

        switch (page) {
            case "register":
                await initializeRegistration();
                break;

            case "login":
                initializeLogin();
                break;

            case "forgot-password":
                initializeForgotPassword();
                break;

            case "reset-password":
                initializeResetPassword(token);
                break;

            case "verify-email":
                initializeEmailVerification(token);
                break;

            default:
                showMessage(
                    "This authentication page is unavailable."
                );
        }

    } catch (error) {
        showMessage(
            getAuthError(error)
        );
    }
}

initializeAuthentication();