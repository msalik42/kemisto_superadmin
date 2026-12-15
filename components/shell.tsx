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
  ReceiptText,
  Activity,
  KeyRound,
  Menu,
  QrCode,
  type LucideIcon,
} from "lucide-react";
import { type Demo } from "../lib/data";
import {
  request,
  platformOperations,
  platformSessionExpiredEvent,
  type Envelope,
} from "../lib/api";
import { LogOut } from "lucide-react";
import {
  businessPayload,
  type NewBusiness,
  type CreatedBusiness,
} from "../lib/business-account";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  activeSuperadminPath,
  superadminRoute,
  superadminLoginPath,
} from "../lib/routes";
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
  ["/overview", "Overview", LayoutDashboard],
  ["/pharmacies", "Pharmacies", Building2],
  ["/qr-codes", "QR inventory", QrCode],
  ["/partner-applications", "Partner applications", Handshake],
  ["/support", "Support queue", LifeBuoy],
  ["/payments", "Payment requests", ReceiptText],
  ["/subscriptions", "Subscriptions", CreditCard],
  ["/activity", "Activity", Activity],
  ["/password-security", "Password security", KeyRound],
];
export default function SuperadminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname(),
    router = useRouter();
  const route = superadminRoute(pathname);
  const heading = useRef<HTMLHeadingElement>(null);
  const [data, setData] = useState<Demo | null>(null),
    [message, setMessage] = useState(""),
    [menu, setMenu] = useState(false);

  const current = useRef<Envelope | null>(null);
  const mutationLock = useRef(false);
  const [saving, setSaving] = useState(false),
    [needsLogin, setNeedsLogin] = useState(false),
    [loadError, setLoadError] = useState("");
  useEffect(() => {
    const expire = () => {
      setNeedsLogin(true);
      setData(null);
      current.current = null;
    };
    window.addEventListener(platformSessionExpiredEvent, expire);
    return () =>
      window.removeEventListener(platformSessionExpiredEvent, expire);
  }, []);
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
  useEffect(() => {
    if (needsLogin) router.replace(superadminLoginPath(pathname));
  }, [needsLogin, pathname, router]);
  useEffect(() => {
    setMenu(false);
    setMessage("");
    heading.current?.focus({ preventScroll: true });
  }, [pathname]);
  if (needsLogin)
    return (
      <main className="loading">
        <p role="status">Redirecting to Superadmin sign in...</p>
      </main>
    );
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
      <a className="platform-skip" href="#superadmin-content">
        Skip to main content
      </a>
      <div className="demo-layout" id="top">
        <aside className={"demo-sidebar " + (menu ? "is-open" : "")}>
          <Link className="brand" href="/overview">
            <img
              className="kemisto-logo kemisto-logo-sidebar"
              src="/branding/kemisto-horizontal-white.svg"
              alt="Kemisto.com"
              width={220}
              height={38}
            />
            <span>superadmin</span>
          </Link>
          <p className="sidebar-caption">Platform operations</p>
          <nav id="superadmin-navigation" aria-label="Superadmin modules">
            {links.map(([href, label, Icon]) => (
              <Link
                key={href}
                href={href}
                aria-current={
                  activeSuperadminPath(pathname, href) ? "page" : undefined
                }
                onClick={() => setMenu(false)}
              >
                <Icon size={18} aria-hidden="true" />
                {label}
              </Link>
            ))}
          </nav>
          <button
            className="quiet"
            onClick={async () => {
              try {
                await request("platform/auth/logout", "POST");
                setNeedsLogin(true);
                setData(null);
                current.current = null;
                router.replace("/login");
                router.refresh();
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
              aria-controls="superadmin-navigation"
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
          <main className="demo-main" id="superadmin-content">
            <p className="eyebrow">Kemisto operations</p>
            <h1 ref={heading} tabIndex={-1}>
              {route?.title || "Superadmin"}
            </h1>
            <p role="status" aria-live="polite" className="feedback">
              {message}
            </p>
            <fieldset
              className="platform-body"
              disabled={saving}
              aria-busy={saving}
            >
              {children}
            </fieldset>
          </main>
        </div>
      </div>
    </Context.Provider>
  );
}
