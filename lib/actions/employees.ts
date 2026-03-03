"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function importEmployees(inquiryId: string, names: string[]) {
  const supabase = await createClient();

  const rows = names.map((full_name, i) => ({
    inquiry_id: inquiryId,
    position: i + 1,
    full_name,
  }));

  const { error } = await supabase.from("inquiry_employees").insert(rows);
  if (error) throw new Error(error.message);

  revalidatePath(`/inquiries/${inquiryId}/employees`);
}

export async function deleteAllEmployees(inquiryId: string) {
  const supabase = await createClient();

  const { error } = await supabase
    .from("inquiry_employees")
    .delete()
    .eq("inquiry_id", inquiryId);

  if (error) throw new Error(error.message);
  revalidatePath(`/inquiries/${inquiryId}/employees`);
}

export async function saveEmployeeSize(
  employeeId: string,
  kitItemId: string,
  size: string
) {
  const supabase = await createClient();

  const { error } = await supabase
    .from("inquiry_employee_sizes")
    .upsert(
      { employee_id: employeeId, kit_item_id: kitItemId, size },
      { onConflict: "employee_id,kit_item_id" }
    );

  if (error) throw new Error(error.message);
}

export async function saveEmployeeSignature(
  employeeId: string,
  inquiryId: string,
  base64Image: string
) {
  const supabase = await createClient();

  // Convert base64 to Blob-compatible Uint8Array
  const base64Data = base64Image.replace(/^data:image\/png;base64,/, "");
  const binaryString = atob(base64Data);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }

  const filePath = `${inquiryId}/${employeeId}.png`;

  const { error: storageError } = await supabase.storage
    .from("inquiry-signatures")
    .upload(filePath, bytes, {
      contentType: "image/png",
      upsert: true,
    });

  if (storageError) throw new Error(storageError.message);

  const { data: urlData } = supabase.storage
    .from("inquiry-signatures")
    .getPublicUrl(filePath);

  const { error: dbError } = await supabase
    .from("inquiry_employees")
    .update({
      signature_url: urlData.publicUrl,
      signed_at: new Date().toISOString(),
    })
    .eq("id", employeeId);

  if (dbError) throw new Error(dbError.message);

  revalidatePath(`/inquiries/${inquiryId}/measure`);
}
