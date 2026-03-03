"use client";

import { useRef, useState } from "react";
import SignatureCanvas from "react-signature-canvas";
import { toast } from "sonner";
import { saveEmployeeSignature } from "@/lib/actions/employees";

type Props = {
  employeeId: string;
  inquiryId: string;
  employeeName: string;
  onSaved: () => void;
};

export default function SignatureCapture({
  employeeId,
  inquiryId,
  employeeName,
  onSaved,
}: Props) {
  const sigRef = useRef<SignatureCanvas>(null);
  const [saving, setSaving] = useState(false);

  function handleClear() {
    sigRef.current?.clear();
  }

  async function handleSave() {
    if (!sigRef.current || sigRef.current.isEmpty()) {
      toast.error("La firma está vacía");
      return;
    }

    const base64 = sigRef.current.toDataURL("image/png");
    setSaving(true);
    try {
      await saveEmployeeSignature(employeeId, inquiryId, base64);
      toast.success("Firma guardada");
      onSaved();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al guardar firma");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-gray-600">
        <span className="font-medium">{employeeName}</span> — confirma sus tallas
        firmando a continuación:
      </p>

      <div className="overflow-hidden rounded-xl border-2 border-gray-300 bg-white">
        <SignatureCanvas
          ref={sigRef}
          penColor="black"
          canvasProps={{
            className: "w-full h-48",
            style: { touchAction: "none" },
          }}
        />
      </div>

      <div className="flex gap-3">
        <button
          type="button"
          onClick={handleClear}
          className="flex-1 rounded-lg border border-gray-300 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          Limpiar
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="flex-1 rounded-lg bg-green-600 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-60"
        >
          {saving ? "Guardando…" : "Guardar firma"}
        </button>
      </div>
    </div>
  );
}
