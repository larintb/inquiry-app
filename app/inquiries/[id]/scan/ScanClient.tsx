"use client";

import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { processScan, undoLastScan } from "@/lib/actions/scanner";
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
};

type EmployeeSize = {
  employee_id: string;
  kit_item_id: string;
  size: string;
};

type ScannedItem = {
  id: string;
  kit_item_id: string;
  assigned_employee_id: string;
  scanned_at: string;
};

type Props = {
  inquiryId: string;
  kitItems: KitItem[];
  employees: Employee[];
  employeeSizes: EmployeeSize[];
  initialScannedItems: ScannedItem[];
};

type ScanFeedback = {
  type: "success" | "error";
  message: string;
};

export default function ScanClient({
  inquiryId,
  kitItems,
  employees,
  employeeSizes,
  initialScannedItems,
}: Props) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [barcode, setBarcode] = useState("");
  const scannedItems = initialScannedItems;
  const [feedback, setFeedback] = useState<ScanFeedback | null>(null);
  const [isPending, startTransition] = useTransition();

  function getItemLabel(item: KitItem) {
    return (
      item.display_name ??
      `${item.products?.name ?? "Prenda"} — ${item.product_variants?.color ?? ""}`
    );
  }

  function showFeedback(type: "success" | "error", message: string) {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 3000);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const value = barcode.trim();
    if (!value) return;
    setBarcode("");

    startTransition(async () => {
      const result = await processScan(inquiryId, value);
      if (result.ok) {
        showFeedback(
          "success",
          `✓ Asignado a: ${result.assignedTo} (#${result.position})`
        );
        router.refresh();
      } else {
        showFeedback("error", result.error);
        toast.error(result.error);
      }
    });
  }

  function handleUndo() {
    startTransition(async () => {
      const result = await undoLastScan(inquiryId);
      if (result.ok) {
        toast.success("Último escaneo deshecho");
        router.refresh();
      } else {
        toast.error(result.error ?? "Error al deshacer");
      }
    });
  }

  // Build progress grid:
  // For each (kit_item, employee) → is scanned?
  function isAssigned(kitItemId: string, employeeId: string) {
    return scannedItems.some(
      (s) =>
        s.kit_item_id === kitItemId && s.assigned_employee_id === employeeId
    );
  }

  // Sync local scanned items from server after refresh
  // (router.refresh() triggers a re-render with new initialScannedItems)

  const totalExpected = employees.length * kitItems.length;
  const totalScanned = scannedItems.length;

  return (
    <div className="space-y-6">
      {/* Scanner input */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Escanear prenda</h2>
          <span className="text-sm text-gray-500">
            {totalScanned} / {totalExpected} piezas
          </span>
        </div>

        <div className="relative">
          <input
            ref={inputRef}
            type="text"
            value={barcode}
            onChange={(e) => setBarcode(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Escanea el código de barras aquí…"
            autoFocus
            disabled={isPending}
            className={`w-full rounded-xl border-2 px-4 py-4 text-lg font-mono focus:outline-none transition-colors ${
              isPending
                ? "border-gray-200 bg-gray-50"
                : "border-blue-300 bg-white focus:border-blue-500"
            }`}
          />
          {isPending && (
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-gray-400">
              Procesando…
            </span>
          )}
        </div>

        {/* Feedback banner */}
        {feedback && (
          <div
            className={`rounded-lg px-4 py-3 text-sm font-medium transition-all ${
              feedback.type === "success"
                ? "bg-green-100 text-green-800"
                : "bg-red-100 text-red-800"
            }`}
          >
            {feedback.message}
          </div>
        )}

        {/* Progress bar */}
        <div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-gray-200">
            <div
              className="h-full rounded-full bg-green-500 transition-all duration-500"
              style={{
                width: totalExpected > 0
                  ? `${(totalScanned / totalExpected) * 100}%`
                  : "0%",
              }}
            />
          </div>
          <p className="mt-1 text-right text-xs text-gray-500">
            {totalExpected > 0
              ? Math.round((totalScanned / totalExpected) * 100)
              : 0}
            % completado
          </p>
        </div>

        <div className="flex items-center justify-between">
          <p className="text-xs text-gray-400">
            El cursor debe estar en el campo de texto para escanear
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => inputRef.current?.focus()}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
            >
              Re-enfocar
            </button>
            <button
              onClick={handleUndo}
              disabled={isPending || scannedItems.length === 0}
              className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-40"
            >
              Deshacer último
            </button>
          </div>
        </div>
      </div>

      {/* Progress grid */}
      {kitItems.length > 0 && employees.length > 0 && (
        <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
          <div className="border-b border-gray-100 px-6 py-4">
            <h2 className="font-semibold">Estado por empleado y prenda</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-3 py-2 text-left font-medium text-gray-500 sticky left-0 bg-gray-50">
                    Empleado
                  </th>
                  {kitItems.map((item) => (
                    <th
                      key={item.id}
                      className="px-3 py-2 text-center font-medium text-gray-500 whitespace-nowrap"
                    >
                      {getItemLabel(item)}
                    </th>
                  ))}
                  <th className="px-3 py-2 text-center font-medium text-gray-500">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {employees.map((emp) => {
                  const assignedCount = kitItems.filter((item) =>
                    isAssigned(item.id, emp.id)
                  ).length;
                  return (
                    <tr key={emp.id} className="hover:bg-gray-50">
                      <td className="px-3 py-2 font-medium sticky left-0 bg-white whitespace-nowrap">
                        <span className="text-gray-400 mr-1">#{emp.position}</span>
                        {emp.full_name}
                      </td>
                      {kitItems.map((item) => {
                        const assigned = isAssigned(item.id, emp.id);
                        const size = employeeSizes.find(
                          (s) =>
                            s.employee_id === emp.id && s.kit_item_id === item.id
                        )?.size;
                        return (
                          <td
                            key={item.id}
                            className="px-3 py-2 text-center"
                            title={size ? `Talla: ${size}` : "Sin talla registrada"}
                          >
                            {assigned ? (
                              <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-green-100 text-green-700 font-bold">
                                ✓
                              </span>
                            ) : (
                              <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-gray-100 text-gray-400">
                                {size ?? "—"}
                              </span>
                            )}
                          </td>
                        );
                      })}
                      <td className="px-3 py-2 text-center">
                        <span
                          className={`font-semibold ${
                            assignedCount === kitItems.length
                              ? "text-green-600"
                              : "text-gray-600"
                          }`}
                        >
                          {assignedCount}/{kitItems.length}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
