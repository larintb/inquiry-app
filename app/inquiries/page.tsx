import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import type { Inquiry } from "@/lib/supabase/types";

const STATUS_LABELS: Record<string, string> = {
  draft: "Borrador",
  measuring: "Tomando tallas",
  ordered: "Pedido al proveedor",
  receiving: "Recibiendo",
  completed: "Completado",
};

const STATUS_COLORS: Record<string, string> = {
  draft: "bg-gray-100 text-gray-600",
  measuring: "bg-blue-100 text-blue-700",
  ordered: "bg-yellow-100 text-yellow-700",
  receiving: "bg-purple-100 text-purple-700",
  completed: "bg-green-100 text-green-700",
};

export default async function InquiriesPage() {
  const supabase = await createClient();

  const { data: inquiries, error } = await supabase
    .from("inquiries")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (
    <div className="min-h-screen">
      <header className="border-b border-gray-200 bg-white px-6 py-4">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <h1 className="text-xl font-semibold">Pedidos Institucionales</h1>
          <Link
            href="/inquiries/new"
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
          >
            + Nuevo pedido
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-8">
        {!inquiries || inquiries.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 py-20 text-center">
            <p className="text-gray-500">No hay pedidos aún.</p>
            <Link
              href="/inquiries/new"
              className="mt-4 inline-block text-sm font-medium text-blue-600 hover:underline"
            >
              Crear el primero
            </Link>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
            <table className="w-full text-sm">
              <thead className="border-b border-gray-200 bg-gray-50 text-left text-xs font-medium uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-3">Pedido</th>
                  <th className="px-4 py-3">Hospital</th>
                  <th className="px-4 py-3">Precio por kit</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(inquiries as Inquiry[]).map((inquiry) => (
                  <tr key={inquiry.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium">{inquiry.name}</td>
                    <td className="px-4 py-3 text-gray-600">
                      {inquiry.hospital_name}
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      ${inquiry.price_per_kit.toLocaleString("es-MX")}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_COLORS[inquiry.status] ?? "bg-gray-100 text-gray-600"}`}
                      >
                        {STATUS_LABELS[inquiry.status] ?? inquiry.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-500">
                      {new Date(inquiry.created_at).toLocaleDateString("es-MX")}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/inquiries/${inquiry.id}`}
                        className="text-blue-600 hover:underline"
                      >
                        Ver
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
