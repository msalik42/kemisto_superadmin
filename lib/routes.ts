export const superadminRoutes = [
  { path: "/overview", title: "Overview", view: "overview" },
  { path: "/pharmacies", title: "Pharmacies", view: "pharmacies" },
  { path: "/qr-codes", title: "QR inventory", view: "qr-codes" },
  {
    path: "/partner-applications",
    title: "Partner applications",
    view: "partners",
  },
  { path: "/support", title: "Support queue", view: "support" },
  { path: "/payments", title: "Payment requests", view: "payments" },
  { path: "/subscriptions", title: "Subscriptions", view: "subscriptions" },
  { path: "/activity", title: "Activity", view: "activity" },
  { path: "/password-security", title: "Password security", view: "security" },
] as const;
export function pharmacyPath(id: string) {
  return /^\d+$/.test(id) ? "/pharmacies/" + id : "/pharmacies";
}
export function superadminRoute(pathname: string) {
  return (
    superadminRoutes.find((route) => route.path === pathname) ||
    (/^\/pharmacies\/\d+$/.test(pathname)
      ? { path: pathname, title: "Pharmacy details", view: "pharmacy-details" }
      : undefined)
  );
}
export function safeSuperadminPath(path: string | null | undefined) {
  return superadminRoute(path || "")?.path || "/overview";
}
export function activeSuperadminPath(pathname: string, href: string) {
  return (
    pathname === href ||
    (href === "/pharmacies" && /^\/pharmacies\/\d+$/.test(pathname))
  );
}
export function superadminLoginPath(pathname: string) {
  const next = safeSuperadminPath(pathname);
  return next === "/overview"
    ? "/login"
    : "/login?" + new URLSearchParams({ next });
}
