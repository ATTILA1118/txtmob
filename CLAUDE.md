# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev          # Start Vite dev server
npm run build        # Production build (TypeScript + Vite)
npm run typecheck    # Type-check without emitting (tsconfig.app.json)
npm run lint         # ESLint
```

## Architecture Overview

This is a **modular furniture e-commerce platform** built with React + TypeScript + Tailwind + Supabase.

It has two distinct layers:
1. **Public shop** — browse/filter products and cabinets, material customization, cart, checkout
2. **Admin configurator** — parametric cabinet body designer with auto-generated cutting lists, hardware assignment, and shop publication

### Routing

All routes defined in `src/App.tsx`. Admin routes live under `/admin/*` and are protected by `profile.role === 'admin'`. Navigation within some admin sub-pages uses `sessionStorage` state (not URL params).

### State Management

Three React contexts in `src/context/`:
- `AuthContext` — Supabase auth session + profile with role
- `CartContext` — shopping cart (products + cabinet configurations)
- `MaterialPreferenceContext` — selected corp/front materials for cabinet customization

### Body Configurator V2 (core feature)

The parametric cabinet body system is the most complex part of the codebase.

**Data flow:**
1. Admin edits a `BodyV2Config` JSON object via `BodyConfiguratorPage` → `LeftPanel` + `RightPanel`
2. Config is persisted to `body_configs_v2` table (JSONB fields)
3. `src/lib/bodyV2Calculator.ts` computes all cabinet pieces from the config
4. Results displayed as a cutting list (pieces with dimensions, qty, material, edgebanding)

**`BodyV2Config` structure** (defined in `src/lib/types.ts`):
- `dims` — outer W/H/D + material thickness
- `gaps` — front overlay/inset gaps (top, bottom, left, right, middle)
- `top_panel` / `bottom_panel` — construction type: `full | rail_front | rail_back | two_rails | none`
- `laterals` — left/right side panels with setback
- `back` — HDF back panel with inset amounts per edge
- `front_zones` — recursive tree of rectangular zones (orientation h/v, type applied/inset/open)
- `interior_elements` — shelves (fixed/mobile), dividers, drawers, back panels

**Calculator output** (`BodyV2Piece[]`): label, description, width_mm, height_mm, qty, material (`PAL|HDF`), category (`corp|hdf|front`), edgeband flags, grain_direction.

**Pricing:** `base_price + (front_material.price_per_m2 × total_front_area_m2)`

### Database Schema (Supabase)

Key tables:
- `body_configs_v2` — parametric body configs; published ones appear in public shop
- `body_config_v2_hardware` — hardware items linked to a body config
- `materials` — PAL/HDF options with `material_type` (corp/front), `price_per_m2`, `has_grain`
- `hardware_items` — hinges, rails, handles etc.
- `cabinet_types` — pre-designed cabinet models (legacy shop)
- `categories` / `subcategories` — taxonomy for shop filtering
- `products` — non-cabinet products
- `orders` / `order_items` — customer orders
- `profiles` — extends `auth.users` with `role: customer | admin`

All tables have RLS. Admin-only tables require `profile.role = 'admin'`. Published `body_configs_v2` rows are readable by public.

### SVG Rendering

Cabinet technical drawings are rendered as SVG in-browser:
- `src/components/cabinets/BodyV2SketchSVG.tsx` — public-facing sketch view
- `src/components/admin/BodyConfigSVG.tsx` — admin configurator viewport
- `src/components/bodyconfigurator/BodyV2Viewport.tsx` — full 3D-style viewport wrapper

### Legacy vs V2

There are two calculator generations:
- `src/lib/bodyCalculator.ts` + `body_configs` table — legacy V1, simpler
- `src/lib/bodyV2Calculator.ts` + `body_configs_v2` table — current, used for all new work

All new cabinet body work should use V2.

---

## Planned Feature: DXF 2D Export for CNC

**Status: Not started — documented here to avoid forgetting.**

### Goal
Generate `.dxf` files per cabinet piece, usable by small/medium workshops on CNC machines (without needing Blum Dynalog or full STEP 3D geometry).

### Approach: 2D DXF with named layers

Each piece exported as a separate `.dxf` file containing:
- **Layer 0** — piece outline (rectangle at exact mm dimensions)
- **Layer DIBLU_D8_H30** — dowel holes (circles, diameter/depth encoded in layer name)
- **Layer MINIFIX_D15_H12** — Minifix connector holes
- **Layer CONFIRMAT_D5_H50** — Confirmat screw holes
- **Layer CANAL_FUND** — groove for HDF back panel
- **Layer FALT_SPATE** — rabbet for back panel (if applicable)
- Hole depths and tolerances encoded in layer names (convention to agree with workshop)

### Implementation plan

1. **DB: connector types table** — each connector (Blum Minifix 15, Confirmat 7×50, diblu 8mm, etc.) stores: hole diameter, hole depth, spacing rules (e.g. 32mm grid), edge distance
2. **UI: joint selection per interface** — in `RightPanel` or a new tab, user assigns connector type to each panel junction (lateral↔bottom, lateral↔shelf, etc.)
3. **Calculator extension** — `bodyV2Calculator` emits hole positions per piece based on selected connectors + Blum spacing rules (32mm system)
4. **DXF serializer** — write `.dxf` ASCII format (DXF R12/AC1009 is simplest, widely supported). Use `dxf-writer` npm package or hand-write; no kernel needed for 2D.
5. **Export UI** — button in results tab to download ZIP of all piece `.dxf` files

### Key constraints
- Blum 32mm system: holes on 32mm grid, starting 37mm from bottom edge (standard)
- Minifix always paired with a dowel for alignment
- Confirmat used for corpus assembly (lateral to top/bottom); requires pilot hole + countersink
- DXF R12 format is the safest for CNC import compatibility

### Libraries to evaluate
- `dxf-writer` (npm) — simple, no dependencies, outputs R12
- Manual serialization — DXF R12 is plain text, feasible for rectangles + circles

### What this does NOT replace
- Blum Dynalog / full STEP 3D export (that requires OpenCASCADE WebAssembly, months of work)
- CNC program generation (operator still maps layers to operations once)
