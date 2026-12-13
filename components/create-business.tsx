"use client";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import {
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  LoaderCircle,
  Mail,
  X,
} from "lucide-react";
import { request } from "../lib/api";
import {
  addressError,
  businessErrors,
  emptyBusiness,
  type NewBusiness,
  type CreatedBusiness,
} from "../lib/business-account";
import { useSuperadmin } from "./shell";

function WebsiteAddress({
  value,
  disabled,
  onChange,
  onChecked,
}: {
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
  onChecked: (value: string | null) => void;
}) {
  const id = useId(),
    sequence = useRef(0);
  const [retry, setRetry] = useState(0);
  const [state, setState] = useState<{
    slug: string;
    available?: boolean;
    checking?: boolean;
    message: string;
    retry?: boolean;
  }>({ slug: "", message: "" });
  const error = addressError(value);
  useEffect(() => {
    const version = ++sequence.current;
    onChecked(null);
    if (!value || error || disabled) return;
    setState({ slug: value, message: "Checking address...", checking: true });
    const timer = setTimeout(async () => {
      try {
        const result = await request<{
          slug: string;
          available: boolean;
          baseDomain: string;
        }>("platform/subdomain?" + new URLSearchParams({ slug: value }));
        if (sequence.current !== version) return;
        const available = result.slug === value && result.available;
        setState({
          slug: value,
          available,
          message: available
            ? value + "." + result.baseDomain + " is available"
            : "Already taken. Try another address.",
        });
        onChecked(available ? value : null);
      } catch (failure) {
        if (sequence.current === version)
          setState({
            slug: value,
            message: (failure as Error).message,
            retry: true,
          });
      }
    }, 500);
    return () => {
      sequence.current++;
      clearTimeout(timer);
    };
  }, [value, error, disabled, onChecked, retry]);
  const current = state.slug === value ? state : null;
  return (
    <div className="provision-field">
      <label htmlFor={id}>Website address</label>
      <input
        id={id}
        value={value}
        disabled={disabled}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        required
        maxLength={63}
        placeholder="lifecare"
        aria-describedby={id + "-status"}
        aria-invalid={!!value && (!!error || current?.available === false)}
        onChange={(event) => {
          sequence.current++;
          onChecked(null);
          onChange(event.target.value.toLowerCase());
        }}
      />
      <p
        id={id + "-status"}
        className={
          "provision-address-status" +
          (current?.available
            ? " is-available"
            : (!!value && !!error) ||
                current?.available === false ||
                current?.retry
              ? " is-error"
              : "")
        }
        role="status"
      >
        {value && error ? (
          error
        ) : current ? (
          <>
            {current.checking && (
              <LoaderCircle
                className="provision-spinner"
                size={15}
                aria-hidden="true"
              />
            )}
            {current.available && <Check size={15} aria-hidden="true" />}
            {current.message}
            {current.retry && (
              <button
                type="button"
                className="quiet"
                disabled={disabled}
                onClick={() => setRetry((n) => n + 1)}
              >
                Retry
              </button>
            )}
          </>
        ) : (
          "Letters, numbers and hyphens."
        )}
      </p>
    </div>
  );
}

