import { getBillingAdminData } from "@/lib/admin/billing";
import { MerchantDataManager } from "../billing/forms";
import styles from "../admin-portal.module.css";

export const instant = false;

export default async function AdminPaymentsPage() {
  const data = await getBillingAdminData();
  return <>
    <header className={styles.pageHeader}><div><p className={styles.eyebrow}>BILLING</p><h1 className={styles.pageTitle}>Payment management</h1><p className={styles.description}>Manage merchant configuration, control checkout availability, and review verified payment transactions.</p></div></header>
    <section className={styles.panel} aria-label="Payment gateway merchant configuration">
      <MerchantDataManager gateways={data.gateways} encryptionReady={data.credentialEncryptionReady} currentMode={data.paymentMode} />
    </section>
    <section className={styles.panel} aria-labelledby="payment-history"><div className={styles.panelHeader}><h2 className={styles.panelTitle} id="payment-history">Recent transactions</h2><span className={styles.userSecondary}>Latest {data.payments.length}</span></div>
      {data.payments.length ? <div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>Reference</th><th>Student</th><th>Amount</th><th>Gateway</th><th>Status</th><th>Date</th></tr></thead><tbody>{data.payments.map((payment) => <tr key={payment.id}><td>{payment.reference}</td><td>{payment.student.name || payment.student.email || "Student"}</td><td>NPR {(payment.amountPaisa / 100).toFixed(2)}</td><td>{payment.gatewayCode}</td><td>{payment.status}</td><td>{payment.createdAt.toLocaleString("en-NP")}</td></tr>)}</tbody></table></div> : <div className={styles.emptyState}>No payment transactions yet. New checkout attempts will appear here.</div>}
    </section>
  </>;
}
