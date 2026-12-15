import { notFound } from "next/navigation";
import PharmacyDetails from "../../../../components/modules/pharmacy-details";
export const metadata = { title: "Pharmacy details | Kemisto Superadmin" };
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  return <PharmacyDetails id={id} />;
}
