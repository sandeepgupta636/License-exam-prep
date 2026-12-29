import Link from "next/link";
import { Suspense } from "react";
import { BrandMark } from "@/components/brand-mark";
import LoginForm from "./login-form";
import styles from "./login.module.css";

export const metadata = {
  title: "Log in | NEC Prep",
  description: "Log in to continue preparing with NEC Prep.",
};

function LoginFallback() {
  return <div className={styles.formLoading}>Loading sign-in options...</div>;
}

export default function LoginPage() {
  return (
    <main className={styles.page}>
      <section className={styles.introPanel} aria-label="Welcome to NEC Prep">
        <Link className={styles.brand} href="/" aria-label="NEC Prep home">
          <BrandMark className={styles.brandMark} />
          <span>
            NEC <strong>Prep</strong>
          </span>
        </Link>
        <div className={styles.introCopy}>
          <span className={styles.eyebrow}>YOUR NEXT BIG STEP</span>
          <h1>Dream big. Prepare better.</h1>
          <p>Pick up where you left off and keep moving toward exam day.</p>
          <ul>
            <li>Practice at your own pace</li>
            <li>Review your learning progress</li>
            <li>Build confidence with every session</li>
          </ul>
        </div>
        <p className={styles.panelFooter}>Focused preparation for learners across Nepal.</p>
      </section>

      <section className={styles.formPanel} aria-labelledby="login-heading">
        <div className={styles.formContainer}>
          <Link className={styles.mobileBrand} href="/" aria-label="NEC Prep home">
            <BrandMark className={styles.brandMark} />
            <span>
              NEC <strong>Prep</strong>
            </span>
          </Link>
          <div className={styles.formHeading}>
            <span className={styles.eyebrow}>WELCOME BACK</span>
            <h2 id="login-heading">Log in to your account</h2>
            <p>Continue your preparation and keep your progress on track.</p>
          </div>
          <Suspense fallback={<LoginFallback />}>
            <LoginForm />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
