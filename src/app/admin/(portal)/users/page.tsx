import { Suspense } from "react";
import { getAdminUsers } from "@/lib/admin/data";
import { UserRoleForm } from "../admin-forms";
import styles from "../admin-portal.module.css";

export const instant = false;

function UsersLoading() {
  return <div className={styles.loading}>Loading user accounts...</div>;
}

export default function AdminUsersPage() {
  return (
    <Suspense fallback={<UsersLoading />}>
      <UserManagement />
    </Suspense>
  );
}

async function UserManagement() {
  const users = await getAdminUsers();

  return (
    <>
      <header className={styles.pageHeader}>
        <div>
          <p className={styles.eyebrow}>ACCOUNT DIRECTORY</p>
          <h1 className={styles.pageTitle}>Users &amp; roles</h1>
          <p className={styles.description}>
            Manage account permissions. Public sign-up and Google sign-in always
            create student accounts; only existing administrators can assign
            admin access here.
          </p>
        </div>
      </header>

      <section className={styles.panel} aria-labelledby="user-directory-heading">
        <div className={styles.panelHeader}>
          <h2 className={styles.panelTitle} id="user-directory-heading">
            Latest accounts ({users.length})
          </h2>
          <span className={styles.userSecondary}>Up to 100 most recent</span>
        </div>
        {users.length ? (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Account</th>
                  <th>Joined</th>
                  <th>Attempts</th>
                  <th>Role</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <span className={styles.userPrimary}>
                        {user.name || "Unnamed account"}
                      </span>
                      <span className={styles.userSecondary}>
                        {user.email || "No email address"}
                      </span>
                    </td>
                    <td>{user.createdAt.toLocaleDateString("en-NP")}</td>
                    <td>{user._count.quizAttempts}</td>
                    <td>
                      <UserRoleForm userId={user.id} role={user.role} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className={styles.emptyState}>No user accounts found.</div>
        )}
      </section>
    </>
  );
}
