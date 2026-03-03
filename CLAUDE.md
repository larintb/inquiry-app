# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Start development server at http://localhost:3000
npm run build    # Production build
npm run lint     # Run ESLint
```

There are no tests configured yet.

## Architecture

This is a standalone **Next.js 16 App Router** app (React 19, TypeScript strict, Tailwind CSS v4) for digitizing institutional hospital uniform orders at Levist Uniforms. It connects to the same Supabase instance as the existing retail POS system.

**Path alias:** `@/*` maps to the repo root. **ESLint:** v9 flat config (`eslint.config.mjs`). **Styling:** Tailwind v4 via PostCSS, no `tailwind.config` file.

### Supabase setup

**Reads from existing POS tables (read-only):**
- `public.products` — product catalog
- `public.product_variants` — color variants per product
- `public.inventory` — barcode, size, stock per variant

**Owns new tables** (SQL in the plan file at `.claude/plans/`):
- `public.inquiries` — the institutional order record
- `public.inquiry_kit_items` — which product+variant (color) is in this order's kit
- `public.inquiry_employees` — hospital employee list; `signature_url`/`signed_at` are per-employee
- `public.inquiry_employee_sizes` — each employee's size per kit garment
- `public.inquiry_scanned_items` — receiving log (one row per physical piece scanned)

**Supabase Storage bucket:** `inquiry-signatures` — files stored as `{inquiryId}/{employeeId}.png`

**Environment:** `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local`

### Key files

```
lib/
├── supabase/
│   ├── client.ts     Browser client (@supabase/ssr)
│   ├── server.ts     Server client (@supabase/ssr, uses cookies)
│   └── types.ts      TypeScript types for all tables + SIZES constant ['XS'…'XXXL']
├── actions/
│   ├── inquiries.ts  createInquiry, updateInquiryStatus
│   ├── employees.ts  importEmployees, saveEmployeeSize, saveEmployeeSignature, deleteAllEmployees
│   └── scanner.ts    processScan, undoLastScan
components/inquiries/
├── KitBuilder.tsx        Product+variant picker for kit definition
└── SignatureCapture.tsx  react-signature-canvas wrapper, saves to Supabase Storage
```

### App routes

| Route | Purpose |
|---|---|
| `/inquiries` | List all inquiries |
| `/inquiries/new` | Create inquiry (hospital info + kit definition) |
| `/inquiries/[id]` | Overview dashboard with step progress indicator |
| `/inquiries/[id]/employees` | Import employee list from Excel (via `xlsx` library) |
| `/inquiries/[id]/measure` | Record sizes + capture signature per employee (one at a time) |
| `/inquiries/[id]/summary` | Aggregate size table for supplier (printable) |
| `/inquiries/[id]/scan` | Barcode scanner for receiving verification |

### Inquiry status flow

`draft` → `measuring` → `ordered` → `receiving` → `completed`

### Scanner logic (`lib/actions/scanner.ts` → `processScan`)

1. Lookup barcode in `inventory` → get `variant_id` + `size`
2. Find `inquiry_kit_items` matching `variant_id` for this inquiry
3. Find employees needing that `(kit_item_id, size)`, sorted by `position`
4. Exclude those already assigned in `inquiry_scanned_items`
5. Insert a new row for the first unassigned employee (first-come-first-served)

Same barcode = same SKU; multiple physical units are valid — each scan creates a new `inquiry_scanned_items` row.
