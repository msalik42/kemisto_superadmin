export type NewBusiness = {
  pharmacyName: string;
  slug: string;
  ownerName: string;
  ownerEmail: string;
  phone: string;
  city: string;
  plan: "Starter" | "Professional" | "Business";
  accessMethod: "invite" | "password";
  password: string;
};
export type CreatedBusiness = {
  businessId: string;
  pharmacyId: string;
  ownerId: string;
  pharmacyName: string;
  ownerEmail: string;
  slug: string;
  status: "Invited" | "Active";
  loginUrl: string;
  setupLink?: string;
  expiresAt?: string;
  emailDeliveryConfigured?: boolean;
};
export const emptyBusiness: NewBusiness = {
  pharmacyName: "",
  slug: "",
  ownerName: "",
  ownerEmail: "",
  phone: "",
  city: "",
  plan: "Starter",
  accessMethod: "invite",
  password: "",
};
const reserved = new Set([
  "www",
  "admin",
  "superadmin",
  "api",
  "mail",
  "support",
  "app",
  "static",
  "assets",
  "localhost",
]);
export function addressError(value: string) {
  if (!value) return "Enter a website address.";
  if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(value))
    return "Use lowercase letters, numbers and hyphens. Start and end with a letter or number.";
  return reserved.has(value) ? "This address is reserved." : "";
}
export function businessErrors(input: NewBusiness) {
  const errors: Partial<Record<keyof NewBusiness, string>> = {};
  if (
    input.pharmacyName.trim().length < 2 ||
    input.pharmacyName.trim().length > 160
  )
    errors.pharmacyName = "Enter a pharmacy name (2–160 characters).";
  if (input.ownerName.trim().length < 2 || input.ownerName.trim().length > 160)
    errors.ownerName = "Enter the owner's full name (2–160 characters).";
  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.ownerEmail.trim()) ||
    input.ownerEmail.trim().length > 254
  )
    errors.ownerEmail = "Enter a valid owner email.";
  const phone = input.phone.trim().replace(/[\s().-]/g, "");
  if (
    !/^\+?[1-9]\d{7,14}$/.test(phone) ||
    (!phone.startsWith("+") && !/^(?:91)?[6-9]\d{9}$/.test(phone))
  )
    errors.phone = "Enter a valid phone number with country code.";
  if (input.city.trim().length > 100)
    errors.city = "Use no more than 100 characters.";
  if (addressError(input.slug)) errors.slug = addressError(input.slug);
  if (
    input.accessMethod === "password" &&
    (input.password.length < 12 || input.password.length > 128)
  )
    errors.password = "Use 12–128 characters.";
  return errors;
}
export function businessPayload(input: NewBusiness) {
  const { password, ...rest } = input;
  return {
    ...rest,
    pharmacyName: rest.pharmacyName.trim(),
    ownerName: rest.ownerName.trim(),
    ownerEmail: rest.ownerEmail.trim().toLowerCase(),
    city: rest.city.trim(),
    ...(input.accessMethod === "password" ? { password } : {}),
  };
}
