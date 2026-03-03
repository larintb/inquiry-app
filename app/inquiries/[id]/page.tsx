import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import type { InquiryStatus } from "@/lib/supabase/types";

type Step = {
  label: string;
  description: string;
  href: string;
  status: "complete" | "current" | "upcoming";
};

function getSteps(
  id: string,
  inquiryStatus: InquiryStatus,
  employeeCount: number,
  signedCount: number,
  totalSizes: number,
  scannedCount: number,
  totalExpected: number
): Step[] {
  const allSigned = employeeCount > 0 && signedCount === employeeCount;

  return [
    {
      label: "Pedido creado",
      description: "Información del hospital y kit definido",
      href: `/inquiries/${id}`,
      status: "complete",
    },
    {
      label: "Empleados importados",
      description:
        employeeCount > 0
          ? `${employeeCount} empleados cargados`
          : "Importar lista del hospital",
      href: `/inquiries/${id}/employees`,
      status: employeeCount > 0 ? "complete" : "current",
    },
    {
      label: "Tallas y firmas",
      description:
        allSigned
          ? "Todos los empleados firmaron"
          : employeeCount > 0
            ? `${signedCount} de ${employeeCount} firmados`
            : "Registrar tallas por empleado",
      href: `/inquiries/${id}/measure`,
      status:
        allSigned
          ? "complete"
          : employeeCount > 0
            ? "current"
            : "upcoming",
    },
    {
      label: "Resumen para proveedor",
      description: "Ver totales por talla y prenda",
      href: `/inquiries/${id}/summary`,
      status:
        allSigned ? "complete" : allSigned ? "current" : "upcoming",
    },
    {
      label: "Recepción de prendas",
      description:
        totalExpected > 0
          ? `${scannedCount} de ${totalExpected} piezas escaneadas`
          : "Escanear prendas al recibirlas",
      href: `/inquiries/${id}/scan`,
      status:
        scannedCount === totalExpected && totalExpected > 0
          ? "complete"
          : scannedCount > 0
            ? "current"
            : "upcoming",
    },
  ];
}

const STATUS_LABELS: Record<string, string> = {
  draft: "Borrador",
  measuring: "Tomando tallas",
  ordered: "Pedido al proveedor",
  receiving: "Recibiendo",
  completed: "Completado",
};

