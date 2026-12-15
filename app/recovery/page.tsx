"use client";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { request } from "../../lib/api";
export default function Recovery() {
  const [token, setToken] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [complete, setComplete] = useState(false);
  useEffect(() => {
    setToken(new URLSearchParams(window.location.search).get("token") || "");
  }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const fields = new FormData(event.currentTarget);
    if (token && fields.get("password") !== fields.get("confirm")) {
      setMessage("Passwords do not match.");
      setBusy(false);
      return;
    }
    try {
      const result = await request<{ message: string }>(
        "platform/auth/" + (token ? "reset-password" : "forgot-password"),
        "POST",
        token
          ? { token, password: fields.get("password") }
          : { email: fields.get("email") },
      );
      setMessage(result.message);
      setComplete(true);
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
      <h1>{token ? "Set your password" : "Recover your account"}</h1>
      {!complete && (
        <form onSubmit={submit}>
          {token ? (
            <>
              <label>
                New password
                <input
                  name="password"
                  type="password"
                  required
                  minLength={12}
                  maxLength={128}
                  autoComplete="new-password"
                />
              </label>
              <label>
                Confirm password
                <input
                  name="confirm"
                  type="password"
                  required
                  minLength={12}
                  maxLength={128}
                  autoComplete="new-password"
                />
              </label>
            </>
          ) : (
            <label>
              Account email
              <input name="email" type="email" required />
            </label>
          )}
          <button disabled={busy}>
            {busy
              ? "Please wait..."
              : token
                ? "Set password"
                : "Send recovery instructions"}
          </button>
        </form>
      )}
      <p role="status">{message}</p>
      <Link href="/login">Back to sign in</Link>
    </main>
  );
}
