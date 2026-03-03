import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import NewInquiryForm from "./NewInquiryForm";

export default async function NewInquiryPage() {
  const supabase = await createClient();

  const { data: products, error } = await supabase
    .from("products")
    .select("id, name, sku_base, is_available, product_variants(id, product_id, color, image_url)")
    .eq("is_available", true)
    .order("name");

  if (error) throw new Error(error.message);

  return (
    <div className="min-h-screen">
      <header className="border-b border-gray-200 bg-white px-6 py-4">
        <div className="mx-auto max-w-3xl">
          <nav className="mb-1 text-xs text-gray-500">
            <Link href="/inquiries" className="hover:underline">
              Pedidos
            </Link>{" "}
            / Nuevo pedido
          </nav>
          <h1 className="text-xl font-semibold">Nuevo pedido institucional</h1>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-8">
        <NewInquiryForm products={products ?? []} />
      </main>
    </div>
  );
}
