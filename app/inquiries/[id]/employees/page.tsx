import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import EmployeeImport from "./EmployeeImport";

export default async function EmployeesPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: inquiry }, { data: employees }] = await Promise.all([
    supabase
      .from("inquiries")
      .select("id, name, hospital_name, status")
      .eq("id", id)
      .single(),
    supabase
      .from("inquiry_employees")
      .select("id, position, full_name, signed_at")
      .eq("inquiry_id", id)
      .order("position"),
  ]);

  if (!inquiry) notFound();

  return (
    <div className="min-h-screen">
      <header className="border-b border-gray-200 bg-white px-6 py-4">
        <div className="mx-auto max-w-3xl">
          <nav className="mb-1 text-xs text-gray-500">
            <Link href="/inquiries" className="hover:underline">
              Pedidos
            </Link>{" "}
            /{" "}
            <Link href={`/inquiries/${id}`} className="hover:underline">
              {inquiry.name}
            </Link>{" "}
            / Empleados
          </nav>
          <h1 className="text-xl font-semibold">{inquiry.hospital_name} — Lista de empleados</h1>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-8 space-y-6">
        <EmployeeImport
          inquiryId={id}
          existingEmployees={employees ?? []}
        />
      </main>
    </div>
  );
}
