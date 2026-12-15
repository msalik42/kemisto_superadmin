"use client";
import { useSuperadmin, Panel, Table, Empty } from "../shell";
import SubscriptionSummary from "../subscription-summary";
import { subscriptionRequestSubject } from "../../lib/subscription-plan";
export default function Subscriptions() {
  const { data, update } = useSuperadmin();
  const requests = data.tickets.filter(
    (t) => t.subject === subscriptionRequestSubject,
  );
  return (
    <>
      <Panel title="Subscription plan">
        <SubscriptionSummary plan={data.subscriptionPlan} />
        <p>
          {data.stores.length} registered stores. This is the only current
          subscription plan; monthly renewal is charged per branch.
        </p>
      </Panel>
      <Panel title="Activation requests">
        <p>
          Contact the owner to confirm six-month promotional eligibility,
          payment of the one-time registration fee for each branch. Marking a
          request reviewed records onboarding follow-up only; it does not
          collect payment or activate a paid period.
        </p>
        <Table head={["Pharmacy", "Request", "Status", "Action"]}>
          {requests.map((t) => (
            <tr key={t.id}>
              <th>{data.stores.find((s) => s.id === t.storeId)?.name}</th>
              <td>
                <details>
                  <summary>View onboarding request</summary>
                  <p>{t.message}</p>
                </details>
              </td>
              <td>
                {t.status === "Resolved" ? "Reviewed" : "Awaiting review"}
              </td>
              <td>
                {t.status === "Open" && (
                  <button
                    onClick={() =>
                      update(
                        (d) => ({
                          ...d,
                          tickets: d.tickets.map((r) =>
                            r.id === t.id ? { ...r, status: "Resolved" } : r,
                          ),
                        }),
                        "Subscription request marked reviewed.",
                      )
                    }
                  >
                    Mark reviewed
                  </button>
                )}
              </td>
            </tr>
          ))}
        </Table>
        {!requests.length && (
          <Empty>No subscription activation requests yet.</Empty>
        )}
      </Panel>
    </>
  );
}
