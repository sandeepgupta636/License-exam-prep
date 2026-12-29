import { getAvailableSubscriptionPlans } from "@/lib/admin/billing";
import { SubscriptionCheckoutForm } from "./checkout-form";
import { StudentSectionPage } from "../section-page";
import styles from "../student-portal.module.css";

export const instant = false;

export default async function SubscriptionPage({ searchParams }: PageProps<"/student/subscription">) {
  const params = await searchParams;
  const { plans, gateways } = await getAvailableSubscriptionPlans();
  return (
    <StudentSectionPage
      eyebrow="PREMIUM ACCESS"
      title="Subscription"
      description={gateways.length
        ? "Choose an enabled plan, enter the license you are preparing for, and continue to verified checkout."
        : "Plans and prices reflect the current administrator settings. Checkout is unavailable until a configured payment gateway is enabled."}
      emptyTitle="No plans are currently available"
      emptyDescription="Please check back later. An administrator must enable a plan before it appears here."
    >
      {params.payment ? (
        <p className={params.payment === "success" ? styles.checkoutSuccess : styles.checkoutError} role="status">
          {params.payment === "success"
            ? "Payment verified. Your subscription is active."
            : params.payment === "pending"
              ? "Payment is still being verified. Check your subscription again shortly."
              : "Payment was not completed. You can safely try again."}
        </p>
      ) : null}
      {plans.length ? (
        <div className={styles.plans}>
          {plans.map((plan) => (
            <article
              className={`${styles.planCard}${plan.code === "THREE_MONTHS" ? ` ${styles.planCardFeatured}` : ""}`}
              key={plan.id}
            >
              <h2>{plan.name}</h2>
              <p className={styles.planPrice}>
                {plan.pricePaisa === null
                  ? "Price not configured"
                  : `NPR ${(plan.pricePaisa / 100).toFixed(2)}`}
                <small> / {plan.days} days</small>
              </p>
              <p>{plan.discountPercent}% off</p>
              <SubscriptionCheckoutForm planCode={plan.code} gateways={gateways} available={plan.pricePaisa !== null} />
            </article>
          ))}
        </div>
      ) : null}
    </StudentSectionPage>
  );
}
