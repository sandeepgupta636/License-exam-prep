import Link from "next/link";
import { adminLogin } from "./actions";
import styles from "../../login/login.module.css";

export const instant = false;

export default async function AdminLoginPage({
  searchParams,
}: PageProps<"/admin/login">) {
  const params = await searchParams;
  return <main className={styles.page}>
    <section className={styles.introPanel}>
      <Link className={styles.brand} href="/">NEC <strong>Prep</strong></Link>
      <div className={styles.introCopy}><span className={styles.eyebrow}>ADMINISTRATION</span><h1>Administrator sign in</h1><p>Sign in to manage NEC Prep securely.</p></div>
      <p className={styles.panelFooter}>Administrator accounts only.</p>
    </section>
    <section className={styles.formPanel}>
      <div className={styles.formContainer}>
        <div className={styles.formHeading}><span className={styles.eyebrow}>ADMIN PORTAL</span><h2>Log in as administrator</h2><p>This sign-in stays separate from student sessions.</p></div>
        {params.error ? <p className={styles.formError} role="alert">Sign-in failed. Check your administrator email and password.</p> : null}
        <form action={adminLogin} className={styles.form}>
          <div className={styles.field}><label htmlFor="admin-email">Email address</label><input autoComplete="username" id="admin-email" name="email" type="email" required /></div>
          <div className={styles.field}><label htmlFor="admin-password">Password</label><input autoComplete="current-password" id="admin-password" name="password" type="password" required /></div>
          <button className={styles.submitButton} type="submit">Log in to admin</button>
        </form>
        <p className={styles.registerPrompt}><Link href="/login">Student login</Link></p>
      </div>
    </section>
  </main>;
}