export default function CreateBusiness({ onClose }: { onClose: () => void }) {
  const { createBusiness } = useSuperadmin();
  const id = useId(),
    dialog = useRef<HTMLDialogElement>(null),
    errorSummary = useRef<HTMLDivElement>(null),
    successHeading = useRef<HTMLHeadingElement>(null),
    lock = useRef(false);
  const [mounted, setMounted] = useState(false),
    [busy, setBusy] = useState(false),
    [draft, setDraft] = useState<NewBusiness>({ ...emptyBusiness });
  const [checkedSlug, setCheckedSlug] = useState<string | null>(null),
    [errors, setErrors] = useState<Partial<Record<keyof NewBusiness, string>>>(
      {},
    );
  const [addressRevision, setAddressRevision] = useState(0);
  const [error, setError] = useState(""),
    [showPassword, setShowPassword] = useState(false),
    [created, setCreated] = useState<CreatedBusiness | null>(null),
    [copyNotice, setCopyNotice] = useState("");
  useEffect(() => {
    setMounted(true);
  }, []);
  useEffect(() => {
    if (!mounted) return;
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, [mounted]);
  useEffect(() => {
    if (error) errorSummary.current?.focus();
  }, [error]);
  useEffect(() => {
    if (created) successHeading.current?.focus();
  }, [created]);
  function change<K extends keyof NewBusiness>(key: K, value: NewBusiness[K]) {
    setDraft((old) => ({ ...old, [key]: value }));
    setErrors((old) => ({ ...old, [key]: "" }));
    setError("");
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (lock.current) return;
    const next = businessErrors(draft);
    if (checkedSlug !== draft.slug)
      next.slug = next.slug || "Choose an available website address.";
    setErrors(next);
    const first = Object.keys(next)[0];
    if (first) {
      document.getElementById(id + "-" + first)?.focus();
      return;
    }
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const result = await createBusiness(draft);
      setCreated(result);
      setDraft({ ...emptyBusiness });
      setShowPassword(false);
    } catch (failure) {
      const problem = failure as Error & { status?: number };
      if (
        problem.status === 409 &&
        /website address|subdomain/i.test(problem.message)
      ) {
        setCheckedSlug(null);
        setAddressRevision((version) => version + 1);
      }
      setError(problem.message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopyNotice("Link copied.");
    } catch {
      setCopyNotice("Select the link above and copy it manually.");
    }
  }
  function field(
    key: "pharmacyName" | "ownerName" | "ownerEmail" | "phone" | "city",
    label: string,
    type = "text",
    autoComplete = "off",
  ) {
    return (
      <div className="provision-field">
        <label htmlFor={id + "-" + key}>{label}</label>
        <input
          id={id + "-" + key}
          name={key}
          type={type}
          autoComplete={autoComplete}
          required={key !== "city"}
          value={draft[key]}
          maxLength={
            key === "ownerEmail"
              ? 254
              : key === "phone"
                ? 32
                : key === "city"
                  ? 100
                  : 160
          }
          autoFocus={key === "pharmacyName"}
          aria-invalid={!!errors[key]}
          aria-describedby={
            errors[key]
              ? id + "-" + key + "-error"
              : key === "phone"
                ? id + "-phone-help"
                : undefined
          }
          onChange={(event) => change(key, event.target.value)}
        />
        {errors[key] && (
          <p id={id + "-" + key + "-error"} className="provision-error">
            {errors[key]}
          </p>
        )}
        {key === "phone" && (
          <p id={id + "-phone-help"} className="provision-help">
            Public store contact number.
          </p>
        )}
      </div>
    );
  }
  if (!mounted) return null;
  return createPortal(
    <dialog
      ref={dialog}
      className="provision-dialog"
      aria-labelledby={id + "-title"}
      aria-describedby={id + "-intro"}
      onClose={onClose}
      onCancel={(event) => {
        if (busy) event.preventDefault();
      }}
    >
      <header className="provision-header">
        <span className="provision-heading-icon">
          {created ? (
            <CheckCircle2 size={23} aria-hidden="true" />
          ) : (
            <Building2 size={23} aria-hidden="true" />
          )}
        </span>
        <div>
          <h2 id={id + "-title"} ref={successHeading} tabIndex={-1}>
            {created ? "Business account created" : "Create business account"}
          </h2>
          <p id={id + "-intro"}>
            {created
              ? "The pharmacy is ready for its owner."
              : "Set up a pharmacy and its owner login."}
          </p>
        </div>
        <button
          className="provision-close quiet"
          type="button"
          aria-label="Close dialog"
          onClick={onClose}
          disabled={busy}
        >
          <X size={21} aria-hidden="true" />
        </button>
      </header>
      {created ? (
        <>
          <div className="provision-body provision-success">
            <dl>
              <div>
                <dt>Pharmacy</dt>
                <dd>{created.pharmacyName}</dd>
              </div>
              <div>
                <dt>Owner email</dt>
                <dd>{created.ownerEmail}</dd>
              </div>
              <div>
                <dt>Owner access</dt>
                <dd>
                  {created.status === "Invited"
                    ? "Awaiting password setup"
                    : "Ready to sign in"}
                </dd>
              </div>
              <div>
                <dt>Website</dt>
                <dd>Draft</dd>
              </div>
            </dl>
            {created.setupLink ? (
              <section className="provision-access-result">
                <h3>Share the owner setup link</h3>
                <p>
                  {created.emailDeliveryConfigured
                    ? "An invitation is queued for email delivery. You can also share this link."
                    : "Email delivery is not configured. Share this link with the owner."}
                </p>
                <p>Expires {new Date(created.expiresAt!).toLocaleString()}.</p>
                <label htmlFor={id + "-setup-link"}>One-time setup link</label>
                <input
                  id={id + "-setup-link"}
                  value={created.setupLink}
                  readOnly
                  onFocus={(event) => event.currentTarget.select()}
                />
                <button type="button" onClick={() => copy(created.setupLink!)}>
                  <Copy size={17} aria-hidden="true" />
                  Copy setup link
                </button>
              </section>
            ) : (
              <section className="provision-access-result">
                <h3>The owner can sign in</h3>
                <p>Use the owner email and the password you set.</p>
                <label htmlFor={id + "-login-link"}>
                  Business Admin address
                </label>
                <input
                  id={id + "-login-link"}
                  value={created.loginUrl}
                  readOnly
                  onFocus={(event) => event.currentTarget.select()}
                />
                <button type="button" onClick={() => copy(created.loginUrl)}>
                  <Copy size={17} aria-hidden="true" />
                  Copy login link
                </button>
              </section>
            )}
            <p className="provision-help" role="status">
              {copyNotice}
            </p>
          </div>
          <footer className="provision-footer">
            <p>The owner can publish after completing the pharmacy details.</p>
            <button
              className="provision-primary"
              type="button"
              onClick={onClose}
            >
              Done
            </button>
          </footer>
        </>
      ) : (
        <form onSubmit={submit} noValidate aria-busy={busy}>
          <div className="provision-body">
            {error && (
              <div
                ref={errorSummary}
                className="provision-error-summary"
                role="alert"
                tabIndex={-1}
              >
                {error}
              </div>
            )}
            <fieldset disabled={busy}>
              <legend>Pharmacy</legend>
              <div className="provision-grid">
                {field("pharmacyName", "Pharmacy name", "text", "organization")}
                <WebsiteAddress
                  key={addressRevision}
                  value={draft.slug}
                  disabled={busy}
                  onChange={(value) => change("slug", value)}
                  onChecked={setCheckedSlug}
                />
                {field("phone", "Store phone number", "tel", "tel")}
                {field("city", "City (optional)", "text", "address-level2")}
                <div className="provision-field">
                  <label htmlFor={id + "-plan"}>Plan</label>
                  <select
                    id={id + "-plan"}
                    value={draft.plan}
                    onChange={(event) =>
                      change("plan", event.target.value as NewBusiness["plan"])
                    }
                  >
                    {["Starter", "Professional", "Business"].map((plan) => (
                      <option key={plan}>{plan}</option>
                    ))}
                  </select>
                </div>
              </div>
            </fieldset>
            <fieldset disabled={busy}>
              <legend>Business owner</legend>
              <div className="provision-grid">
                {field("ownerName", "Owner name", "text", "name")}
                {field("ownerEmail", "Owner email", "email", "email")}
              </div>
            </fieldset>
            <fieldset className="provision-access" disabled={busy}>
              <legend>Owner access</legend>
              <label>
                <input
                  type="radio"
                  name="accessMethod"
                  value="invite"
                  checked={draft.accessMethod === "invite"}
                  onChange={() => {
                    change("accessMethod", "invite");
                    change("password", "");
                    setShowPassword(false);
                  }}
                />
                <Mail size={19} aria-hidden="true" />
                <span>
                  <strong>Owner sets their password</strong>
                  <small>Create a one-time setup link.</small>
                </span>
              </label>
              <label>
                <input
                  type="radio"
                  name="accessMethod"
                  value="password"
                  checked={draft.accessMethod === "password"}
                  onChange={() => change("accessMethod", "password")}
                />
                <KeyRound size={19} aria-hidden="true" />
                <span>
                  <strong>Set an initial password</strong>
                  <small>The owner can sign in immediately.</small>
                </span>
              </label>
              {draft.accessMethod === "password" && (
                <div className="provision-field">
                  <label htmlFor={id + "-password"}>Initial password</label>
                  <div className="provision-password">
                    <input
                      id={id + "-password"}
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      required
                      minLength={12}
                      maxLength={128}
                      value={draft.password}
                      onChange={(event) =>
                        change("password", event.target.value)
                      }
                      aria-invalid={!!errors.password}
                      aria-describedby={id + "-password-help"}
                    />
                    <button
                      type="button"
                      className="quiet"
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      aria-pressed={showPassword}
                      onClick={() => setShowPassword((value) => !value)}
                    >
                      {showPassword ? (
                        <EyeOff size={19} aria-hidden="true" />
                      ) : (
                        <Eye size={19} aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  <p
                    id={id + "-password-help"}
                    className={
                      errors.password ? "provision-error" : "provision-help"
                    }
                  >
                    {errors.password ||
                      "At least 12 characters. Share it securely with the owner."}
                  </p>
                </div>
              )}
            </fieldset>
          </div>
          <footer className="provision-footer">
            <p>The website starts as a draft.</p>
            <div>
              <button type="button" onClick={onClose} disabled={busy}>
                Cancel
              </button>
              <button
                className="provision-primary"
                type="submit"
                disabled={busy || checkedSlug !== draft.slug}
              >
                {busy && (
                  <LoaderCircle
                    className="provision-spinner"
                    size={17}
                    aria-hidden="true"
                  />
                )}
                {busy ? "Creating account..." : "Create business account"}
              </button>
            </div>
          </footer>
        </form>
      )}
    </dialog>,
    document.body,
  );
}
