import test from "node:test";
import assert from "node:assert/strict";
import {
  addressError,
  businessErrors,
  businessPayload,
  emptyBusiness,
} from "../lib/business-account.ts";
const input = {
  ...emptyBusiness,
  pharmacyName: "LifeCare Pharmacy",
  slug: "lifecare",
  ownerName: "Test Owner",
  ownerEmail: "owner@example.test",
  phone: "9876543210",
};
test("account creation reports missing and invalid fields", () => {
  const errors = businessErrors(emptyBusiness);
  for (const field of [
    "pharmacyName",
    "ownerName",
    "ownerEmail",
    "phone",
    "slug",
  ])
    assert(errors[field]);
  assert.deepEqual(businessErrors(input), {});
  assert(
    businessErrors({ ...input, accessMethod: "password", password: "short" })
      .password,
  );
  assert(
    !businessErrors({
      ...input,
      accessMethod: "password",
      password: "a-secure-initial-password",
    }).password,
  );
});
test("website addresses reject reserved names and malformed subdomains", () => {
  for (const slug of [
    "admin",
    "www",
    "superadmin",
    "-store",
    "store-",
    "a.b",
    "UPPER",
    "a".repeat(64),
  ])
    assert(addressError(slug));
  for (const slug of ["lifecare", "city-pharmacy", "a", "store2"])
    assert.equal(addressError(slug), "");
});
test("invitation payloads never include a previously entered password", () => {
  const invitation = businessPayload({
    ...input,
    ownerEmail: " Owner@Example.test ",
    pharmacyName: " Pharmacy ",
    password: "unused-secret",
  });
  assert.equal(invitation.ownerEmail, "owner@example.test");
  assert.equal(invitation.pharmacyName, "Pharmacy");
  assert(!("password" in invitation));
  const withPassword = businessPayload({
    ...input,
    accessMethod: "password",
    password: "long-initial-password",
  });
  assert.equal(withPassword.password, "long-initial-password");
});
