import Link from "next/link";
import { Suspense } from "react";
import { BrandMark } from "@/components/brand-mark";
import RegisterForm from "./register-form";
import styles from "../login/login.module.css";

export const metadata = {
  title: "Create an account | NEC Prep",
  description: "Create your NEC Prep account and start preparing for your exam.",
};

function RegisterFallback() {
  return <div className={styles.formLoading}>Loading sign-up options...</div>;
}

export default function RegisterPage() {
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
          <span className={styles.eyebrow}>START YOUR JOURNEY</span>
          <h1>Your next big step starts here.</h1>
          <p>Create an account and build a study routine that works for you.</p>
          <ul>
            <li>Practice at your own pace</li>
            <li>Review your learning progress</li>
            <li>Build confidence with every session</li>
          </ul>
        </div>
        <p className={styles.panelFooter}>Focused preparation for learners across Nepal.</p>
      </section>

      <section className={styles.formPanel} aria-labelledby="register-heading">
        <div className={styles.formContainer}>
          <Link className={styles.mobileBrand} href="/" aria-label="NEC Prep home">
            <BrandMark className={styles.brandMark} />
            <span>
              NEC <strong>Prep</strong>
            </span>
          </Link>
          <div className={styles.formHeading}>
            <span className={styles.eyebrow}>GET STARTED</span>
            <h2 id="register-heading">Create your account</h2>
            <p>Sign up with email or continue with your Google account.</p>
          </div>
          <Suspense fallback={<RegisterFallback />}>
            <RegisterForm />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
