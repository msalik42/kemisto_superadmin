"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Eye, X, RefreshCw, ArrowLeft, ArrowRight, Save } from "lucide-react";
import { request } from "../lib/api";
import { Panel, Table } from "./shell";
const statuses = [
  "New",
  "Contacted",
  "Interview scheduled",
  "Selected",
  "Not selected",
  "On hold",
];
type Summary = {
  id: string;
  reference: string;
  fullName: string;
  cityId: number;
  cityName: string;
  status: string;
  createdAt: string;
};
type Application = Summary & {
  email: string;
  phone: string;
  locality: string;
  pincode: string;
  coverage: string;
  experience: string;
  skills: string[];
  hasLaptop: boolean;
  canTravel: boolean;
  availability: string;
  introduction: string;
  consentAt: string;
  consentVersion: string;
  internalNotes: string | null;
  interviewAt: string | null;
  reviewedAt: string | null;
  revision: number;
};
type List = {
  applications: Summary[];
  total: number;
  page: number;
  pageSize: number;
};
const date = (value: string) =>
  new Date(value).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  }) + " IST";
const localTime = (value: string | null) =>
  value
    ? new Date(new Date(value).getTime() + 330 * 60000)
        .toISOString()
        .slice(0, 16)
    : "";
export default function PartnerApplications() {
  const [list, setList] = useState<List | null>(null),
    [cities, setCities] = useState<{ id: number; name: string }[]>([]),
    [city, setCity] = useState(""),
    [status, setStatus] = useState(""),
    [page, setPage] = useState(1),
    [reload, setReload] = useState(0),
    [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<Application | null>(null),
    [opening, setOpening] = useState(false),
    [reviewStatus, setReviewStatus] = useState("New"),
    [notes, setNotes] = useState(""),
    [interview, setInterview] = useState(""),
    [saving, setSaving] = useState(false),
    [reviewError, setReviewError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null),
    opener = useRef<HTMLButtonElement | null>(null),
    saveLock = useRef(false);
  useEffect(() => {
    let active = true;
    request<{ cities: { id: number; name: string }[] }>(
      "public/partner-locations",
    )
      .then((r) => {
        if (active) setCities(r.cities);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [reload]);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const q = new URLSearchParams({ page: String(page) });
    if (city) q.set("cityId", city);
    if (status) q.set("status", status);
    request<List>("platform/partner-applications?" + q)
      .then((r) => {
        if (active) setList(r);
      })
      .catch((e) => {
        if (active) {
          setError(e.message);
          setList(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, city, status, reload]);
  useEffect(() => {
    if (selected) {
      dialog.current?.showModal();
      const old = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = old;
      };
    }
    dialog.current?.close();
  }, [selected]);
  function close() {
    if (saving) return;
    setSelected(null);
    setReviewError("");
    opener.current?.focus();
  }
  async function open(id: string, button: HTMLButtonElement) {
    opener.current = button;
    setOpening(true);
    setError("");
    try {
      const result = await request<Application>(
        "platform/partner-applications/" + id,
      );
      setSelected(result);
      setReviewStatus(result.status);
      setNotes(result.internalNotes || "");
      setInterview(localTime(result.interviewAt));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setOpening(false);
    }
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    if (!selected || saveLock.current) return;
    saveLock.current = true;
    setSaving(true);
    setReviewError("");
    try {
      await request("platform/partner-applications/" + selected.id, "PATCH", {
        status: reviewStatus,
        internalNotes: notes,
        interviewAt: interview
          ? new Date(interview + ":00+05:30").toISOString()
          : null,
        expectedVersion: selected.revision,
      });
      setSelected(null);
      setMessage("Application review saved.");
      setReload((r) => r + 1);
      opener.current?.focus();
    } catch (e) {
      setReviewError((e as Error).message);
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  }
  return (
    <Panel
      title="Partner applications"
      action={
        <button
          type="button"
          className="quiet"
          onClick={() => setReload((r) => r + 1)}
          disabled={loading}
        >
          <RefreshCw size={16} aria-hidden="true" />
          Refresh
        </button>
      }
    >
      <p>
        Uttar Pradesh applicants for pharmacy sales and onboarding. Review and
        select partners manually.
      </p>
      <div className="filters">
        <label>
          City / town
          <select
            value={city}
            onChange={(e) => {
              setCity(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All UP cities</option>
            {cities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Application status
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All statuses</option>
            {statuses.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      </div>
      <p role="status" aria-live="polite">
        {message}
        {loading ? " Loading applications..." : ""}
      </p>
      {error && (
        <p className="partner-review-error" role="alert">
          {error}
        </p>
      )}
      {!loading && list && (
        <>
          <Table
            head={["Applicant", "City / town", "Received", "Status", "Actions"]}
          >
            {list.applications.map((a) => (
              <tr key={a.id}>
                <th>
                  {a.fullName}
                  <small>{a.reference}</small>
                </th>
                <td>{a.cityName}</td>
                <td>{date(a.createdAt)}</td>
                <td>
                  <span className="status-tag">{a.status}</span>
                </td>
                <td>
                  <button
                    className="quiet"
                    type="button"
                    disabled={opening}
                    aria-label={"Review application from " + a.fullName}
                    onClick={(e) => open(a.id, e.currentTarget)}
                  >
                    <Eye size={18} aria-hidden="true" />
                    Review
                  </button>
                </td>
              </tr>
            ))}
          </Table>
          {!list.total && (
            <p className="demo-empty">
              No partner applications match these filters.
            </p>
          )}
          <div className="partner-pagination">
            <span>{list.total} applications</span>
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              aria-label="Previous applications page"
            >
              <ArrowLeft size={16} aria-hidden="true" />
            </button>
            <span>
              Page {page} of{" "}
              {Math.max(1, Math.ceil(list.total / list.pageSize))}
            </span>
            <button
              disabled={page >= Math.ceil(list.total / list.pageSize)}
              onClick={() => setPage((p) => p + 1)}
              aria-label="Next applications page"
            >
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        </>
      )}
      <dialog
        ref={dialog}
        className="partner-review-dialog"
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        aria-labelledby="partner-review-title"
      >
        {selected && (
          <form onSubmit={save}>
            <header>
              <div>
                <p>{selected.reference} / Uttar Pradesh</p>
                <h2 id="partner-review-title">{selected.fullName}</h2>
              </div>
              <button
                type="button"
                className="quiet"
                onClick={close}
                disabled={saving}
                aria-label="Close partner application"
              >
                <X size={20} aria-hidden="true" />
              </button>
            </header>
            <div className="partner-review-body">
              <dl>
                <div>
                  <dt>Contact</dt>
                  <dd>
                    <a href={"mailto:" + selected.email}>{selected.email}</a>
                    <br />
                    <a href={"tel:" + selected.phone}>{selected.phone}</a>
                  </dd>
                </div>
                <div>
                  <dt>Location</dt>
                  <dd>
                    {[selected.locality, selected.cityName, selected.pincode]
                      .filter(Boolean)
                      .join(", ")}
                    <br />
                    Uttar Pradesh, India
                  </dd>
                </div>
                <div>
                  <dt>Other towns covered</dt>
                  <dd>{selected.coverage || "Not supplied"}</dd>
                </div>
                <div>
                  <dt>Experience</dt>
                  <dd>{selected.experience}</dd>
                </div>
                <div>
                  <dt>Skills</dt>
                  <dd>{selected.skills.join(", ") || "None selected"}</dd>
                </div>
                <div>
                  <dt>Availability</dt>
                  <dd>
                    {selected.availability} / Laptop:{" "}
                    {selected.hasLaptop ? "Yes" : "No"} / Local travel:{" "}
                    {selected.canTravel ? "Yes" : "No"}
                  </dd>
                </div>
                <div>
                  <dt>Introduction</dt>
                  <dd className="partner-introduction">
                    {selected.introduction}
                  </dd>
                </div>
                <div>
                  <dt>Contact and application consent</dt>
                  <dd>
                    {date(selected.consentAt)} / {selected.consentVersion}
                    <br />
                    Applicant confirmed residence in Uttar Pradesh.
                  </dd>
                </div>
                {selected.reviewedAt && (
                  <div>
                    <dt>Last reviewed</dt>
                    <dd>{date(selected.reviewedAt)}</dd>
                  </div>
                )}
              </dl>
              <fieldset disabled={saving}>
                <legend>Internal review</legend>
                <label>
                  Status
                  <select
                    value={reviewStatus}
                    onChange={(e) => setReviewStatus(e.target.value)}
                  >
                    {statuses.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Interview date and time (IST)
                  <input
                    type="datetime-local"
                    value={interview}
                    required={reviewStatus === "Interview scheduled"}
                    onChange={(e) => setInterview(e.target.value)}
                  />
                </label>
                <p className="partner-review-hint">
                  This records the time only. Contact the applicant separately
                  to arrange the interview.
                </p>
                <label>
                  Private review notes
                  <textarea
                    maxLength={2000}
                    rows={4}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </label>
              </fieldset>
              <p className="partner-review-error" role="alert">
                {reviewError}
              </p>
            </div>
            <footer>
              <button type="button" onClick={close} disabled={saving}>
                Cancel
              </button>
              <button className="provision-primary" disabled={saving}>
                <Save size={18} aria-hidden="true" />
                {saving ? "Saving..." : "Save review"}
              </button>
            </footer>
          </form>
        )}
      </dialog>
    </Panel>
  );
}
