"use client";

import Link from "next/link";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { GoogleIcon } from "@/components/google-icon";
import { registrationSchema } from "@/lib/auth/validation";
import styles from "../login/login.module.css";

type FieldErrors = {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
};

const responseSchema = z.object({
  error: z.string().optional(),
  errors: z
    .object({
      name: z.string().optional(),
      email: z.string().optional(),
      password: z.string().optional(),
      confirmPassword: z.string().optional(),
    })
    .optional(),
});

function EyeIcon({ visible }: { visible: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
      <path
        d="M2.5 12s3.4-6 9.5-6 9.5 6 9.5 6-3.4 6-9.5 6-9.5-6-9.5-6Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="2.7" stroke="currentColor" strokeWidth="1.6" />
      {visible ? (
        <path
          d="m4 4 16 16"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      ) : null}
    </svg>
  );
}

function getOAuthErrorMessage(error: string | null): string | null {
  if (!error) {
    return null;
  }
  if (error === "OAuthAccountNotLinked") {
    return "This email already has an account. Sign in using the method you used originally.";
  }
  if (error === "AccessDenied") {
    return "Google sign-up was cancelled. Try again or create an account with email.";
  }
  return "Google sign-up could not be completed. Try again or create an account with email.";
}

export default function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [pending, setPending] = useState<"email" | "google" | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [accountCreated, setAccountCreated] = useState(false);
  const [dismissOAuthError, setDismissOAuthError] = useState(false);

  const visibleError =
    formError ??
    (dismissOAuthError ? null : getOAuthErrorMessage(searchParams.get("error")));

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setAccountCreated(false);
    setDismissOAuthError(true);

    const parsed = registrationSchema.safeParse({
      name,
      email,
      password,
      confirmPassword,
    });
    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (
          (field === "name" ||
            field === "email" ||
            field === "password" ||
            field === "confirmPassword") &&
          !nextErrors[field]
        ) {
          nextErrors[field] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setPending("email");
    let created = false;

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      let apiError: string | undefined;
      let apiFieldErrors: FieldErrors | undefined;
      if (response.headers.get("content-type")?.includes("application/json")) {
        const result = responseSchema.safeParse(await response.json());
        if (result.success) {
          apiError = result.data.error;
          apiFieldErrors = result.data.errors;
        }
      }

      if (!response.ok) {
        setFieldErrors(apiFieldErrors ?? {});
        setFormError(apiError ?? "Sign-up is temporarily unavailable. Please try again.");
        return;
      }

      created = true;
      setAccountCreated(true);
      const signInResult = await signIn("credentials", {
        email: parsed.data.email,
        password: parsed.data.password,
        redirect: false,
        redirectTo: "/dashboard",
      });

      if (!signInResult?.ok) {
        setFormError(
          "Your account was created, but automatic sign-in did not finish. Log in using your new email and password.",
        );
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    } catch (error) {
      console.error("Email registration request failed.", error);
      setFormError(
        created
          ? "Your account was created, but automatic sign-in did not finish. Log in using your new email and password."
          : "Sign-up is temporarily unavailable. Please try again.",
      );
    } finally {
      setPending(null);
    }
  }

  async function handleGoogleSignUp() {
    setFormError(null);
    setDismissOAuthError(true);
    setPending("google");
    try {
      await signIn("google", { redirectTo: "/dashboard" });
    } catch (error) {
      console.error("Google sign-up request failed.", error);
      setFormError("Google sign-up is temporarily unavailable. Please try again.");
      setPending(null);
    }
  }

  return (
    <div className={styles.formBody}>
      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <div className={styles.field}>
          <label htmlFor="name">Full name</label>
          <input
            autoComplete="name"
            id="name"
            name="name"
            type="text"
            placeholder="Your name"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setFieldErrors((current) => ({ ...current, name: undefined }));
            }}
            aria-invalid={Boolean(fieldErrors.name)}
            aria-describedby={fieldErrors.name ? "name-error" : undefined}
            disabled={pending !== null}
          />
          {fieldErrors.name ? (
            <span className={styles.fieldError} id="name-error">
              {fieldErrors.name}
            </span>
          ) : null}
        </div>

        <div className={styles.field}>
          <label htmlFor="email">Email address</label>
          <input
            autoComplete="email"
            id="email"
            name="email"
            type="email"
            inputMode="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setFieldErrors((current) => ({ ...current, email: undefined }));
            }}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? "email-error" : undefined}
            disabled={pending !== null}
          />
          {fieldErrors.email ? (
            <span className={styles.fieldError} id="email-error">
              {fieldErrors.email}
            </span>
          ) : null}
        </div>

        <div className={styles.field}>
          <label htmlFor="password">Password</label>
          <div className={styles.passwordInput}>
            <input
              autoComplete="new-password"
              id="password"
              name="password"
              type={showPasswords ? "text" : "password"}
              placeholder="At least 8 characters"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setFieldErrors((current) => ({ ...current, password: undefined }));
              }}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={fieldErrors.password ? "password-error" : undefined}
              disabled={pending !== null}
            />
            <button
              aria-label={showPasswords ? "Hide passwords" : "Show passwords"}
              aria-pressed={showPasswords}
              className={styles.visibilityButton}
              type="button"
              onClick={() => setShowPasswords((visible) => !visible)}
              disabled={pending !== null}
            >
              <EyeIcon visible={showPasswords} />
            </button>
          </div>
          {fieldErrors.password ? (
            <span className={styles.fieldError} id="password-error">
              {fieldErrors.password}
            </span>
          ) : null}
        </div>

        <div className={styles.field}>
          <label htmlFor="confirmPassword">Confirm password</label>
          <div className={styles.passwordInput}>
            <input
              autoComplete="new-password"
              id="confirmPassword"
              name="confirmPassword"
              type={showPasswords ? "text" : "password"}
              placeholder="Enter your password again"
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value);
                setFieldErrors((current) => ({
                  ...current,
                  confirmPassword: undefined,
                }));
              }}
              aria-invalid={Boolean(fieldErrors.confirmPassword)}
              aria-describedby={
                fieldErrors.confirmPassword ? "confirm-password-error" : undefined
              }
              disabled={pending !== null}
            />
            <button
              aria-label={showPasswords ? "Hide passwords" : "Show passwords"}
              aria-pressed={showPasswords}
              className={styles.visibilityButton}
              type="button"
              onClick={() => setShowPasswords((visible) => !visible)}
              disabled={pending !== null}
            >
              <EyeIcon visible={showPasswords} />
            </button>
          </div>
          {fieldErrors.confirmPassword ? (
            <span className={styles.fieldError} id="confirm-password-error">
              {fieldErrors.confirmPassword}
            </span>
          ) : null}
        </div>

        {visibleError ? (
          <p className={styles.formError} role="alert">
            {visibleError}
          </p>
        ) : null}

        {accountCreated ? (
          <p className={styles.successMessage} role="status">
            Account created. <Link href="/login">Log in here</Link> if automatic sign-in did not finish.
          </p>
        ) : null}

        <button
          className={styles.submitButton}
          type="submit"
          disabled={pending !== null}
          aria-busy={pending === "email"}
        >
          {pending === "email" ? "Creating your account..." : "Create account"}
        </button>
      </form>

      <div className={styles.divider}>
        <span />
        <span>or sign up with</span>
        <span />
      </div>

      <button
        className={styles.googleButton}
        type="button"
        onClick={handleGoogleSignUp}
        disabled={pending !== null}
        aria-busy={pending === "google"}
      >
        <GoogleIcon className={styles.googleIcon} />
        {pending === "google" ? "Connecting to Google..." : "Continue with Google"}
      </button>

      <p className={styles.registerPrompt}>
        Already have an account? <Link href="/login">Log in</Link>
      </p>
      <p className={styles.termsNote}>
        Public accounts are created as students. Admin access is assigned separately.
      </p>
    </div>
  );
}
