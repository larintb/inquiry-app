"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import KitBuilder, { type KitItemInput } from "@/components/inquiries/KitBuilder";
import Link from "next/link";
import { createInquiry } from "@/lib/actions/inquiries";
import type { Product, ProductVariant } from "@/lib/supabase/types";

type ProductWithVariants = Product & { product_variants: ProductVariant[] };

type Props = {
  products: ProductWithVariants[];
};

export default function NewInquiryForm({ products }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [kitItems, setKitItems] = useState<KitItemInput[]>([]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (kitItems.length === 0) {
      toast.error("Agrega al menos una prenda al kit");
      return;
    }

    const form = e.currentTarget;
    const data = new FormData(form);

    setLoading(true);
    try {
      const id = await createInquiry({
        name: data.get("name") as string,
        hospital_name: data.get("hospital_name") as string,
        hospital_contact_name: (data.get("hospital_contact_name") as string) || undefined,
        hospital_contact_phone: (data.get("hospital_contact_phone") as string) || undefined,
        price_per_kit: parseFloat(data.get("price_per_kit") as string),
        notes: (data.get("notes") as string) || undefined,
        kit_items: kitItems.map((item, i) => ({ ...item, position: i + 1 })),
      });

      toast.success("Pedido creado");
      router.push(`/inquiries/${id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al crear el pedido");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* Hospital info */}
      <section className="rounded-xl border border-gray-200 bg-white p-6 space-y-4">
        <h2 className="font-semibold text-gray-900">Información del hospital</h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Nombre del pedido *
            </label>
            <input
              name="name"
              required
              placeholder="Ej. Hospital Angeles — Marzo 2026"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Hospital *
            </label>
            <input
              name="hospital_name"
              required
              placeholder="Nombre del hospital"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Contacto
            </label>
            <input
              name="hospital_contact_name"
              placeholder="Nombre del contacto"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Teléfono de contacto
            </label>
            <input
              name="hospital_contact_phone"
              type="tel"
              placeholder="+52 55 1234 5678"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Precio por kit (MXN) *
            </label>
            <input
              name="price_per_kit"
              type="number"
              min="0"
              step="0.01"
              required
              placeholder="0.00"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Notas
            </label>
            <textarea
              name="notes"
              rows={3}
              placeholder="Notas adicionales sobre el pedido…"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none resize-none"
            />
          </div>
        </div>
      </section>

      {/* Kit definition */}
      <section className="rounded-xl border border-gray-200 bg-white p-6 space-y-4">
        <div>
          <h2 className="font-semibold text-gray-900">Definición del kit</h2>
          <p className="text-sm text-gray-500 mt-0.5">
            Agrega cada prenda y selecciona el color (variante) para este pedido.
          </p>
        </div>
        <KitBuilder
          products={products}
          value={kitItems}
          onChange={setKitItems}
        />
      </section>

      <div className="flex justify-end gap-3">
        <Link
          href="/inquiries"
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
        >
          Cancelar
        </Link>
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors disabled:opacity-60"
        >
          {loading ? "Creando…" : "Crear pedido"}
        </button>
      </div>
    </form>
  );
}
