import { getBillingAdminData } from "@/lib/admin/billing";
import { SubscriptionActionForm, PlanToggle, BasePriceForm, DiscountForm } from "../billing/forms";
import styles from "../admin-portal.module.css";

export const instant = false;

export default async function AdminSubscriptionsPage() {
  const data = await getBillingAdminData();
  return <>
    <header className={styles.pageHeader}><div><p className={styles.eyebrow}>PREMIUM ACCESS</p><h1 className={styles.pageTitle}>Subscription management</h1><p className={styles.description}>Access is scoped to each license or specialization. Manual activation is recorded in the admin audit history; paid activation must wait for verified payment integration.</p></div></header>
    <section className={styles.panel} aria-labelledby="plan-heading"><div className={styles.panelHeader}><h2 className={styles.panelTitle} id="plan-heading">Plans and shared price policy</h2><span className={styles.userSecondary}>Base price applies to every license</span></div>
      <p className={styles.notice}>All license categories share one base price. Discounts apply to future purchases; saved subscription and payment snapshots keep their original price and discount.</p>
      <BasePriceForm pricePaisa={data.basePricePaisa} />
      <div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>Plan</th><th>Validity</th><th>Discount</th><th>Final price</th><th>Status</th></tr></thead><tbody>{data.plans.map((plan) => <tr key={plan.id}><td>{plan.name}</td><td>{plan.days} days</td><td><DiscountForm code={plan.code} discountPercent={plan.discountPercent} /></td><td>{plan.pricePaisa === null ? "Not configured" : `NPR ${(plan.pricePaisa / 100).toFixed(2)}`}</td><td><PlanToggle code={plan.code} enabled={plan.enabled} /></td></tr>)}</tbody></table></div>
    </section>
    <section className={styles.panel} aria-labelledby="activate-heading"><div className={styles.panelHeader}><h2 className={styles.panelTitle} id="activate-heading">Manual activation</h2></div><p className={styles.description}>Use only for an authorized manual grant after independently confirming the payment. Starts immediately and does not depend on exam dates.</p><SubscriptionActionForm /></section>
    <section className={styles.panel} aria-labelledby="subscription-list"><div className={styles.panelHeader}><h2 className={styles.panelTitle} id="subscription-list">Subscriptions</h2><span className={styles.userSecondary}>Latest {data.subscriptions.length}</span></div>
      {data.subscriptions.length ? <div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>Student</th><th>License / specialization</th><th>Plan</th><th>Payment</th><th>Start</th><th>Expires</th><th>Status</th><th>Actions</th></tr></thead><tbody>{data.subscriptions.map((subscription) => <tr key={subscription.id}><td>{subscription.student.name || subscription.student.email || "Student"}<br /><span className={styles.userSecondary}>{subscription.student.email}</span></td><td>{subscription.licenseKey}</td><td>{subscription.plan.name}</td><td>{subscription.payment?.status ?? "Manual"}</td><td>{subscription.startAt.toLocaleDateString("en-NP")}</td><td>{subscription.expiresAt.toLocaleDateString("en-NP")}</td><td>{subscription.status}</td><td><SubscriptionActionForm subscription={{ id: subscription.id, email: subscription.student.email ?? "", licenseKey: subscription.licenseKey, planCode: subscription.plan.code }} /></td></tr>)}</tbody></table></div> : <div className={styles.emptyState}>No subscriptions have been created.</div>}
    </section>
    <section className={styles.panel} aria-labelledby="subscription-audit"><div className={styles.panelHeader}><h2 className={styles.panelTitle} id="subscription-audit">Admin action history</h2></div>
      {data.auditLogs.length ? <div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>Action</th><th>Admin</th><th>Target</th><th>Date</th></tr></thead><tbody>{data.auditLogs.map((entry) => <tr key={entry.id}><td>{entry.action}</td><td>{entry.admin.email ?? "Administrator"}</td><td>{entry.entityType} · {entry.entityId}</td><td>{entry.createdAt.toLocaleString("en-NP")}</td></tr>)}</tbody></table></div> : <div className={styles.emptyState}>No admin actions recorded yet.</div>}
    </section>
  </>;
}
