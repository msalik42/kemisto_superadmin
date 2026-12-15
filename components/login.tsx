"use client";
import { useEffect, useState, type FormEvent } from "react";
import { request } from "../lib/api";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { safeSuperadminPath } from "../lib/routes";
export default function Login() {
  const router = useRouter();
  useEffect(() => {
    let active = true;
    request("platform/auth/me")
      .then(() => {
        if (active)
          router.replace(
            safeSuperadminPath(
              new URLSearchParams(window.location.search).get("next"),
            ),
          );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [router]);
  const [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const fields = new FormData(event.currentTarget);
    try {
      await request("platform/auth/login", "POST", {
        email: fields.get("email"),
        password: fields.get("password"),
      });
      router.replace(
        safeSuperadminPath(
          new URLSearchParams(window.location.search).get("next"),
        ),
      );
      router.refresh();
    } catch (error) {
      setMessage((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="auth">
      <Link className="brand" href="/login">
        <img
          className="kemisto-logo"
          src="/branding/kemisto-horizontal-primary.svg"
          alt="Kemisto.com"
          width={220}
          height={38}
        />
      </Link>
      <h1>Superadmin sign in</h1>
      <p>Use your separately provisioned platform account.</p>
      <form onSubmit={submit}>
        <label>
          Email
          <input name="email" type="email" required autoComplete="username" />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            required
            minLength={12}
            maxLength={128}
            autoComplete="current-password"
          />
        </label>
        <p role="alert">{message}</p>
        <button disabled={busy}>{busy ? "Signing in..." : "Sign in"}</button>
      </form>
      <p>
        <Link href="/recovery">Forgot your password?</Link>
      </p>
    </main>
  );
}
