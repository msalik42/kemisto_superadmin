"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Download, Plus, Printer, RefreshCw, Settings2, X } from "lucide-react";
import { request } from "../../lib/api";
import { exportQrPdf } from "../../lib/qr-download";
import { Panel, Table, useSuperadmin } from "../shell";
type Code = {
  code: string;
  status: string;
  pharmacyId: number | null;
  revision: number;
  assignedAt: string | null;
  url: string;
};
type Listing = { codes: Code[]; total: number; page: number; pageSize: number };
type History = {
  id: number;
  previousPharmacyId: number | null;
  pharmacyId: number | null;
  previousStatus: string | null;
  status: string;
  actor: string;
  createdAt: string;
};
export default function QrInventory() {
  const { data } = useSuperadmin();
  const [listing, setListing] = useState<Listing | null>(null);
  const [page, setPage] = useState(1),
    [query, setQuery] = useState(""),
    [search, setSearch] = useState("");
  const [status, setStatus] = useState(""),
    [reload, setReload] = useState(0);
  const [error, setError] = useState(""),
    [message, setMessage] = useState("");
  const [quantity, setQuantity] = useState(1),
    [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState<string[]>([]),
    [layout, setLayout] = useState<"A5" | "A4-1" | "A4-2" | "A4-4">("A5");
  const [editing, setEditing] = useState<Code | null>(null),
    [pharmacy, setPharmacy] = useState("");
  const [disabled, setDisabled] = useState(false),
    [confirmed, setConfirmed] = useState(false);
  const [history, setHistory] = useState<History[] | null>(null),
    [historyError, setHistoryError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null),
    mutation = useRef(false);
  useEffect(() => {
    let active = true;
    setError("");
    setListing(null);
    const params = new URLSearchParams({
      q: search,
      status,
      page: String(page),
    });
    request<Listing>("platform/qr-codes?" + params)
      .then((value) => {
        if (active) setListing(value);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [page, search, status, reload]);
  useEffect(() => {
    if (!editing) return;
    dialog.current?.showModal();
    let active = true;
    setHistory(null);
    setHistoryError("");
    request<{ history: History[] }>(
      "platform/qr-codes/" + editing.code + "/history",
    )
      .then((result) => {
        if (active) setHistory(result.history);
      })
      .catch((e) => {
        if (active) setHistoryError(e.message);
      });
    return () => {
      active = false;
    };
  }, [editing]);
  const storeName = (id: number | null) =>
    id
      ? data.stores.find((s) => s.id === String(id))?.name || "Branch " + id
      : "Unassigned";
  async function generate(event: FormEvent) {
    event.preventDefault();
    if (mutation.current) return;
    mutation.current = true;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await request<{ codes: Code[] }>(
        "platform/qr-codes",
        "POST",
        { quantity },
      );
      setSelected(result.codes.map((c) => c.code));
      setPage(1);
      setStatus("");
      setSearch("");
      setQuery("");
      setReload((r) => r + 1);
      setMessage(
        `${result.codes.length} permanent QR code${result.codes.length === 1 ? "" : "s"} created and selected for printing.`,
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      mutation.current = false;
    }
  }
  async function printPdf(print: boolean) {
    if (!selected.length || mutation.current) return;
    mutation.current = true;
    setBusy(true);
    setError("");
    try {
      await exportQrPdf("platform/qr-codes/print", selected, layout, print);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      mutation.current = false;
      setBusy(false);
    }
  }
  const mappingChanges =
    editing?.pharmacyId &&
    (pharmacy !== String(editing.pharmacyId) ||
      disabled !== (editing.status === "Disabled"));
  async function saveMapping(event: FormEvent) {
    event.preventDefault();
    if (!editing || mutation.current || (mappingChanges && !confirmed)) return;
    mutation.current = true;
    setBusy(true);
    setError("");
    try {
      await request("platform/qr-codes/" + editing.code, "PATCH", {
        revision: editing.revision,
        pharmacyId: pharmacy ? Number(pharmacy) : null,
        disabled,
      });
      setMessage(
        "QR assignment saved. Existing printed copies use the updated mapping.",
      );
      setEditing(null);
      dialog.current?.close();
      setReload((r) => r + 1);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      mutation.current = false;
      setBusy(false);
    }
  }
  function edit(row: Code) {
    setEditing(row);
    setPharmacy(row.pharmacyId ? String(row.pharmacyId) : "");
    setDisabled(row.status === "Disabled");
    setConfirmed(false);
    setError("");
  }
  function toggle(code: string) {
    setSelected((old) =>
      old.includes(code)
        ? old.filter((c) => c !== code)
        : old.length < 100
          ? [...old, code]
          : old,
    );
  }
  const allChecked =
    !!listing?.codes.length &&
    listing.codes.every((c) => selected.includes(c.code));
  return (
    <>
      <p>
        Print first. Assign at the pharmacy. Each display keeps its permanent
        address, even when the branch subdomain changes.
      </p>
      {message && (
        <p className="notice" role="status">
          {message}
        </p>
      )}
      {listing?.codes.some((code) =>
        /^http:\/\/(localhost|127\.0\.0\.1)(:|\/)/.test(code.url),
      ) && (
        <p className="qr-inventory-local" role="status">
          Development links: these QR codes will not work on customers' phones.
          Configure the public Kemisto address before printing for stores.
        </p>
      )}
      {error && !editing && <p role="alert">{error}</p>}
      <Panel title="Create QR codes">
        <form className="qr-inventory-toolbar" onSubmit={generate}>
          <label>
            Number of codes
            <input
              type="number"
              min={1}
              max={100}
              required
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
              disabled={busy}
            />
          </label>
          <button disabled={busy}>
            <Plus size={17} aria-hidden="true" />
            {busy ? "Working..." : "Generate codes"}
          </button>
          <span>1-100 codes at a time. No pharmacy details are printed.</span>
        </form>
      </Panel>
      <Panel
        title="QR inventory"
        action={
          <button
            className="quiet"
            disabled={busy}
            onClick={() => setReload((r) => r + 1)}
          >
            <RefreshCw size={17} aria-hidden="true" />
            Refresh
          </button>
        }
      >
        <form
          className="qr-inventory-toolbar"
          onSubmit={(e) => {
            e.preventDefault();
            let value = query.trim();
            try {
              value = new URL(value).pathname.split("/").pop() || value;
            } catch {}
            setSearch(value);
            setPage(1);
          }}
        >
          <label className="qr-inventory-search">
            Display ID or pharmacy
            <input
              placeholder="Enter ID or paste the QR URL"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              maxLength={253}
            />
          </label>
          <label>
            Status
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All statuses</option>
              {["Unassigned", "Assigned", "Disabled"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <button className="quiet">Search</button>
        </form>
        <div className="qr-inventory-toolbar qr-print-toolbar">
          <span aria-live="polite">{selected.length} selected</span>
          <label>
            Print layout
            <select
              value={layout}
              onChange={(e) =>
                setLayout(e.target.value as "A5" | "A4-1" | "A4-2" | "A4-4")
              }
            >
              <option value="A5">A5 / one display per page</option>
              <option value="A4-1">A4 / one display per page</option>
              <option value="A4-2">A4 / two displays (landscape)</option>
              <option value="A4-4">A4 / four labels per page</option>
            </select>
          </label>
          <button
            disabled={busy || !selected.length}
            onClick={() => void printPdf(false)}
          >
            <Download size={17} aria-hidden="true" />
            Download PDF
          </button>
          <button
            className="quiet"
            disabled={busy || !selected.length}
            onClick={() => void printPdf(true)}
          >
            <Printer size={17} aria-hidden="true" />
            Open print PDF
          </button>
          {!!selected.length && (
            <button className="quiet" onClick={() => setSelected([])}>
              Clear selection
            </button>
          )}
        </div>
        <p className="qr-inventory-note">
          Print at actual size. Keep the white space around the QR clear and
          scan-test one copy before printing more.
        </p>
        {!listing ? (
          <p role="status">
            {error
              ? "Could not load inventory. Use Refresh to try again."
              : "Loading QR inventory..."}
          </p>
        ) : (
          <>
            <Table
              head={[
                "Select",
                "Display ID",
                "Status",
                "Assigned branch",
                "Actions",
              ]}
            >
              <tr className="qr-selection-row">
                <td>
                  <input
                    type="checkbox"
                    aria-label="Select codes on this page"
                    checked={allChecked}
                    onChange={() =>
                      setSelected((old) =>
                        allChecked
                          ? old.filter(
                              (c) =>
                                !listing.codes.some((row) => row.code === c),
                            )
                          : Array.from(
                              new Set([
                                ...old,
                                ...listing.codes.map((c) => c.code),
                              ]),
                            ).slice(0, 100),
                      )
                    }
                  />
                </td>
                <td colSpan={4}>
                  Select this page / up to 100 codes across pages
                </td>
              </tr>
              {listing.codes.map((row) => (
                <tr key={row.code}>
                  <td>
                    <input
                      type="checkbox"
                      checked={selected.includes(row.code)}
                      disabled={
                        !selected.includes(row.code) && selected.length >= 100
                      }
                      aria-label={"Select " + row.code}
                      onChange={() => toggle(row.code)}
                    />
                  </td>
                  <th>
                    <code>{row.code}</code>
                    <span className="qr-permanent-url">{row.url}</span>
                  </th>
                  <td>
                    <span
                      className={
                        "status-tag" +
                        (row.status === "Disabled" ? " warning" : "")
                      }
                    >
                      {row.status}
                    </span>
                  </td>
                  <td>{storeName(row.pharmacyId)}</td>
                  <td>
                    <button
                      className="quiet"
                      onClick={() => edit(row)}
                      aria-label={"Manage " + row.code}
                    >
                      <Settings2 size={18} aria-hidden="true" />
                      Manage
                    </button>
                  </td>
                </tr>
              ))}
            </Table>
            {!listing.total && (
              <p>
                No QR codes found. Generate codes above or change your search.
              </p>
            )}
            <div className="qr-inventory-pagination">
              <span>{listing.total} codes</span>
              <button
                className="quiet"
                disabled={page === 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </button>
              <span>
                Page {page} of {Math.max(1, Math.ceil(listing.total / 25))}
              </span>
              <button
                className="quiet"
                disabled={page * 25 >= listing.total}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          </>
        )}
      </Panel>
      <dialog
        ref={dialog}
        className="qr-mapping-dialog"
        onCancel={(e) => {
          if (busy) e.preventDefault();
          else setEditing(null);
        }}
        onClose={() => setEditing(null)}
        aria-labelledby="qr-mapping-title"
      >
        {editing && (
          <>
            <header>
              <div>
                <h2 id="qr-mapping-title">Manage {editing.code}</h2>
                <p>Changes apply to every printed copy of this code.</p>
              </div>
              <button
                className="quiet"
                aria-label="Close QR assignment"
                disabled={busy}
                onClick={() => dialog.current?.close()}
              >
                <X size={20} aria-hidden="true" />
              </button>
            </header>
            {error && <p role="alert">{error}</p>}
            <div className="qr-mapping-grid">
              <form onSubmit={saveMapping}>
                <label>
                  Pharmacy branch
                  <select
                    value={pharmacy}
                    onChange={(e) => {
                      setPharmacy(e.target.value);
                      setConfirmed(false);
                    }}
                    disabled={busy}
                  >
                    <option value="">Unassigned / activate later</option>
                    {data.stores.map((s) => (
                      <option key={s.id} value={s.id} disabled={s.suspended}>
                        {s.name} / {s.city || s.slug}
                        {s.suspended ? " (suspended)" : ""}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="qr-checkbox">
                  <input
                    type="checkbox"
                    checked={disabled}
                    onChange={(e) => {
                      setDisabled(e.target.checked);
                      setConfirmed(false);
                    }}
                    disabled={busy}
                  />
                  Disable this QR code
                </label>
                {!!mappingChanges && (
                  <label className="qr-checkbox">
                    <input
                      type="checkbox"
                      checked={confirmed}
                      onChange={(e) => setConfirmed(e.target.checked)}
                      required
                    />
                    I understand this changes where existing printed displays
                    open.
                  </label>
                )}
                <p>
                  No website URL is stored in the mapping. The branch's current
                  subdomain is used on every scan.
                </p>
                <footer>
                  <button
                    type="button"
                    className="quiet"
                    disabled={busy}
                    onClick={() => dialog.current?.close()}
                  >
                    Cancel
                  </button>
                  <button disabled={busy || (!!mappingChanges && !confirmed)}>
                    {busy ? "Saving..." : "Save assignment"}
                  </button>
                </footer>
              </form>
              <div>
                <img
                  className="qr-inventory-preview"
                  src={"/api/platform/qr-codes/" + editing.code + "/artwork"}
                  alt={"Printable Kemisto display " + editing.code}
                  width={420}
                  height={594}
                />
                <a href={editing.url} target="_blank" rel="noopener noreferrer">
                  Test permanent link
                </a>
              </div>
            </div>
            <h3>Assignment history</h3>
            {historyError ? (
              <p role="alert">{historyError}</p>
            ) : history ? (
              <ol className="qr-history">
                {history.map((h) => (
                  <li key={h.id}>
                    <strong>
                      {h.previousStatus || "Created"} {"\u2192"} {h.status}
                    </strong>
                    <span>
                      {storeName(h.previousPharmacyId)} {"\u2192"}{" "}
                      {storeName(h.pharmacyId)}
                    </span>
                    <small>
                      {h.actor} /{" "}
                      {new Date(h.createdAt).toLocaleString("en-IN", {
                        timeZone: "Asia/Kolkata",
                      })}{" "}
                      IST
                    </small>
                  </li>
                ))}
              </ol>
            ) : (
              <p role="status">Loading history...</p>
            )}
          </>
        )}
      </dialog>
    </>
  );
}
