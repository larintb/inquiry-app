"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { SIZES } from "@/lib/supabase/types";
import { saveEmployeeSize } from "@/lib/actions/employees";
import SignatureCapture from "@/components/inquiries/SignatureCapture";
import { useRouter } from "next/navigation";

type KitItem = {
  id: string;
  position: number;
  display_name: string | null;
  products: { name: string } | null;
  product_variants: { color: string } | null;
};

type Employee = {
  id: string;
  position: number;
  full_name: string;
  signed_at: string | null;
  signature_url: string | null;
};

type EmployeeSize = {
  employee_id: string;
  kit_item_id: string;
  size: string;
};

type Props = {
  inquiryId: string;
  kitItems: KitItem[];
  employees: Employee[];
  initialSizes: EmployeeSize[];
};

export default function MeasureClient({
  inquiryId,
  kitItems,
  employees,
  initialSizes,
}: Props) {
  const router = useRouter();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [sizes, setSizes] = useState<Record<string, Record<string, string>>>(
    () => {
      const map: Record<string, Record<string, string>> = {};
      for (const s of initialSizes) {
        if (!map[s.employee_id]) map[s.employee_id] = {};
        map[s.employee_id][s.kit_item_id] = s.size;
      }
      return map;
    }
  );
  const [showSignature, setShowSignature] = useState(false);
  const [isPending, startTransition] = useTransition();

  const employee = employees[currentIndex];
  const employeeSizes = sizes[employee.id] ?? {};
  const allSizesSet = kitItems.every((item) => employeeSizes[item.id]);
  const alreadySigned = !!employee.signed_at;

  function getItemLabel(item: KitItem) {
    return (
      item.display_name ??
      `${item.products?.name ?? "Prenda"} — ${item.product_variants?.color ?? ""}`
    );
  }

  function handleSizeChange(kitItemId: string, size: string) {
    setSizes((prev) => ({
      ...prev,
      [employee.id]: { ...prev[employee.id], [kitItemId]: size },
    }));

    startTransition(async () => {
      try {
        await saveEmployeeSize(employee.id, kitItemId, size);
      } catch {
        toast.error("Error al guardar talla");
      }
    });
  }

  function goTo(index: number) {
    setShowSignature(false);
    setCurrentIndex(index);
  }

  const signedCount = employees.filter((e) => e.signed_at).length;

  return (
    <div className="space-y-6">
      {/* Progress bar */}
      <div>
        <div className="mb-1 flex items-center justify-between text-xs text-gray-500">
          <span>
            Empleado {currentIndex + 1} de {employees.length}
          </span>
          <span>{signedCount} firmados</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200">
          <div
            className="h-full rounded-full bg-blue-500 transition-all"
            style={{ width: `${((currentIndex + 1) / employees.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Employee card */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">
              Empleado #{employee.position}
            </p>
            <h2 className="text-xl font-semibold mt-0.5">{employee.full_name}</h2>
          </div>
          {alreadySigned && (
            <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-700">
              ✓ Firmado
            </span>
          )}
        </div>

        {/* Size selectors */}
        <div className="space-y-3">
          {kitItems.map((item) => (
            <div key={item.id} className="flex items-center gap-4">
              <label className="w-48 shrink-0 text-sm font-medium text-gray-700">
                {getItemLabel(item)}
              </label>
              <select
                value={employeeSizes[item.id] ?? ""}
                onChange={(e) => handleSizeChange(item.id, e.target.value)}
                disabled={alreadySigned}
                className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none disabled:bg-gray-100 disabled:text-gray-400"
              >
                <option value="">— Seleccionar —</option>
                {SIZES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              {employeeSizes[item.id] && (
                <span className="text-green-500 text-sm">✓</span>
              )}
            </div>
          ))}
        </div>

        {/* Signature section */}
        {!alreadySigned && allSizesSet && !showSignature && (
          <button
            onClick={() => setShowSignature(true)}
            className="w-full rounded-lg border-2 border-dashed border-green-300 py-3 text-sm font-medium text-green-700 hover:bg-green-50 transition-colors"
          >
            Capturar firma del empleado →
          </button>
        )}

        {!alreadySigned && showSignature && (
          <SignatureCapture
            employeeId={employee.id}
            inquiryId={inquiryId}
            employeeName={employee.full_name}
            onSaved={() => {
              setShowSignature(false);
              router.refresh();
              // Advance to next unsigned employee
              const nextUnsigned = employees.findIndex(
                (e, i) => i > currentIndex && !e.signed_at
              );
              if (nextUnsigned !== -1) {
                setTimeout(() => goTo(nextUnsigned), 300);
              }
            }}
          />
        )}

        {alreadySigned && employee.signature_url && (
          <div className="space-y-1">
            <p className="text-xs text-gray-500">Firma registrada</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={employee.signature_url}
              alt={`Firma de ${employee.full_name}`}
              className="h-20 w-auto rounded border border-gray-200"
            />
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => goTo(currentIndex - 1)}
          disabled={currentIndex === 0}
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
        >
          ← Anterior
        </button>

        {/* Employee quick-jump */}
        <div className="flex gap-1 flex-wrap justify-center max-w-xs">
          {employees.map((emp, i) => (
            <button
              key={emp.id}
              onClick={() => goTo(i)}
              title={emp.full_name}
              className={`h-7 w-7 rounded-full text-xs font-medium transition-colors ${
                i === currentIndex
                  ? "bg-blue-600 text-white"
                  : emp.signed_at
                    ? "bg-green-100 text-green-700"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {emp.position}
            </button>
          ))}
        </div>

        <button
          onClick={() => goTo(currentIndex + 1)}
          disabled={currentIndex === employees.length - 1}
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
        >
          Siguiente →
        </button>
      </div>

      {isPending && (
        <p className="text-center text-xs text-gray-400">Guardando…</p>
      )}
    </div>
  );
}
