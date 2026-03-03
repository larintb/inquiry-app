"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export type ScanResult =
  | { ok: true; assignedTo: string; position: number }
  | { ok: false; error: string };

export async function processScan(
  inquiryId: string,
  barcode: string
): Promise<ScanResult> {
  const supabase = await createClient();

  // 1. Look up barcode in existing inventory table
  const { data: inventoryItem, error: invError } = await supabase
    .from("inventory")
    .select("id, size, variant_id")
    .eq("barcode", barcode)
    .maybeSingle();

  if (invError) return { ok: false, error: invError.message };
  if (!inventoryItem) return { ok: false, error: "Código de barras no encontrado" };

  // 2. Find the kit item for this inquiry that matches the scanned variant
  const { data: kitItem, error: kitError } = await supabase
    .from("inquiry_kit_items")
    .select("id")
    .eq("inquiry_id", inquiryId)
    .eq("variant_id", inventoryItem.variant_id)
    .maybeSingle();

  if (kitError) return { ok: false, error: kitError.message };
  if (!kitItem)
    return { ok: false, error: "Este producto no pertenece al kit de este pedido" };

  // 3. Find employees who need this size for this kit item, ordered by position
  const { data: employeeSizes, error: sizesError } = await supabase
    .from("inquiry_employee_sizes")
    .select("employee_id, inquiry_employees!inner(id, position, full_name)")
    .eq("kit_item_id", kitItem.id)
    .eq("size", inventoryItem.size)
    .order("inquiry_employees(position)", { ascending: true });

  if (sizesError) return { ok: false, error: sizesError.message };
  if (!employeeSizes || employeeSizes.length === 0)
    return { ok: false, error: "Ningún empleado pidió esta talla para esta prenda" };

  const employeeIds = employeeSizes.map((es) => es.employee_id);

  // 4. Find which of those employees already have a piece assigned for this kit item
  const { data: alreadyScanned, error: scanError } = await supabase
    .from("inquiry_scanned_items")
    .select("assigned_employee_id")
    .eq("inquiry_id", inquiryId)
    .eq("kit_item_id", kitItem.id)
    .in("assigned_employee_id", employeeIds);

  if (scanError) return { ok: false, error: scanError.message };

  const assignedIds = new Set(
    (alreadyScanned ?? []).map((s) => s.assigned_employee_id)
  );

  // 5. Pick the first unassigned employee (first-come-first-served by position)
  const nextEmployee = employeeSizes.find(
    (es) => !assignedIds.has(es.employee_id)
  );

  if (!nextEmployee)
    return {
      ok: false,
      error: "Excedente — ya se escanearon todas las piezas de esta talla",
    };

  const employee = nextEmployee.inquiry_employees as {
    id: string;
    position: number;
    full_name: string;
  };

  // 6. Record the scan
  const { error: insertError } = await supabase
    .from("inquiry_scanned_items")
    .insert({
      inquiry_id: inquiryId,
      inventory_id: inventoryItem.id,
      kit_item_id: kitItem.id,
      assigned_employee_id: employee.id,
    });

  if (insertError) return { ok: false, error: insertError.message };

  revalidatePath(`/inquiries/${inquiryId}/scan`);
  return { ok: true, assignedTo: employee.full_name, position: employee.position };
}

export async function undoLastScan(inquiryId: string): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();

  // Find the most recently scanned item for this inquiry
  const { data: lastScan, error: fetchError } = await supabase
    .from("inquiry_scanned_items")
    .select("id")
    .eq("inquiry_id", inquiryId)
    .order("scanned_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (fetchError) return { ok: false, error: fetchError.message };
  if (!lastScan) return { ok: false, error: "No hay escaneos para deshacer" };

  const { error: deleteError } = await supabase
    .from("inquiry_scanned_items")
    .delete()
    .eq("id", lastScan.id);

  if (deleteError) return { ok: false, error: deleteError.message };

  revalidatePath(`/inquiries/${inquiryId}/scan`);
  return { ok: true };
}
