// ─── Existing tables (read-only) ────────────────────────────────────────────

export type Product = {
  id: string;
  name: string;
  sku_base: string;
  is_available: boolean;
  description: string | null;
  category_id: string | null;
  collection_id: string | null;
  slug: string | null;
  created_at: string;
};

export type ProductVariant = {
  id: string;
  product_id: string;
  color: string;
  image_url: string | null;
};

export type Inventory = {
  id: string;
  variant_id: string;
  size: string;
  stock: number;
  price: number;
  barcode: string | null;
};

// ─── New inquiry tables ──────────────────────────────────────────────────────

export type InquiryStatus =
  | "draft"
  | "measuring"
  | "ordered"
  | "receiving"
  | "completed";

export type Inquiry = {
  id: string;
  name: string;
  hospital_name: string;
  hospital_contact_name: string | null;
  hospital_contact_phone: string | null;
  price_per_kit: number;
  status: InquiryStatus;
  notes: string | null;
  created_at: string;
};

export type InquiryKitItem = {
  id: string;
  inquiry_id: string;
  product_id: string;
  variant_id: string;
  position: number;
  display_name: string | null;
};

export type InquiryEmployee = {
  id: string;
  inquiry_id: string;
  position: number;
  full_name: string;
  signature_url: string | null;
  signed_at: string | null;
};

export type InquiryEmployeeSize = {
  id: string;
  employee_id: string;
  kit_item_id: string;
  size: string;
};

export type InquiryScannedItem = {
  id: string;
  inquiry_id: string;
  inventory_id: string;
  kit_item_id: string;
  assigned_employee_id: string;
  scanned_at: string;
};

// ─── Composite / joined types ────────────────────────────────────────────────

export type InquiryKitItemWithProduct = InquiryKitItem & {
  products: Pick<Product, "id" | "name" | "sku_base">;
  product_variants: Pick<ProductVariant, "id" | "color" | "image_url">;
};

export type InquiryWithKitItems = Inquiry & {
  inquiry_kit_items: InquiryKitItemWithProduct[];
};

export type InquiryEmployeeWithSizes = InquiryEmployee & {
  inquiry_employee_sizes: InquiryEmployeeSize[];
};

export const SIZES = ["2XS", "XS", "S", "M", "L", "XL", "2XL", "3XL"] as const;
export type Size = (typeof SIZES)[number];
