import test from "node:test";
import assert from "node:assert/strict";
import { platformOperations } from "../lib/api.ts";
const before = {
  version: 1,
  stores: [],
  activity: [],
  invoices: [],
  tickets: [],
  businesses: [
    {
      id: "17",
      name: "LifeCare",
      storeLimit: 1,
      storeCount: 1,
      recordVersion: "8",
    },
  ],
};
test("changing a business allowance sends its business ID and expected revision only once", () => {
  const after = {
    ...before,
    businesses: [{ ...before.businesses[0], storeLimit: 3 }],
  };
  assert.deepEqual(platformOperations(before, after), [
    {
      kind: "business.update",
      id: "17",
      expectedVersion: "8",
      data: { storeLimit: 3 },
    },
  ]);
});
test("render-only counts and unchanged allowances never issue an approval command", () => {
  assert.deepEqual(
    platformOperations(before, {
      ...before,
      businesses: [{ ...before.businesses[0], storeCount: 2 }],
    }),
    [],
  );
  assert.deepEqual(platformOperations(before, before), []);
});
