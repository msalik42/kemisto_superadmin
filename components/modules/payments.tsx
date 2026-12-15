"use client";
import { useSuperadmin, Panel, Table } from "../shell";
import { money } from "../../lib/data";
export default function Payments() {
  const { data, update } = useSuperadmin();
  return (
    <Panel title="Payment requests">
      <p>
        Confirm a payment only after checking its external receipt. This records
        the reference. Historical tier requests are retained for reference and
        cannot activate an obsolete plan.
      </p>
      <Table head={["Pharmacy", "Plan", "Amount", "Status", "Action"]}>
        {data.invoices.map((invoice) => (
          <tr key={invoice.id}>
            <td>{data.stores.find((s) => s.id === invoice.storeId)?.name}</td>
            <td>{invoice.plan}</td>
            <td>{money(invoice.amount)}</td>
            <td>{invoice.status}</td>
            <td>
              {invoice.status === "Awaiting payment" &&
                invoice.plan === "Kemisto Complete" && (
                  <button
                    className="quiet"
                    onClick={() => {
                      const reference = prompt(
                        "Enter the verified external payment reference:",
                      );
                      if (reference?.trim())
                        void update(
                          (d) => ({
                            ...d,
                            invoices: d.invoices.map((row) =>
                              row.id === invoice.id
                                ? {
                                    ...row,
                                    status: "Paid - " + reference.trim(),
                                  }
                                : row,
                            ),
                          }),
                          "Payment recorded and plan activated.",
                        );
                    }}
                  >
                    Confirm received payment
                  </button>
                )}
            </td>
          </tr>
        ))}
      </Table>
    </Panel>
  );
}
