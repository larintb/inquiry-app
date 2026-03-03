import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import MeasureClient from "./MeasureClient";

export default async function MeasurePage({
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
  ] = await Promise.all([
    supabase
      .from("inquiries")
      .select("id, name, hospital_name")
      .eq("id", id)
      .single(),
    supabase
      .from("inquiry_kit_items")
      .select(
        "id, position, display_name, product_id, variant_id, products(name), product_variants(color)"
      )
      .eq("inquiry_id", id)
      .order("position"),
    supabase
      .from("inquiry_employees")
      .select("id, position, full_name, signed_at, signature_url")
      .eq("inquiry_id", id)
      .order("position"),
  ]);

  if (!inquiry) notFound();
  if (!kitItems || kitItems.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500">Este pedido no tiene prendas en el kit.</p>
          <Link href={`/inquiries/${id}`} className="mt-2 text-sm text-blue-600 hover:underline block">
            Volver al pedido
          </Link>
        </div>
      </div>
    );
  }

  if (!employees || employees.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500">Importa la lista de empleados primero.</p>
          <Link href={`/inquiries/${id}/employees`} className="mt-2 text-sm text-blue-600 hover:underline block">
            Ir a empleados
          </Link>
        </div>
      </div>
    );
  }

  // Fetch actual sizes for these employees
  const employeeIds = employees.map((e) => e.id);
  const { data: employeeSizes } = await supabase
    .from("inquiry_employee_sizes")
    .select("employee_id, kit_item_id, size")
    .in("employee_id", employeeIds);

  return (
    <div className="min-h-screen">
      <header className="border-b border-gray-200 bg-white px-6 py-4">
        <div className="mx-auto max-w-2xl">
          <nav className="mb-1 text-xs text-gray-500">
            <Link href="/inquiries" className="hover:underline">Pedidos</Link>{" "}
            /{" "}
            <Link href={`/inquiries/${id}`} className="hover:underline">{inquiry.name}</Link>{" "}
            / Tallas
          </nav>
          <h1 className="text-xl font-semibold">
            {inquiry.hospital_name} — Toma de tallas
          </h1>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-6 py-8">
        <MeasureClient
          inquiryId={id}
          kitItems={kitItems}
          employees={employees}
          initialSizes={employeeSizes ?? []}
        />
      </main>
    </div>
  );
}
