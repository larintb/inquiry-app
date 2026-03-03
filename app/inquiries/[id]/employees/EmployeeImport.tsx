"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { read, utils } from "xlsx";
import { importEmployees, deleteAllEmployees } from "@/lib/actions/employees";
import { useRouter } from "next/navigation";

type Employee = {
  id: string;
  position: number;
  full_name: string;
  signed_at: string | null;
};

type Props = {
  inquiryId: string;
  existingEmployees: Employee[];
};

export default function EmployeeImport({ inquiryId, existingEmployees }: Props) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string[] | null>(null);
  const [loading, setLoading] = useState(false);

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = evt.target?.result;
        const workbook = read(data, { type: "binary" });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows: unknown[][] = utils.sheet_to_json(sheet, { header: 1 });

        // Find the column with the most text-like values (employee names)
        // Skip header row, take first two columns, pick the one with longer avg length
        const names: string[] = [];
        for (let i = 1; i < rows.length; i++) {
          const row = rows[i] as unknown[];
          if (!row || row.length === 0) continue;
          // Use second column if it looks like a name (longer text), otherwise first
          const col0 = String(row[0] ?? "").trim();
          const col1 = row[1] !== undefined ? String(row[1] ?? "").trim() : "";
          const name = col1.length > col0.length ? col1 : col0;
          if (name) names.push(name);
        }

        if (names.length === 0) {
          toast.error("No se encontraron nombres en el archivo");
          return;
        }

        setPreview(names);
      } catch {
        toast.error("No se pudo leer el archivo");
      }
    };
    reader.readAsBinaryString(file);
  }

  async function handleImport() {
    if (!preview) return;
    setLoading(true);
    try {
      if (existingEmployees.length > 0) {
        await deleteAllEmployees(inquiryId);
      }
      await importEmployees(inquiryId, preview);
      toast.success(`${preview.length} empleados importados`);
      setPreview(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al importar");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Upload section */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 space-y-4">
        <div>
          <h2 className="font-semibold">Importar desde Excel</h2>
          <p className="text-sm text-gray-500 mt-0.5">
            El archivo debe tener los nombres en la primera o segunda columna.
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          onChange={handleFile}
          className="block w-full text-sm text-gray-600 file:mr-4 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-medium file:text-blue-700 hover:file:bg-blue-100"
        />

        {preview && (
          <div className="space-y-3">
            <div className="rounded-lg border border-blue-200 bg-blue-50 p-3">
              <p className="text-sm font-medium text-blue-800">
                {preview.length} empleados detectados — vista previa:
              </p>
              <ul className="mt-2 max-h-48 overflow-y-auto text-sm text-blue-700 space-y-0.5">
                {preview.slice(0, 10).map((name, i) => (
                  <li key={i}>
                    {i + 1}. {name}
                  </li>
                ))}
                {preview.length > 10 && (
                  <li className="text-blue-500">…y {preview.length - 10} más</li>
                )}
              </ul>
            </div>

            {existingEmployees.length > 0 && (
              <p className="text-xs text-amber-600">
                Advertencia: esto reemplazará los {existingEmployees.length} empleados actuales.
              </p>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setPreview(null);
                  if (fileInputRef.current) fileInputRef.current.value = "";
                }}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancelar
              </button>
              <button
                onClick={handleImport}
                disabled={loading}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {loading ? "Importando…" : "Confirmar importación"}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Existing employee list */}
      {existingEmployees.length > 0 && (
        <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
          <div className="border-b border-gray-100 px-6 py-4 flex items-center justify-between">
            <h2 className="font-semibold">
              Empleados ({existingEmployees.length})
            </h2>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs font-medium uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">Nombre</th>
                <th className="px-4 py-3">Firma</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {existingEmployees.map((emp) => (
                <tr key={emp.id}>
                  <td className="px-4 py-3 text-gray-500">{emp.position}</td>
                  <td className="px-4 py-3 font-medium">{emp.full_name}</td>
                  <td className="px-4 py-3">
                    {emp.signed_at ? (
                      <span className="inline-flex items-center gap-1 text-xs text-green-700">
                        ✓ Firmado
                      </span>
                    ) : (
                      <span className="text-xs text-gray-400">Pendiente</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
