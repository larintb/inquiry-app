import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import { SIZES } from "@/lib/supabase/types";

export default async function SummaryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: inquiry }, { data: kitItems }, { data: allSizes }] =
    await Promise.all([
      supabase
        .from("inquiries")
        .select("id, name, hospital_name, price_per_kit")
        .eq("id", id)
        .single(),
      supabase
        .from("inquiry_kit_items")
        .select("id, position, display_name, products(name), product_variants(color)")
        .eq("inquiry_id", id)
        .order("position"),
      supabase
        .from("inquiry_employee_sizes")
        .select("kit_item_id, size, inquiry_employees!inner(inquiry_id)")
        .eq("inquiry_employees.inquiry_id", id),
    ]);

  if (!inquiry) notFound();

  // Build summary: { kitItemId: { size: count } }
  const summary: Record<string, Record<string, number>> = {};
  for (const s of allSizes ?? []) {
    if (!summary[s.kit_item_id]) summary[s.kit_item_id] = {};
    summary[s.kit_item_id][s.size] = (summary[s.kit_item_id][s.size] ?? 0) + 1;
  }

  // Only show sizes that appear at least once across all kit items
  const usedSizes = SIZES.filter((size) =>
    Object.values(summary).some((counts) => counts[size])
  );

  const totalEmployees = Object.values(summary)[0]
    ? Object.values(Object.values(summary)[0]).reduce((a, b) => a + b, 0)
    : 0;

  function getLabel(item: { display_name: string | null; products: { name: string } | null; product_variants: { color: string } | null }) {
    return (
      item.display_name ??
      `${item.products?.name ?? "Prenda"} — ${item.product_variants?.color ?? ""}`
    );
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-gray-200 bg-white px-6 py-4 print:hidden">
        <div className="mx-auto max-w-4xl flex items-center justify-between">
          <div>
            <nav className="mb-1 text-xs text-gray-500">
              <Link href="/inquiries" className="hover:underline">Pedidos</Link>{" "}
              /{" "}
              <Link href={`/inquiries/${id}`} className="hover:underline">{inquiry.name}</Link>{" "}
              / Resumen
            </nav>
            <h1 className="text-xl font-semibold">
              {inquiry.hospital_name} — Resumen de tallas
            </h1>
          </div>
          <button
            onClick={() => window.print()}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Imprimir
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-8 space-y-6">
        {/* Print header */}
        <div className="hidden print:block mb-6">
          <h1 className="text-2xl font-bold">{inquiry.hospital_name}</h1>
          <p className="text-gray-600">{inquiry.name} — Resumen de tallas para proveedor</p>
        </div>

        {usedSizes.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 py-16 text-center text-gray-500">
            No hay tallas registradas todavía.
          </div>
        ) : (
          <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left font-medium text-gray-700">
                    Prenda
                  </th>
                  {usedSizes.map((size) => (
                    <th
                      key={size}
                      className="px-3 py-3 text-center font-medium text-gray-700"
                    >
                      {size}
                    </th>
                  ))}
                  <th className="px-4 py-3 text-center font-semibold text-gray-900">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(kitItems ?? []).map((item) => {
                  const counts = summary[item.id] ?? {};
                  const rowTotal = Object.values(counts).reduce(
                    (a, b) => a + b,
                    0
                  );
                  return (
                    <tr key={item.id}>
                      <td className="px-4 py-3 font-medium">
                        {getLabel(item as Parameters<typeof getLabel>[0])}
                      </td>
                      {usedSizes.map((size) => (
                        <td
                          key={size}
                          className="px-3 py-3 text-center text-gray-700"
                        >
                          {counts[size] ? (
                            <span className="font-semibold">{counts[size]}</span>
                          ) : (
                            <span className="text-gray-300">—</span>
                          )}
                        </td>
                      ))}
                      <td className="px-4 py-3 text-center font-bold text-gray-900">
                        {rowTotal}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="border-t-2 border-gray-300 bg-gray-50">
                <tr>
                  <td className="px-4 py-3 font-semibold text-gray-900">
                    Total piezas
                  </td>
                  {usedSizes.map((size) => {
                    const col = Object.values(summary).reduce(
                      (sum, counts) => sum + (counts[size] ?? 0),
                      0
                    );
                    return (
                      <td
                        key={size}
                        className="px-3 py-3 text-center font-bold text-gray-900"
                      >
                        {col || <span className="text-gray-300">—</span>}
                      </td>
                    );
                  })}
                  <td className="px-4 py-3 text-center font-bold text-blue-700">
                    {totalEmployees * (kitItems?.length ?? 1)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}

        {/* Invoice summary */}
        <div className="rounded-xl border border-gray-200 bg-white p-6">
          <h2 className="font-semibold mb-3">Resumen de facturación</h2>
          <div className="space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">Número de empleados</span>
              <span className="font-medium">{totalEmployees}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Precio por kit</span>
              <span className="font-medium">
                ${inquiry.price_per_kit.toLocaleString("es-MX")}
              </span>
            </div>
            <div className="flex justify-between border-t border-gray-200 pt-2 mt-2">
              <span className="font-semibold">Total</span>
              <span className="font-bold text-lg">
                ${(totalEmployees * inquiry.price_per_kit).toLocaleString("es-MX")}
              </span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
