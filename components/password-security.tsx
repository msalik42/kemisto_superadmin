"use client";
import { useState, type FormEvent } from "react";
import { request } from "../lib/api";
export default function PasswordSecurity() {
  const [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget,
      values = new FormData(form);
    setMessage("");
    if (values.get("password") !== values.get("confirm")) {
      setMessage("New passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const result = await request<{ message: string }>(
        "platform/auth/change-password",
        "POST",
        {
          currentPassword: values.get("current"),
          password: values.get("password"),
        },
      );
      form.reset();
      setMessage(result.message);
    } catch (error) {
      setMessage((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit}>
      <label>
        Current password
        <input
          type="password"
          name="current"
          required
          autoComplete="current-password"
          maxLength={128}
        />
      </label>
      <label>
        New password
        <input
          type="password"
          name="password"
          required
          autoComplete="new-password"
          minLength={12}
          maxLength={128}
        />
      </label>
      <label>
        Confirm new password
        <input
          type="password"
          name="confirm"
          required
          autoComplete="new-password"
          minLength={12}
          maxLength={128}
        />
      </label>
      <p role="status">{message}</p>
      <button disabled={busy}>
        {busy ? "Changing password..." : "Change password"}
      </button>
    </form>
  );
}
