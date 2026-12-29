import { Suspense } from "react";
import { io } from "next/cache";
import { requireRole } from "@/lib/auth/authorization";
import { StudentSectionPage } from "../section-page";
import styles from "../student-portal.module.css";

function ProfileLoading() {
  return <p>Loading your profile...</p>;
}

async function ProfileDetails() {
  await io();
  const user = await requireRole("STUDENT");

  return (
    <div className={styles.profileCard}>
      <dl className={styles.profileRows}>
        <div className={styles.profileRow}>
          <dt>Name</dt>
          <dd>{user.name || "Not provided"}</dd>
        </div>
        <div className={styles.profileRow}>
          <dt>Email</dt>
          <dd>{user.email || "Not provided"}</dd>
        </div>
        <div className={styles.profileRow}>
          <dt>Account type</dt>
          <dd>Student</dd>
        </div>
      </dl>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <StudentSectionPage
      eyebrow="ACCOUNT"
      title="Profile"
      description="Review the account details associated with your NEC Prep login."
      emptyTitle="Student account"
      emptyDescription="Your account details are private and visible only to you."
    >
      <Suspense fallback={<ProfileLoading />}>
        <ProfileDetails />
      </Suspense>
    </StudentSectionPage>
  );
}
