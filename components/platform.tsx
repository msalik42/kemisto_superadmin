"use client";
import { useState } from "react";
import { useSuperadmin, Panel, Table, Empty } from "./shell";
import { money, plans, stamp } from "../lib/data";
import { Plus } from "lucide-react";
import PartnerApplications from "./partner-applications";
import CreateBusiness from "./create-business";
export function Platform() {
  const { data, update } = useSuperadmin(),
    [query, setQuery] = useState(""),
    [status, setStatus] = useState("all"),
    [selectedId, setSelectedId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const selected = data.stores.find((s) => s.id === selectedId);
  const stores = data.stores.filter(
    (s) =>
      (s.name + " " + s.city + " " + s.slug)
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (status === "all" ||
        (status === "suspended"
          ? s.suspended
          : status === "published"
            ? s.published && !s.suspended
            : !s.published)),
  );
  const receipts = data.invoices
    .filter((i) => i.status.startsWith("Paid - "))
    .reduce((sum, i) => sum + i.amount, 0);
  return (
    <>
      <div className="demo-metrics">
        {[
          [data.stores.length, "Pharmacies"],
          [
            data.stores.filter((s) => s.published && !s.suspended).length,
            "Published websites",
          ],
          [
            data.tickets.filter((t) => t.status === "Open").length,
            "Open support requests",
          ],
          [money(receipts), "Confirmed payment total"],
        ].map(([value, label]) => (
          <section key={label}>
            <p>{label}</p>
            <strong>{value}</strong>
          </section>
        ))}
      </div>
      <PartnerApplications />
      <Panel
        title="Pharmacies"
        action={
          <button
            type="button"
            className="provision-primary create-business-trigger"
            onClick={() => setCreating(true)}
          >
            <Plus size={18} aria-hidden="true" />
            Create business account
          </button>
        }
      >
        <div className="filters">
          <label>
            Find a pharmacy
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Name, city or subdomain"
            />
          </label>
          <label>
            Website status
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="all">All pharmacies</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
              <option value="suspended">Suspended</option>
            </select>
          </label>
        </div>
        <Table head={["Pharmacy", "Website", "Plan", "Status", "Actions"]}>
          {stores.map((s) => (
            <tr key={s.id}>
              <th>
                {s.name}
                <small>{s.city}</small>
              </th>
              <td>{s.slug}.kemisto.com</td>
              <td>
                <select
                  aria-label={"Plan for " + s.name}
                  value={s.plan}
                  onChange={(e) =>
                    update(
                      (d) => ({
                        ...d,
                        stores: d.stores.map((row) =>
                          row.id === s.id
                            ? { ...row, plan: e.target.value }
                            : row,
                        ),
                      }),
                      "Pharmacy plan updated.",
                    )
                  }
                >
                  {plans.map((p) => (
                    <option key={p.name}>{p.name}</option>
                  ))}
                </select>
              </td>
              <td>
                <span
                  className={s.suspended ? "status-tag warning" : "status-tag"}
                >
                  {s.suspended
                    ? "Suspended"
                    : s.published
                      ? "Published"
                      : "Draft"}
                </span>
              </td>
              <td>
                <div className="button-row">
                  <button
                    className="quiet"
                    onClick={() => {
                      setSelectedId(s.id);
                    }}
                  >
                    View details
                  </button>
                  <button
                    className="quiet danger"
                    onClick={() => {
                      if (
                        confirm(
                          (s.suspended ? "Restore " : "Suspend ") +
                            s.name +
                            "?",
                        )
                      )
                        update(
                          (d) => ({
                            ...d,
                            stores: d.stores.map((row) =>
                              row.id === s.id
                                ? { ...row, suspended: !row.suspended }
                                : row,
                            ),
                          }),
                          s.suspended
                            ? "Pharmacy restored."
                            : "Pharmacy suspended.",
                        );
                    }}
                  >
                    {s.suspended ? "Restore" : "Suspend"}
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </Table>
        {!stores.length && <Empty>No pharmacies match these filters.</Empty>}
      </Panel>
      {creating && <CreateBusiness onClose={() => setCreating(false)} />}
      {selected && (
        <Panel
          title={selected.name}
          action={
            <button className="quiet" onClick={() => setSelectedId(null)}>
              Close details
            </button>
          }
        >
          <p>
            {selected.address}, {selected.city}
          </p>
          <p>
            {selected.phone} | {selected.email}
          </p>
          <p>
            {selected.medicines.length} medicines | {selected.staff.length}{" "}
            staff | {selected.licences.length} licences |{" "}
            {selected.pharmacists.length} pharmacists
          </p>
          <p>
            Website {selected.slug}.kemisto.com | {selected.plan} plan
          </p>
        </Panel>
      )}
      <Panel title="Support queue">
        <Table head={["Pharmacy", "Request", "Status", "Action"]}>
          {data.tickets.map((t) => (
            <tr key={t.id}>
              <td>{data.stores.find((s) => s.id === t.storeId)?.name}</td>
              <th>
                {t.subject}
                <small>{t.message}</small>
              </th>
              <td>{t.status}</td>
              <td>
                <button
                  className="quiet"
                  onClick={() =>
                    update(
                      (d) => ({
                        ...d,
                        tickets: d.tickets.map((row) =>
                          row.id === t.id
                            ? {
                                ...row,
                                status:
                                  row.status === "Open" ? "Resolved" : "Open",
                              }
                            : row,
                        ),
                      }),
                      "Support request updated.",
                    )
                  }
                >
                  {t.status === "Open" ? "Mark resolved" : "Reopen"}
                </button>
              </td>
            </tr>
          ))}
        </Table>
      </Panel>
      <Panel title="Payment requests">
        <p>
          Confirm a payment only after checking its external receipt. This
          records the reference and activates the requested plan.
        </p>
        <Table head={["Pharmacy", "Plan", "Amount", "Status", "Action"]}>
          {data.invoices.map((invoice) => (
            <tr key={invoice.id}>
              <td>{data.stores.find((s) => s.id === invoice.storeId)?.name}</td>
              <td>{invoice.plan}</td>
              <td>{money(invoice.amount)}</td>
              <td>{invoice.status}</td>
              <td>
                {invoice.status === "Awaiting payment" && (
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
      <div className="demo-grid">
        <Panel title="Subscriptions">
          <Table head={["Plan", "Pharmacies", "Annual price"]}>
            {plans.map((p) => (
              <tr key={p.name}>
                <th>{p.name}</th>
                <td>{data.stores.filter((s) => s.plan === p.name).length}</td>
                <td>{money(p.price)}</td>
              </tr>
            ))}
          </Table>
        </Panel>
        <Panel title="Recent pharmacy activity">
          <ul className="activity-list">
            {data.activity.slice(0, 8).map((a) => (
              <li key={a.id}>
                <span>
                  {data.stores.find((s) => s.id === a.storeId)?.name}
                  <small>{a.action}</small>
                </span>
                <time>{stamp(a.date)}</time>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}
