"use client";

import Link from "next/link";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { GoogleIcon } from "@/components/google-icon";
import { loginSchema } from "@/lib/auth/validation";
import styles from "./login.module.css";

type FieldErrors = {
  email?: string;
  password?: string;
};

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

  return "Google sign-in could not be completed. Try again or use email and password.";
}

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState<"credentials" | "google" | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [dismissOAuthError, setDismissOAuthError] = useState(false);

  const oauthError = dismissOAuthError
    ? null
    : getOAuthErrorMessage(searchParams.get("error"));
  const visibleError = formError ?? oauthError;

  async function handleCredentialsSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setDismissOAuthError(true);

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if ((field === "email" || field === "password") && !nextErrors[field]) {
          nextErrors[field] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setPending("credentials");

    try {
      const result = await signIn("credentials", {
        email: parsed.data.email,
        password: parsed.data.password,
        redirect: false,
        redirectTo: "/dashboard",
      });

      if (!result.ok) {
        setFormError(
          result.code === "rate_limited"
            ? "Too many sign-in attempts. Please wait 15 minutes before trying again."
            : "Invalid email or password.",
        );
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    } catch (error) {
      console.error("Email/password sign-in request failed.", error);
      setFormError("Sign-in is temporarily unavailable. Please try again.");
    } finally {
      setPending(null);
    }
  }

  async function handleGoogleSignIn() {
    setFormError(null);
    setDismissOAuthError(true);
    setPending("google");

    try {
      await signIn("google", { redirectTo: "/dashboard" });
    } catch (error) {
      console.error("Google sign-in request failed.", error);
      setFormError("Google sign-in is temporarily unavailable. Please try again.");
      setPending(null);
    }
  }

  return (
    <div className={styles.formBody}>
      <form className={styles.form} onSubmit={handleCredentialsSubmit} noValidate>
        <div className={styles.field}>
          <label htmlFor="email">Email address</label>
          <input
            autoComplete="username"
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
          <div className={styles.labelRow}>
            <label htmlFor="password">Password</label>
            <Link href="/forgot-password">Forgot password?</Link>
          </div>
          <div className={styles.passwordInput}>
            <input
              autoComplete="current-password"
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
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
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className={styles.visibilityButton}
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              disabled={pending !== null}
            >
              <EyeIcon visible={showPassword} />
            </button>
          </div>
          {fieldErrors.password ? (
            <span className={styles.fieldError} id="password-error">
              {fieldErrors.password}
            </span>
          ) : null}
        </div>

        {visibleError ? (
          <p className={styles.formError} role="alert">
            {visibleError}
          </p>
        ) : null}

        <button
          className={styles.submitButton}
          type="submit"
          disabled={pending !== null}
          aria-busy={pending === "credentials"}
        >
          {pending === "credentials" ? "Signing in..." : "Log in"}
        </button>
      </form>

      <div className={styles.divider}>
        <span />
        <span>or continue with</span>
        <span />
      </div>

      <button
        className={styles.googleButton}
        type="button"
        onClick={handleGoogleSignIn}
        disabled={pending !== null}
        aria-busy={pending === "google"}
      >
        <GoogleIcon className={styles.googleIcon} />
        {pending === "google" ? "Connecting to Google..." : "Continue with Google"}
      </button>

      <p className={styles.registerPrompt}>
        New to NEC Prep? <Link href="/register">Create an account</Link>
      </p>
      <p className={styles.registerPrompt}>
        Administrator? <Link href="/admin/login">Use the admin login</Link>
      </p>
      <p className={styles.termsNote}>
        By continuing, you agree to use NEC Prep responsibly.
      </p>
    </div>
  );
}
