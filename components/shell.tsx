"use client";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Handshake,
  Building2,
  LayoutDashboard,
  LifeBuoy,
  CreditCard,
  Activity,
  KeyRound,
  Menu,
  type LucideIcon,
} from "lucide-react";
import { type Demo } from "../lib/data";
import { Platform } from "./platform";
import Login from "./login";
import PasswordSecurity from "./password-security";
import { request, platformOperations, type Envelope } from "../lib/api";
import { LogOut } from "lucide-react";
import {
  businessPayload,
  type NewBusiness,
  type CreatedBusiness,
} from "../lib/business-account";
type PlatformContext = {
  data: Demo;
  update: (action: (data: Demo) => Demo, message: string) => Promise<boolean>;
  createBusiness: (input: NewBusiness) => Promise<CreatedBusiness>;
};
const Context = createContext<PlatformContext | null>(null);
export function useSuperadmin() {
  const value = useContext(Context);
  if (!value) throw new Error("Superadmin context missing");
  return value;
}
export function Panel({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  const id = title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return (
    <section className="demo-panel" id={id}>
      <div className="panel-title">
        <h2>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
export function Table({
  head,
  children,
}: {
  head: string[];
  children: ReactNode;
}) {
  return (
    <div className="demo-table">
      <table>
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return <p className="demo-empty">{children}</p>;
}
const links: [string, string, LucideIcon][] = [
  ["top", "Overview", LayoutDashboard],
  ["pharmacies", "Pharmacies", Building2],
  ["partner-applications", "Partner applications", Handshake],
  ["support-queue", "Support queue", LifeBuoy],
  ["sample-subscriptions", "Subscriptions", CreditCard],
  ["recent-pharmacy-activity", "Activity", Activity],
  ["password-security", "Password security", KeyRound],
];
export default function SuperadminShell() {
  const [data, setData] = useState<Demo | null>(null),
    [message, setMessage] = useState(""),
    [menu, setMenu] = useState(false);

  const current = useRef<Envelope | null>(null);
  const mutationLock = useRef(false);
  const [saving, setSaving] = useState(false),
    [needsLogin, setNeedsLogin] = useState(false),
    [loadError, setLoadError] = useState("");
  useEffect(() => {
    let active = true;
    request<Envelope>("platform/state")
      .then((result) => {
        if (active) {
          current.current = result;
          setData(result.data);
        }
      })
      .catch((error) => {
        if (active) {
          if (error.status === 401) setNeedsLogin(true);
          else setLoadError(error.message);
        }
      });
    return () => {
      active = false;
    };
  }, []);
  if (needsLogin) return <Login />;
  if (loadError)
    return (
      <main className="loading">
        <h1>Platform unavailable</h1>
        <p role="alert">{loadError}</p>
        <button onClick={() => window.location.reload()}>Try again</button>
      </main>
    );
  if (!data || !current.current)
    return (
      <main className="loading">
        <p role="status">Loading platform data...</p>
      </main>
    );
  async function update(action: (value: Demo) => Demo, message: string) {
    if (!current.current || mutationLock.current) return false;
    mutationLock.current = true;
    setSaving(true);
    try {
      const operations = platformOperations(
        current.current.data,
        action(current.current.data),
      );
      if (!operations.length) return true;
      const result = await request<Envelope>("platform/commands", "POST", {
        operations,
      });
      current.current = result;
      setData(result.data);
      setMessage(message.replace(/demo/gi, "").trim());
      return true;
    } catch (error) {
      const failure = error as Error & { status?: number };
      if (failure.status === 401) setNeedsLogin(true);
      if (failure.status === 409) {
        try {
          const fresh = await request<Envelope>("platform/state");
          current.current = fresh;
          setData(fresh.data);
        } catch {}
      }
      setMessage(failure.message);
      return false;
    } finally {
      mutationLock.current = false;
      setSaving(false);
    }
  }
  async function createBusiness(input: NewBusiness) {
    if (mutationLock.current)
      throw new Error("Wait for the current change to finish.");
    mutationLock.current = true;
    setSaving(true);
    setMessage("");
    try {
      const result = await request<Envelope & { created: CreatedBusiness }>(
        "platform/businesses",
        "POST",
        businessPayload(input),
      );
      const { created, ...envelope } = result;
      current.current = envelope;
      setData(envelope.data);
      setMessage(envelope.message || "Business account created.");
      return created;
    } catch (error) {
      if ((error as Error & { status?: number }).status === 401)
        setNeedsLogin(true);
      throw error;
    } finally {
      mutationLock.current = false;
      setSaving(false);
    }
  }
  return (
    <Context.Provider value={{ data, update, createBusiness }}>
      <div className="demo-layout" id="top">
        <aside className={"demo-sidebar " + (menu ? "is-open" : "")}>
          <a className="brand" href="/">
            <img
              className="kemisto-logo kemisto-logo-sidebar"
              src="/branding/kemisto-horizontal-white.svg"
              alt="Kemisto.com"
              width={220}
              height={38}
            />
            <span>superadmin</span>
          </a>
          <p className="sidebar-caption">Platform operations</p>
          <nav aria-label="Superadmin sections">
            {links.map(([id, label, Icon]) => (
              <a key={id} href={"#" + id} onClick={() => setMenu(false)}>
                <Icon size={18} aria-hidden="true" />
                {label}
              </a>
            ))}
          </nav>
          <button
            className="quiet"
            onClick={async () => {
              try {
                await request("platform/auth/logout", "POST");
                setNeedsLogin(true);
                setData(null);
              } catch (error) {
                setMessage((error as Error).message);
              }
            }}
          >
            <LogOut size={18} aria-hidden="true" />
            Sign out
          </button>
        </aside>
        <div className="demo-content">
          <header className="demo-topbar">
            <button
              className="quiet menu-toggle"
              onClick={() => setMenu(!menu)}
              aria-expanded={menu}
            >
              <Menu size={18} aria-hidden="true" />
              Menu
            </button>
            <span>Kemisto platform</span>
            <span className="status-tag">Superadmin workspace</span>
          </header>
          <p className="sample-notice">
            Signed in as {current.current.user.email}
          </p>
          <main className="demo-main">
            <p className="eyebrow">Kemisto operations</p>
            <h1>Superadmin</h1>
            <p role="status" aria-live="polite" className="feedback">
              {message}
            </p>
            <fieldset
              className="platform-body"
              disabled={saving}
              aria-busy={saving}
            >
              <Platform />
              <Panel title="Password security">
                <PasswordSecurity />
              </Panel>
            </fieldset>
          </main>
        </div>
      </div>
    </Context.Provider>
  );
}
