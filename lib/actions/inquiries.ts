"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import type { InquiryStatus } from "@/lib/supabase/types";

export type CreateInquiryInput = {
  name: string;
  hospital_name: string;
  hospital_contact_name?: string;
  hospital_contact_phone?: string;
  price_per_kit: number;
  notes?: string;
  kit_items: {
    product_id: string;
    variant_id: string;
    position: number;
    display_name?: string;
  }[];
};

export async function createInquiry(data: CreateInquiryInput) {
  const supabase = await createClient();

  const { data: inquiry, error: inquiryError } = await supabase
    .from("inquiries")
    .insert({
      name: data.name,
      hospital_name: data.hospital_name,
      hospital_contact_name: data.hospital_contact_name ?? null,
      hospital_contact_phone: data.hospital_contact_phone ?? null,
      price_per_kit: data.price_per_kit,
      notes: data.notes ?? null,
    })
    .select("id")
    .single();

  if (inquiryError) throw new Error(inquiryError.message);

  const { error: kitError } = await supabase.from("inquiry_kit_items").insert(
    data.kit_items.map((item) => ({
      inquiry_id: inquiry.id,
      product_id: item.product_id,
      variant_id: item.variant_id,
      position: item.position,
      display_name: item.display_name ?? null,
    }))
  );

  if (kitError) throw new Error(kitError.message);

  revalidatePath("/inquiries");
  return inquiry.id;
}

export async function updateInquiryStatus(id: string, status: InquiryStatus) {
  const supabase = await createClient();

  const { error } = await supabase
    .from("inquiries")
    .update({ status })
    .eq("id", id);

  if (error) throw new Error(error.message);
  revalidatePath(`/inquiries/${id}`);
}
