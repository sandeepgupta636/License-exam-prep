"use client";

import { useActionState, useEffect, useRef } from "react";
import { startSubscriptionCheckout, type CheckoutState } from "@/lib/payments/actions";
import styles from "../student-portal.module.css";

const initialState: CheckoutState = { kind: "idle" };

export function SubscriptionCheckoutForm({
  planCode,
  gateways,
  available,
}: {
  planCode: string;
  gateways: Array<{ code: string; name: string }>;
  available: boolean;
}) {
  const [state, formAction, pending] = useActionState(startSubscriptionCheckout, initialState);
  const providerForm = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.kind !== "checkout" || !state.target) return;
    if (state.target.kind === "redirect") {
      window.location.assign(state.target.url);
      return;
    }
    providerForm.current?.submit();
  }, [state]);

  const target = state.kind === "checkout" ? state.target : undefined;
  return (
    <>
      <form action={formAction} className={styles.subscriptionCheckout}>
        <input type="hidden" name="planCode" value={planCode} />
        <label className={styles.checkoutField}>
          License / specialization
          <input name="licenseKey" type="text" maxLength={80} required placeholder="e.g. Computer Engineering" />
        </label>
        {gateways.length ? (
          <label className={styles.checkoutField}>
            Payment method
            <select name="gatewayCode" defaultValue={gateways[0].code}>
              {gateways.map((gateway) => <option key={gateway.code} value={gateway.code}>{gateway.name}</option>)}
            </select>
          </label>
        ) : null}
        <button className={available && gateways.length ? styles.checkoutButton : styles.disabledButton} type="submit" disabled={!available || !gateways.length || pending}>
          {pending ? "Connecting…" : available && gateways.length ? "Continue to payment" : "Checkout unavailable"}
        </button>
        {state.kind === "error" ? <p className={styles.checkoutError} role="alert">{state.message}</p> : null}
      </form>
      {target?.kind === "form" ? (
        <form ref={providerForm} action={target.url} method="POST" className={styles.hiddenProviderForm} aria-hidden="true">
          {Object.entries(target.fields ?? {}).map(([key, value]) => <input key={key} type="hidden" name={key} value={value} />)}
        </form>
      ) : null}
    </>
  );
}
