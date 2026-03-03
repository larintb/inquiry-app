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
  const [nameSearch, setNameSearch] = useState("");
  const [isPending, startTransition] = useTransition();

  const searchResults =
    nameSearch.trim().length >= 2
      ? employees.filter((e) =>
          e.full_name.toLowerCase().includes(nameSearch.trim().toLowerCase())
        )
      : [];

  const employee = employees[currentIndex];
  const employeeSizes = sizes[employee.id] ?? {};
  const allSizesSet = kitItems.every((item) => employeeSizes[item.id]);
  const alreadySigned = !!employee.signed_at;
  const signedCount = employees.filter((e) => e.signed_at).length;
  const completedCount = employees.filter(
    (e) => sizes[e.id] && kitItems.every((item) => sizes[e.id]?.[item.id])
  ).length;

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

  return (
    <div className="space-y-4">

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-3 text-center">
        <div className="rounded-xl bg-white border border-gray-200 py-3 px-2">
          <p className="text-2xl font-bold text-gray-800">{employees.length}</p>
          <p className="text-xs text-gray-500 mt-0.5">Total</p>
        </div>
        <div className="rounded-xl bg-white border border-blue-200 py-3 px-2">
          <p className="text-2xl font-bold text-blue-600">{completedCount}</p>
          <p className="text-xs text-blue-500 mt-0.5">Con tallas</p>
        </div>
        <div className="rounded-xl bg-white border border-green-200 py-3 px-2">
          <p className="text-2xl font-bold text-green-600">{signedCount}</p>
          <p className="text-xs text-green-500 mt-0.5">Firmados</p>
        </div>
      </div>

      {/* Progress bar */}
      <div className="space-y-1">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
          <div
            className="h-full rounded-full bg-blue-500 transition-all duration-300"
            style={{ width: `${(completedCount / employees.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Name search */}
      <div className="relative">
        <div className="relative">
          <span className="absolute inset-y-0 left-3 flex items-center text-gray-400 pointer-events-none">
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" />
            </svg>
          </span>
          <input
            type="text"
            placeholder="Buscar empleado por nombre…"
            value={nameSearch}
            onChange={(e) => setNameSearch(e.target.value)}
            className="w-full rounded-xl border border-gray-200 bg-white pl-9 pr-4 py-2.5 text-sm shadow-sm focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
          {nameSearch && (
            <button
              type="button"
              onClick={() => setNameSearch("")}
              className="absolute inset-y-0 right-3 flex items-center text-gray-400 hover:text-gray-600"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
        {searchResults.length > 0 && (
          <ul className="absolute z-20 mt-1.5 w-full rounded-xl border border-gray-200 bg-white shadow-xl overflow-hidden">
            {searchResults.map((emp, i) => {
              const idx = employees.indexOf(emp);
              const empSizes = sizes[emp.id] ?? {};
              const empComplete = kitItems.every((item) => empSizes[item.id]);
              return (
                <li key={emp.id}>
                  <button
                    type="button"
                    onClick={() => { goTo(idx); setNameSearch(""); }}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-gray-50 transition-colors"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-100 text-xs font-bold text-gray-600">
                      {emp.position}
                    </span>
                    <span className="flex-1 text-sm font-medium text-gray-800">{emp.full_name}</span>
                    {emp.signed_at ? (
                      <span className="shrink-0 rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-700">Firmado</span>
                    ) : empComplete ? (
                      <span className="shrink-0 rounded-full bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-700">Con tallas</span>
                    ) : null}
                  </button>
                  {i < searchResults.length - 1 && <hr className="border-gray-100 mx-4" />}
                </li>
              );
            })}
          </ul>
        )}
        {nameSearch.trim().length >= 2 && searchResults.length === 0 && (
          <p className="absolute z-20 mt-1.5 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-400 shadow-xl">
            Sin resultados para &quot;{nameSearch}&quot;
          </p>
        )}
      </div>

      {/* Employee card */}
      <div className={`rounded-2xl border-2 bg-white shadow-sm transition-colors ${
        alreadySigned ? "border-green-200" : allSizesSet ? "border-blue-200" : "border-gray-200"
      }`}>

        {/* Card header */}
        <div className={`flex items-center justify-between rounded-t-2xl px-5 py-4 ${
          alreadySigned ? "bg-green-50" : allSizesSet ? "bg-blue-50" : "bg-gray-50"
        }`}>
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-gray-400">
              #{employee.position} de {employees.length}
            </p>
            <h2 className="text-lg font-bold text-gray-900 mt-0.5 leading-tight">
              {employee.full_name}
            </h2>
          </div>
          <div className="shrink-0">
            {alreadySigned ? (
              <span className="flex items-center gap-1.5 rounded-full bg-green-100 px-3 py-1.5 text-xs font-semibold text-green-700 ring-1 ring-green-200">
                <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                Firmado
              </span>
            ) : allSizesSet ? (
              <span className="flex items-center gap-1.5 rounded-full bg-blue-100 px-3 py-1.5 text-xs font-semibold text-blue-700 ring-1 ring-blue-200">
                <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                Tallas listas
              </span>
            ) : (
              <span className="rounded-full bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-500">
                {Object.keys(employeeSizes).length}/{kitItems.length} tallas
              </span>
            )}
          </div>
        </div>

        {/* Size selectors */}
        <div className="divide-y divide-gray-100">
          {kitItems.map((item) => {
            const selected = employeeSizes[item.id];
            return (
              <div key={item.id} className="px-5 py-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-gray-700">{getItemLabel(item)}</p>
                  {selected ? (
                    <span className="flex items-center gap-1 text-xs font-bold text-green-600">
                      <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                      {selected}
                    </span>
                  ) : (
                    <span className="text-xs text-gray-400">Sin talla</span>
                  )}
                </div>
                <div className="grid grid-cols-8 gap-1.5">
                  {SIZES.map((s) => (
                    <button
                      key={s}
                      type="button"
                      disabled={alreadySigned}
                      onClick={() => handleSizeChange(item.id, s)}
                      className={`relative h-11 rounded-xl text-xs font-bold transition-all active:scale-95 disabled:cursor-not-allowed ${
                        selected === s
                          ? "bg-blue-600 text-white shadow-md shadow-blue-200 ring-2 ring-blue-600 ring-offset-1"
                          : "border border-gray-200 bg-white text-gray-600 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-40"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Signature section */}
        <div className="px-5 pb-5">
          {!alreadySigned && allSizesSet && !showSignature && (
            <button
              onClick={() => setShowSignature(true)}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 py-3.5 text-sm font-semibold text-white shadow-sm shadow-green-200 hover:bg-green-700 active:scale-[0.98] transition-all"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
              </svg>
              Capturar firma
            </button>
          )}

          {!alreadySigned && showSignature && (
            <div className="mt-2">
              <SignatureCapture
                employeeId={employee.id}
                inquiryId={inquiryId}
                employeeName={employee.full_name}
                onSaved={() => {
                  setShowSignature(false);
                  router.refresh();
                  const nextUnsigned = employees.findIndex(
                    (e, i) => i > currentIndex && !e.signed_at
                  );
                  if (nextUnsigned !== -1) {
                    setTimeout(() => goTo(nextUnsigned), 300);
                  }
                }}
              />
            </div>
          )}

          {alreadySigned && employee.signature_url && (
            <div className="mt-2 space-y-1.5">
              <p className="text-xs font-medium text-gray-400 uppercase tracking-wide">Firma registrada</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={employee.signature_url}
                alt={`Firma de ${employee.full_name}`}
                className="h-20 w-auto rounded-lg border border-gray-200 bg-gray-50"
              />
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => goTo(currentIndex - 1)}
          disabled={currentIndex === 0}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-600 shadow-sm hover:bg-gray-50 disabled:opacity-30 active:scale-95 transition-all"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        {/* Employee quick-jump */}
        <div className="flex flex-1 flex-wrap gap-1.5 justify-center">
          {employees.map((emp, i) => (
            <button
              key={emp.id}
              onClick={() => goTo(i)}
              title={emp.full_name}
              className={`h-8 w-8 rounded-full text-xs font-bold transition-all active:scale-95 ${
                i === currentIndex
                  ? "bg-blue-600 text-white shadow-md shadow-blue-200 scale-110"
                  : emp.signed_at
                    ? "bg-green-100 text-green-700 hover:bg-green-200"
                    : sizes[emp.id] && kitItems.every((item) => sizes[emp.id]?.[item.id])
                      ? "bg-blue-100 text-blue-700 hover:bg-blue-200"
                      : "bg-gray-100 text-gray-500 hover:bg-gray-200"
              }`}
            >
              {emp.position}
            </button>
          ))}
        </div>

        <button
          onClick={() => goTo(currentIndex + 1)}
          disabled={currentIndex === employees.length - 1}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-600 shadow-sm hover:bg-gray-50 disabled:opacity-30 active:scale-95 transition-all"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      {isPending && (
        <p className="text-center text-xs text-gray-400">Guardando…</p>
      )}
    </div>
  );
}
