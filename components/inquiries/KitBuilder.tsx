"use client";

import { useState } from "react";
import type { Product, ProductVariant } from "@/lib/supabase/types";

export type KitItemInput = {
  product_id: string;
  variant_id: string;
  display_name: string;
};

type ProductWithVariants = Product & { product_variants: ProductVariant[] };

type Props = {
  products: ProductWithVariants[];
  value: KitItemInput[];
  onChange: (items: KitItemInput[]) => void;
};

export default function KitBuilder({ products, value, onChange }: Props) {
  const [skuSearch, setSkuSearch] = useState("");
  const [selectedProductId, setSelectedProductId] = useState("");

  const filteredProducts = skuSearch.trim()
    ? products.filter((p) =>
        p.sku_base.toLowerCase().includes(skuSearch.trim().toLowerCase())
      )
    : products;

  const selectedProduct = products.find((p) => p.id === selectedProductId);

  function addItem(variantId: string) {
    if (!selectedProduct) return;
    const variant = selectedProduct.product_variants.find(
      (v) => v.id === variantId
    );
    if (!variant) return;

    // Prevent duplicate variant
    if (value.some((item) => item.variant_id === variantId)) return;

    onChange([
      ...value,
      {
        product_id: selectedProduct.id,
        variant_id: variantId,
        display_name: `${selectedProduct.name} — ${variant.color}`,
      },
    ]);
    setSelectedProductId("");
    setSkuSearch("");
  }

  function removeItem(index: number) {
    onChange(value.filter((_, i) => i !== index));
  }

  function moveItem(index: number, direction: -1 | 1) {
    const newItems = [...value];
    const target = index + direction;
    if (target < 0 || target >= newItems.length) return;
    [newItems[index], newItems[target]] = [newItems[target], newItems[index]];
    onChange(newItems);
  }

  return (
    <div className="space-y-4">
      {/* Current kit items */}
      {value.length > 0 && (
        <ol className="space-y-2">
          {value.map((item, i) => (
            <li
              key={item.variant_id}
              className="flex items-center gap-3 rounded-lg border border-gray-200 bg-white px-4 py-3"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-100 text-xs font-semibold text-blue-700">
                {i + 1}
              </span>
              <span className="flex-1 text-sm font-medium">{item.display_name}</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => moveItem(i, -1)}
                  disabled={i === 0}
                  className="rounded p-1 text-gray-400 hover:text-gray-600 disabled:opacity-30"
                >
                  ↑
                </button>
                <button
                  type="button"
                  onClick={() => moveItem(i, 1)}
                  disabled={i === value.length - 1}
                  className="rounded p-1 text-gray-400 hover:text-gray-600 disabled:opacity-30"
                >
                  ↓
                </button>
                <button
                  type="button"
                  onClick={() => removeItem(i)}
                  className="rounded p-1 text-red-400 hover:text-red-600"
                >
                  ✕
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}

      {/* Add item */}
      <div className="rounded-lg border border-dashed border-gray-300 p-4 space-y-3">
        <p className="text-sm font-medium text-gray-600">Agregar prenda al kit</p>
        <div className="flex flex-col gap-2">
          <input
            type="text"
            placeholder="Buscar por SKU…"
            value={skuSearch}
            onChange={(e) => {
              setSkuSearch(e.target.value);
              setSelectedProductId("");
            }}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
          />
          {skuSearch.trim() && (
            <select
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              size={Math.min(filteredProducts.length + 1, 5)}
            >
              <option value="">— elegir producto —</option>
              {filteredProducts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.sku_base} — {p.name}
                </option>
              ))}
            </select>
          )}
          {skuSearch.trim() && filteredProducts.length === 0 && (
            <p className="text-xs text-gray-400">Sin resultados para "{skuSearch}"</p>
          )}
        </div>

        {selectedProduct && (
          <div className="flex flex-wrap gap-2">
            {selectedProduct.product_variants.map((variant) => {
              const alreadyAdded = value.some((item) => item.variant_id === variant.id);
              return (
                <button
                  key={variant.id}
                  type="button"
                  onClick={() => addItem(variant.id)}
                  disabled={alreadyAdded}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    alreadyAdded
                      ? "border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed"
                      : "border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100"
                  }`}
                >
                  {variant.color}
                  {alreadyAdded && " ✓"}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
