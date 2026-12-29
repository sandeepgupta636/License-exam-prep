"use client";

import { useActionState, useState } from "react";
import { initialAdminFormState } from "@/lib/admin/types";
import { manageSubscription, toggleGateway, togglePlan, updateBasePrice, updatePlanDiscount, saveMerchantData, removeMerchantData } from "@/lib/admin/billing-actions";
import styles from "../admin-portal.module.css";

function Message({ message }: { message: { kind: string; message: string } }) {
  if (message.kind === "idle") return null;
  return <p className={`${styles.formMessage} ${message.kind === "success" ? styles.messageSuccess : styles.messageError}`} role="status">{message.message}</p>;
}

export function GatewayToggle({ code, enabled, configured }: { code: string; enabled: boolean; configured: boolean }) {
  const [state, action, pending] = useActionState(toggleGateway, initialAdminFormState);
  return <form action={action} className={styles.billingToggle}>
    <input type="hidden" name="code" value={code} />
    <input type="hidden" name="enabled" value={String(!enabled)} />
    <span className={`${styles.status} ${enabled ? styles.statusPublished : styles.statusDraft}`}>{enabled ? "Enabled" : "Disabled"}</span>
    <button className={enabled ? styles.dangerButton : styles.secondaryButton} disabled={pending || (!enabled && !configured)} type="submit">{pending ? "Saving…" : enabled ? "Disable" : "Enable"}</button>
    {!configured ? <small className={styles.userSecondary}>Server credentials missing</small> : null}
    <Message message={state} />
  </form>;
}

function MerchantConfigForm({
  code,
  mode,
  merchantId,
  providers,
  onCancel,
}: {
  code?: string;
  mode: "test" | "live";
  merchantId?: string;
  providers: Array<{ code: string; name: string }>;
  onCancel: () => void;
}) {
  const [state, action, pending] = useActionState(saveMerchantData, initialAdminFormState);
  return <form action={action} className={styles.merchantConfigForm}>
    {code ? <input name="code" type="hidden" value={code} /> : <label className={styles.billingField}>Provider<select className={styles.select} name="code" defaultValue={providers[0]?.code}>{providers.map((provider) => <option key={provider.code} value={provider.code}>{provider.name}</option>)}</select></label>}
    <input name="mode" type="hidden" value={mode} />
    <span className={styles.billingField}>Environment<strong>{mode === "live" ? "Live" : "Test"}</strong></span>
    <label className={styles.billingField}>Merchant ID / product code<input className={styles.input} name="merchantId" maxLength={120} defaultValue={merchantId ?? ""} placeholder={code === "KHALTI" ? "Optional" : "Required for eSewa"} /></label>
    <label className={styles.billingField}>Secret key<input className={styles.input} name="secretKey" type="password" autoComplete="new-password" maxLength={1000} placeholder="Enter to replace; leave blank to keep" /></label>
    <button className={styles.primaryButton} disabled={pending} type="submit">{pending ? "Saving…" : "Save securely"}</button>
    <button className={styles.secondaryButton} onClick={onCancel} type="button">Cancel</button>
    <Message message={state} />
  </form>;
}

