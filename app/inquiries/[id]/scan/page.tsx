import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import ScanClient from "./ScanClient";

export default async function ScanPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [
    { data: inquiry },
    { data: kitItems },
    { data: employees },
    { data: scannedItems },
  ] = await Promise.all([
    supabase
      .from("inquiries")
      .select("id, name, hospital_name")
      .eq("id", id)
      .single(),
    supabase
      .from("inquiry_kit_items")
      .select("id, position, display_name, products(name), product_variants(color)")
      .eq("inquiry_id", id)
      .order("position"),
    supabase
      .from("inquiry_employees")
      .select("id, position, full_name")
      .eq("inquiry_id", id)
      .order("position"),
    supabase
      .from("inquiry_scanned_items")
      .select("id, kit_item_id, assigned_employee_id, scanned_at")
      .eq("inquiry_id", id)
      .order("scanned_at"),
  ]);

  if (!inquiry) notFound();

  // Fetch employee sizes properly
  const kitItemIds = (kitItems ?? []).map((k) => k.id);
  const { data: sizes } = await supabase
    .from("inquiry_employee_sizes")
    .select("employee_id, kit_item_id, size")
    .in("kit_item_id", kitItemIds);

  return (
    <div className="min-h-screen">
      <header className="border-b border-gray-200 bg-white px-6 py-4">
        <div className="mx-auto max-w-5xl flex items-center justify-between">
          <div>
            <nav className="mb-1 text-xs text-gray-500">
              <Link href="/inquiries" className="hover:underline">Pedidos</Link>{" "}
              /{" "}
              <Link href={`/inquiries/${id}`} className="hover:underline">{inquiry.name}</Link>{" "}
              / Escaneo
            </nav>
            <h1 className="text-xl font-semibold">
              {inquiry.hospital_name} — Recepción de prendas
            </h1>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-8">
        <ScanClient
          inquiryId={id}
          kitItems={kitItems ?? []}
          employees={employees ?? []}
          employeeSizes={sizes ?? []}
          initialScannedItems={scannedItems ?? []}
        />
      </main>
    </div>
  );
}
