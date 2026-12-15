"use client";
import { useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { useSuperadmin, Panel, Table, Empty } from "../shell";
import { subscriptionPlan } from "../../lib/subscription-plan";
import { pharmacyPath } from "../../lib/routes";
import CreateBusiness from "../create-business";
export default function Pharmacies() {
  const { data, update } = useSuperadmin();
  const [query, setQuery] = useState(""),
    [status, setStatus] = useState("all"),
    [creating, setCreating] = useState(false);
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
  return (
    <>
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
                <span>
                  {data.subscriptionPlan?.name || subscriptionPlan.name}
                </span>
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
                  <Link className="table-link" href={pharmacyPath(s.id)}>
                    View details
                  </Link>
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
    </>
  );
}