export default async function InquiryDetailPage({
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
      .select("*")
      .eq("id", id)
      .single(),
    supabase
      .from("inquiry_kit_items")
      .select("id, position, display_name, products(name), product_variants(color)")
      .eq("inquiry_id", id)
      .order("position"),
    supabase
      .from("inquiry_employees")
      .select("id, position, full_name, signed_at")
      .eq("inquiry_id", id)
      .order("position"),
    supabase
      .from("inquiry_scanned_items")
      .select("id")
      .eq("inquiry_id", id),
  ]);

  if (!inquiry) notFound();

  const employeeCount = employees?.length ?? 0;
  const signedCount = employees?.filter((e) => e.signed_at).length ?? 0;
  const scannedCount = scannedItems?.length ?? 0;
  const totalExpected = employeeCount * (kitItems?.length ?? 0);

  const steps = getSteps(
    id,
    inquiry.status as InquiryStatus,
    employeeCount,
    signedCount,
    0,
    scannedCount,
    totalExpected
  );

  function getItemLabel(item: { display_name: string | null; products: { name: string } | null; product_variants: { color: string } | null }) {
    return (
      item.display_name ??
      `${item.products?.name ?? "Prenda"} — ${item.product_variants?.color ?? ""}`
    );
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-gray-200 bg-white px-6 py-4">
        <div className="mx-auto max-w-4xl">
          <nav className="mb-1 text-xs text-gray-500">
            <Link href="/inquiries" className="hover:underline">Pedidos</Link>{" "}
            / {inquiry.name}
          </nav>
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-semibold">{inquiry.name}</h1>
            <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600">
              {STATUS_LABELS[inquiry.status] ?? inquiry.status}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-8 space-y-8">
        {/* Steps */}
        <div className="rounded-xl border border-gray-200 bg-white p-6">
          <h2 className="font-semibold mb-5">Progreso del pedido</h2>
          <ol className="space-y-4">
            {steps.map((step, i) => (
              <li key={i} className="flex items-start gap-4">
                <div
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    step.status === "complete"
                      ? "bg-green-500 text-white"
                      : step.status === "current"
                        ? "bg-blue-500 text-white"
                        : "bg-gray-200 text-gray-400"
                  }`}
                >
                  {step.status === "complete" ? "✓" : i + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p
                      className={`text-sm font-medium ${
                        step.status === "upcoming" ? "text-gray-400" : "text-gray-900"
                      }`}
                    >
                      {step.label}
                    </p>
                    {step.status !== "upcoming" && i > 0 && (
                      <Link
                        href={step.href}
                        className="shrink-0 text-xs text-blue-600 hover:underline"
                      >
                        {step.status === "complete" ? "Ver" : "Continuar →"}
                      </Link>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">{step.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          {/* Hospital info */}
          <div className="rounded-xl border border-gray-200 bg-white p-6 space-y-3">
            <h2 className="font-semibold">Hospital</h2>
            <dl className="space-y-1 text-sm">
              <div>
                <dt className="text-xs text-gray-500">Hospital</dt>
                <dd className="font-medium">{inquiry.hospital_name}</dd>
              </div>
              {inquiry.hospital_contact_name && (
                <div>
                  <dt className="text-xs text-gray-500">Contacto</dt>
                  <dd>{inquiry.hospital_contact_name}</dd>
                </div>
              )}
              {inquiry.hospital_contact_phone && (
                <div>
                  <dt className="text-xs text-gray-500">Teléfono</dt>
                  <dd>{inquiry.hospital_contact_phone}</dd>
                </div>
              )}
              <div>
                <dt className="text-xs text-gray-500">Precio por kit</dt>
                <dd className="font-semibold text-blue-700">
                  ${inquiry.price_per_kit.toLocaleString("es-MX")} MXN
                </dd>
              </div>
              {inquiry.notes && (
                <div>
                  <dt className="text-xs text-gray-500">Notas</dt>
                  <dd className="text-gray-600">{inquiry.notes}</dd>
                </div>
              )}
            </dl>
          </div>

          {/* Kit items */}
          <div className="rounded-xl border border-gray-200 bg-white p-6 space-y-3">
            <h2 className="font-semibold">Kit ({kitItems?.length ?? 0} prendas)</h2>
            {kitItems && kitItems.length > 0 ? (
              <ol className="space-y-2">
                {kitItems.map((item, i) => (
                  <li key={item.id} className="flex items-center gap-2 text-sm">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-100 text-xs font-semibold text-blue-700">
                      {i + 1}
                    </span>
                    <span>{getItemLabel(item as Parameters<typeof getItemLabel>[0])}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-gray-400">Sin prendas definidas</p>
            )}
          </div>
        </div>

        {/* Quick stats */}
        <div className="grid gap-4 grid-cols-3">
          <div className="rounded-xl border border-gray-200 bg-white p-5 text-center">
            <p className="text-2xl font-bold text-gray-900">{employeeCount}</p>
            <p className="text-xs text-gray-500 mt-1">Empleados</p>
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-5 text-center">
            <p className="text-2xl font-bold text-green-600">{signedCount}</p>
            <p className="text-xs text-gray-500 mt-1">Firmados</p>
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-5 text-center">
            <p className="text-2xl font-bold text-blue-600">{scannedCount}</p>
            <p className="text-xs text-gray-500 mt-1">
              Piezas escaneadas{" "}
              {totalExpected > 0 && (
                <span className="text-gray-400">/ {totalExpected}</span>
              )}
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
