"use client";
import { useEffect, useId, useState, type FormEvent } from "react";
import { Save } from "lucide-react";
import type { BusinessAllowance } from "../lib/data";
import { useSuperadmin } from "./shell";
export default function BusinessStoreLimit({
  business,
}: {
  business: BusinessAllowance;
}) {
  const { update } = useSuperadmin();
  const id = useId();
  const [limit, setLimit] = useState(String(business.storeLimit)),
    [saving, setSaving] = useState(false);
  useEffect(() => {
    setLimit(String(business.storeLimit));
  }, [business.id, business.storeLimit, business.recordVersion]);
  async function save(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await update(
        (data) => ({
          ...data,
          businesses: data.businesses?.map((row) =>
            row.id === business.id
              ? { ...row, storeLimit: Number(limit) }
              : row,
          ),
        }),
        "Business store limit updated.",
      );
    } finally {
      setSaving(false);
    }
  }
  return (
    <section className="business-store-limit" aria-labelledby={id + "-title"}>
      <div>
        <h3 id={id + "-title"}>Business store allowance</h3>
        <p>
          {business.name} / {business.storeCount} registered stores /{" "}
          {business.storeLimit} allowed
        </p>
        <p>
          Includes the original store, draft stores and suspended branches. This
          limit applies to the whole business.
        </p>
      </div>
      <form onSubmit={save}>
        <label htmlFor={id}>
          Maximum stores
          <input
            id={id}
            type="number"
            min={1}
            max={1000}
            step={1}
            required
            value={limit}
            onChange={(e) => setLimit(e.target.value)}
            disabled={saving}
          />
        </label>
        <button
          type="submit"
          className="provision-primary"
          disabled={saving || Number(limit) === business.storeLimit}
        >
          <Save size={17} aria-hidden="true" />
          {saving ? "Saving..." : "Save store limit"}
        </button>
      </form>
      <p className="business-limit-hint">
        Default: 1. Raising this number permits branch creation in business
        Admin. Lowering it preserves existing stores and blocks new ones once
        the limit is reached.
      </p>
    </section>
  );
}
