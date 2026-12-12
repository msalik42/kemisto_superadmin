export type Role = "Owner" | "Manager" | "Viewer";
export type Medicine = {
  id: string;
  name: string;
  sku: string;
  pack: string;
  quantity: number;
  price: number;
};
export type Licence = {
  id: string;
  number: string;
  holder: string;
  premises: string;
  visible: boolean;
};
export type Pharmacist = {
  id: string;
  name: string;
  qualification: string;
  registration: string;
  photo: string;
  visible: boolean;
};
export type Staff = {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: "Active" | "Invited";
};
export type Store = {
  recordVersion?: string;
  id: string;
  name: string;
  slug: string;
  city: string;
  address: string;
  phone: string;
  email: string;
  hours: string;
  description: string;
  published: boolean;
  suspended: boolean;
  template: string;
  plan: string;
  domain: string;
  domainStatus: string;
  logo: string;
  medicines: Medicine[];
  licences: Licence[];
  pharmacists: Pharmacist[];
  staff: Staff[];
  sync: {
    software: string;
    connected: boolean;
    automatic: boolean;
    last: string;
    status: string;
  };
};
export type Activity = {
  id: string;
  storeId: string;
  action: string;
  date: string;
};
export type Invoice = {
  id: string;
  storeId: string;
  plan: string;
  amount: number;
  date: string;
  status: string;
};
export type Ticket = {
  recordVersion?: string;
  id: string;
  storeId: string;
  subject: string;
  message: string;
  status: "Open" | "Resolved";
};
export type Demo = {
  version: 1;
  stores: Store[];
  activity: Activity[];
  invoices: Invoice[];
  tickets: Ticket[];
};
export const plans = [
  {
    name: "Starter",
    price: 999,
    features: [
      "Website and QR website",
      "Inventory imports",
      "Public pharmacy profile",
    ],
  },
  {
    name: "Professional",
    price: 1999,
    features: [
      "All Starter features",
      "Stock sync agent API",
      "Templates and analytics",
    ],
  },
  {
    name: "Business",
    price: 3999,
    features: [
      "All Professional features",
      "Custom domain connection",
      "Staff and branch management",
    ],
  },
];
export function money(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
}
export function stamp(value: string) {
  return value ? new Date(value).toLocaleString("en-IN") : "No sync yet";
}
