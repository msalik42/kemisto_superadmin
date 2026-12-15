"use client";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useSuperadmin, Panel } from "../shell";
import { subscriptionPlan } from "../../lib/subscription-plan";
import BusinessStoreLimit from "../business-store-limit";
export default function PharmacyDetails({ id }: { id: string }) {
  const { data } = useSuperadmin();
  const selected = data.stores.find((s) => s.id === id);
  if (!selected)
    return (
      <Panel title="Pharmacy not found">
        <p>This pharmacy is unavailable or has been removed.</p>
        <Link href="/pharmacies" className="table-link">
          Back to pharmacies
        </Link>
      </Panel>
    );
  return (
    <>
      <Link className="table-link" href="/pharmacies">
        <ArrowLeft size={17} aria-hidden="true" />
        Back to pharmacies
      </Link>
      <Panel title={selected.name}>
        {data.businesses?.find((b) => b.id === selected.businessId) && (
          <BusinessStoreLimit
            business={data.businesses.find(
              (b) => b.id === selected.businessId,
            )!}
          />
        )}
        <p>
          {selected.address}, {selected.city}
        </p>
        <p>
          {selected.phone} | {selected.email}
        </p>
        <p>
          {selected.medicines.length} medicines | {selected.staff.length} staff
          | {selected.licences.length} licences | {selected.pharmacists.length}{" "}
          pharmacists
        </p>
        <p>
          Website {selected.slug}.kemisto.com |{" "}
          {data.subscriptionPlan?.name || subscriptionPlan.name} plan
        </p>
      </Panel>
    </>
  );
}