export function MerchantDataManager({
  gateways,
  encryptionReady,
  currentMode,
}: {
  gateways: Array<{ id: string; code: string; name: string; enabled: boolean; configured: boolean; merchantData: { mode: string; clientId: string; secretKey: string } }>;
  encryptionReady: boolean;
  currentMode: "test" | "live";
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const providers = gateways.map(({ code, name }) => ({ code, name }));
  return <>
    <div className={styles.panelHeader}>
      <h2 className={styles.panelTitle}>Merchant Data</h2>
      <button className={styles.primaryButton} disabled={!encryptionReady} onClick={() => setEditing("new")} type="button">+ Add</button>
    </div>
    {!encryptionReady ? <p className={styles.notice}>Set PAYMENT_CREDENTIALS_ENCRYPTION_KEY on the server before saving merchant secrets. Existing environment credentials remain server-only.</p> : null}
    {editing ? <MerchantConfigForm key={editing} code={editing === "new" ? undefined : editing} merchantId={gateways.find((gateway) => gateway.code === editing)?.merchantData.clientId} mode={currentMode} providers={providers} onCancel={() => setEditing(null)} /> : null}
    <div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>SN</th><th>Merchant data</th><th>Provider name</th><th>Is active</th><th>Action</th></tr></thead>
      <tbody>{gateways.map((gateway, index) => <tr key={gateway.id}>
        <td>{index + 1}</td>
        <td><code className={styles.merchantDataCode}>{JSON.stringify(gateway.merchantData)}</code></td>
        <td>{gateway.name}</td>
        <td>{gateway.enabled ? "True" : "False"}</td>
        <td><div className={styles.merchantActions}>
          <button className={styles.secondaryButton} onClick={() => setEditing(gateway.code)} type="button">Edit</button>
          <GatewayToggle code={gateway.code} enabled={gateway.enabled} configured={gateway.configured} />
          <MerchantRemoveForm code={gateway.code} mode={currentMode} />
        </div></td>
      </tr>)}</tbody>
    </table></div>
  </>;
}

function MerchantRemoveForm({ code, mode }: { code: string; mode: "test" | "live" }) {
  const [state, action, pending] = useActionState(removeMerchantData, initialAdminFormState);
  return <form action={action} className={styles.merchantRemoveForm}>
    <input name="code" type="hidden" value={code} /><input name="mode" type="hidden" value={mode} />
    <button className={styles.dangerButton} disabled={pending} type="submit">{pending ? "Removing…" : "Remove"}</button>
    <Message message={state} />
  </form>;
}

export function PlanToggle({ code, enabled }: { code: string; enabled: boolean }) {
  const [state, action, pending] = useActionState(togglePlan, initialAdminFormState);
  return <form action={action} className={styles.billingToggle}>
    <input type="hidden" name="code" value={code} />
    <input type="hidden" name="enabled" value={String(!enabled)} />
    <span className={`${styles.status} ${enabled ? styles.statusPublished : styles.statusDraft}`}>{enabled ? "Available" : "Disabled"}</span>
    <button className={styles.secondaryButton} disabled={pending} type="submit">{enabled ? "Disable" : "Enable"}</button>
    <Message message={state} />
  </form>;
}

export function BasePriceForm({ pricePaisa }: { pricePaisa: number | null }) {
  const [state, action, pending] = useActionState(updateBasePrice, initialAdminFormState);
  return <form action={action} className={styles.billingToggle}>
    <label className={styles.billingField}>Common base price (NPR)<input className={styles.input} name="basePriceNpr" type="number" min="1" max="1000000" step="0.01" defaultValue={pricePaisa === null ? "" : (pricePaisa / 100).toFixed(2)} required /></label>
    <button className={styles.primaryButton} disabled={pending} type="submit">{pending ? "Saving…" : "Save base price"}</button>
    <Message message={state} />
  </form>;
}

export function DiscountForm({ code, discountPercent }: { code: string; discountPercent: number }) {
  const [state, action, pending] = useActionState(updatePlanDiscount, initialAdminFormState);
  return <form action={action} className={styles.billingToggle}>
    <input type="hidden" name="code" value={code} />
    <label className={styles.billingField}>Discount (%)<input className={styles.input} name="discountPercent" type="number" min="0" max="100" step="1" defaultValue={discountPercent} required /></label>
    <button className={styles.secondaryButton} disabled={pending} type="submit">{pending ? "Saving…" : "Save discount"}</button>
    <Message message={state} />
  </form>;
}

export function SubscriptionActionForm({ subscription }: { subscription?: { id: string; email: string; licenseKey: string; planCode: string } }) {
  const [state, action, pending] = useActionState(manageSubscription, initialAdminFormState);
  return <form action={action} className={styles.billingActionForm}>
    {subscription ? <input type="hidden" name="subscriptionId" value={subscription.id} /> : null}
    <label className={styles.billingField}>Student email<input className={styles.input} name="email" type="email" required defaultValue={subscription?.email} /></label>
    <label className={styles.billingField}>License / specialization<input className={styles.input} name="licenseKey" required maxLength={80} defaultValue={subscription?.licenseKey} /></label>
    <label className={styles.billingField}>Plan<select className={styles.select} name="planCode" defaultValue={subscription?.planCode ?? "MONTHLY"}><option value="MONTHLY">Monthly</option><option value="THREE_MONTHS">3 Months</option><option value="YEARLY">Yearly</option></select></label>
    <label className={styles.billingField}>Action<select className={styles.select} name="action" defaultValue={subscription ? "EXTEND" : "ACTIVATE"}>{subscription ? <><option value="ACTIVATE">Activate / renew</option><option value="EXTEND">Extend</option><option value="SUSPEND">Suspend</option><option value="CANCEL">Cancel</option></> : <option value="ACTIVATE">Activate</option>}</select></label>
    <button className={styles.primaryButton} disabled={pending} type="submit">{pending ? "Saving…" : "Apply"}</button>
    <Message message={state} />
  </form>;
}
