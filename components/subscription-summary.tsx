"use client";
import { Check } from "lucide-react";
import {
  subscriptionPlan,
  type SubscriptionPlan,
} from "../lib/subscription-plan";
export default function SubscriptionSummary({
  plan = subscriptionPlan,
}: {
  plan?: SubscriptionPlan;
}) {
  const money = (n: number) => "\u20b9" + n.toLocaleString("en-IN");
  return (
    <section className="subscription-summary">
      <h3>{plan.name}</h3>
      <p>One plan. All current features included.</p>
      <div className="subscription-rates">
        <div>
          <span>One-time registration</span>
          <strong>
            {money(plan.registrationFee)}
            <small> /branch</small>
          </strong>
        </div>
        <div>
          <span>First {plan.introductoryMonths} months</span>
          <strong>
            {money(plan.introductoryMonthly)}
            <small> /month</small>
          </strong>
        </div>
        <div>
          <span>From month {plan.introductoryMonths + 1}</span>
          <strong>
            {money(plan.renewalMonthly)}
            <small> /month per branch</small>
          </strong>
        </div>
      </div>
      <p className="subscription-promotion">
        <strong>Limited introductory promotional offer</strong>
        <span>
          First {plan.promotionLimit.toLocaleString("en-IN")} stores only.
          One-time registration fee applies to each branch. Offer eligibility is
          confirmed during onboarding; the offer may be withdrawn for new
          registrations.
        </span>
      </p>
      <ul>
        {plan.features.map((feature) => (
          <li key={feature}>
            <Check size={17} aria-hidden="true" />
            {feature}
          </li>
        ))}
      </ul>
      <p className="subscription-note">
        Billing-software connectors and custom domains are coming soon.
        Additional branches require Kemisto approval and count towards monthly
        renewal charges.
      </p>
    </section>
  );
}
