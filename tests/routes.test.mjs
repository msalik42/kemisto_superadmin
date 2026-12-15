import test from "node:test";
import assert from "node:assert/strict";
import {
  superadminRoutes,
  superadminRoute,
  safeSuperadminPath,
  activeSuperadminPath,
  superadminLoginPath,
  pharmacyPath,
} from "../lib/routes.ts";
test("every Superadmin module has its own unique URL and title", () => {
  const paths = [
    "/overview",
    "/pharmacies",
    "/qr-codes",
    "/partner-applications",
    "/support",
    "/payments",
    "/subscriptions",
    "/activity",
    "/password-security",
  ];
  assert.deepEqual(
    superadminRoutes.map((r) => r.path),
    paths,
  );
  assert.equal(new Set(superadminRoutes.map((r) => r.path)).size, paths.length);
  for (const route of superadminRoutes) {
    assert.equal(superadminRoute(route.path).title, route.title);
    assert.equal(safeSuperadminPath(route.path), route.path);
    assert(activeSuperadminPath(route.path, route.path));
  }
});
test("pharmacy detail URLs stay in the Pharmacies module and survive post-login redirects", () => {
  assert.equal(pharmacyPath("17"), "/pharmacies/17");
  assert.equal(superadminRoute("/pharmacies/17").title, "Pharmacy details");
  assert(activeSuperadminPath("/pharmacies/17", "/pharmacies"));
  assert(!activeSuperadminPath("/pharmacies/17", "/overview"));
  assert.equal(safeSuperadminPath("/pharmacies/17"), "/pharmacies/17");
  const login = new URL(
    superadminLoginPath("/pharmacies/17"),
    "https://superadmin.kemisto.test",
  );
  assert.equal(login.pathname, "/login");
  assert.equal(login.searchParams.get("next"), "/pharmacies/17");
});
test("post-login destinations reject external URLs, traversal and unrecognised pages", () => {
  for (const path of [
    null,
    undefined,
    "",
    "https://evil.test/overview",
    "//evil.test",
    "/login",
    "/api/platform/state",
    "/pharmacies/../activity",
    "/pharmacies/fake",
    "/overview?next=evil",
    "/unknown",
  ]) {
    assert.equal(safeSuperadminPath(path), "/overview");
  }
  assert.equal(superadminLoginPath("/overview"), "/login");
  assert.equal(pharmacyPath("../activity"), "/pharmacies");
  assert.equal(superadminRoute("/unknown"), undefined);
});

test("unauthorised module requests notify the shared shell without treating a bad login as session expiry", async (t) => {
  const { request, platformSessionExpiredEvent } =
    await import("../lib/api.ts");
  const previous = Object.getOwnPropertyDescriptor(globalThis, "window");
  const events = [];
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      dispatchEvent(event) {
        events.push(event.type);
      },
    },
  });
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, "window", previous);
    else delete globalThis.window;
  });
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ message: "Please sign in." }, { status: 401 }),
  );
  await assert.rejects(
    request("platform/partner-applications"),
    (e) => e.status === 401,
  );
  assert.deepEqual(events, [platformSessionExpiredEvent]);
  await assert.rejects(
    request("platform/auth/login", "POST", {}),
    (e) => e.status === 401,
  );
  assert.equal(events.length, 1);
});
