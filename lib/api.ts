import type { Demo } from "./data";
export const platformSessionExpiredEvent = "kemisto:platform-session-expired";
export type Envelope = {
  data: Demo;
  revision: number;
  user: { id: string; email: string; role: string };
  message?: string;
};
export async function request<T>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const response = await fetch("/api/" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(30000),
  });
  const value = response.status === 204 ? null : await response.json();
  if (
    response.status === 401 &&
    path.startsWith("platform/") &&
    !path.startsWith("platform/auth/") &&
    typeof window !== "undefined"
  )
    window.dispatchEvent(new Event(platformSessionExpiredEvent));
  if (!response.ok)
    throw Object.assign(new Error(value?.message || "The request failed."), {
      status: response.status,
    });
  return value;
}
export function platformOperations(before: Demo, after: Demo) {
  const operations: unknown[] = [];
  for (const business of after.businesses || []) {
    const previous = before.businesses?.find((b) => b.id === business.id);
    if (previous && business.storeLimit !== previous.storeLimit)
      operations.push({
        kind: "business.update",
        id: business.id,
        expectedVersion: previous.recordVersion,
        data: { storeLimit: business.storeLimit },
      });
  }
  for (const store of after.stores) {
    const previous = before.stores.find((s) => s.id === store.id);
    if (!previous) continue;
    const data: Record<string, unknown> = {};
    for (const key of ["plan", "suspended"] as const)
      if (previous[key] !== store[key]) data[key] = store[key];
    if (Object.keys(data).length)
      operations.push({
        kind: "pharmacy.update",
        id: store.id,
        expectedVersion: previous.recordVersion,
        data,
      });
  }
  for (const ticket of after.tickets) {
    const previous = before.tickets.find((t) => t.id === ticket.id);
    if (previous && previous.status !== ticket.status)
      operations.push({
        kind: "ticket.update",
        id: ticket.id,
        expectedVersion: previous.recordVersion,
        data: { status: ticket.status },
      });
  }
  for (const invoice of after.invoices) {
    const previous = before.invoices.find((row) => row.id === invoice.id);
    if (
      previous?.status === "Awaiting payment" &&
      invoice.status.startsWith("Paid - ")
    )
      operations.push({
        kind: "invoice.mark-paid",
        id: invoice.id,
        data: { reference: invoice.status.slice(7) },
      });
  }
  return operations;
}
