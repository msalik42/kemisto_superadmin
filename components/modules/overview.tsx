"use client";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useSuperadmin, Panel } from "../shell";
import { money } from "../../lib/data";
export default function Overview() {
  const { data } = useSuperadmin();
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
      <Panel title="Manage your platform">
        <div className="overview-links">
          {[
            [
              "/pharmacies",
              "Pharmacies",
              "Manage businesses, websites and store allowances.",
            ],
            [
              "/partner-applications",
              "Partner applications",
              "Review applicants and record interview decisions.",
            ],
            [
              "/support",
              "Support queue",
              "Respond to requests from pharmacy owners.",
            ],
            [
              "/payments",
              "Payment requests",
              "Review and record externally verified payments.",
            ],
          ].map(([href, title, description]) => (
            <Link href={href} key={href}>
              <span>
                <strong>{title}</strong>
                <span>{description}</span>
              </span>
              <ArrowUpRight size={18} aria-hidden="true" />
            </Link>
          ))}
        </div>
      </Panel>
    </>
  );
}
