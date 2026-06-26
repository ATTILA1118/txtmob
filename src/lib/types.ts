import { calcBodyMetrics } from './bodyV2Calculator';
import { EdgebandPrices, LaborSettings, edgebandCategory } from './priceCalculator';

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image_url: string;
  created_at: string;
}

export interface Subcategory {
  id: string;
  category_id: string;
  name: string;
  slug: string;
  description: string;
  sort_order: number;
  created_at: string;
  categories?: Category;
}

export interface Material {
  id: string;
  code: string;
  name: string;
  color_name: string;
  type: 'corp' | 'front' | 'both' | 'hdf';
  price_per_m2: number;
  image_url: string;
  in_stock: boolean;
  sort_order: number;
  has_grain: boolean;
  created_at: string;
}

export interface HardwareItem {
  id: string;
  code: string;
  name: string;
  description: string;
  price: number;
  unit: string;
  image_url: string;
  in_stock: boolean;
  created_at: string;
}

export interface CabinetHardware {
  id: string;
  cabinet_type_id: string;
  hardware_item_id: string;
  quantity: number;
  hardware_items?: HardwareItem;
}

export interface CabinetFront {
  id: string;
  cabinet_type_id: string;
  front_index: number;
  width_mm: number;
  height_mm: number;
  label: string;
  created_at: string;
}

export type PieceType =
  | 'laterala_s'
  | 'laterala_d'
  | 'fund'
  | 'capac'
  | 'legatura_o'
  | 'legatura_v'
  | 'polita'
  | 'spate'
  | 'sertar_corp'
  | 'custom';

export const PIECE_TYPE_LABELS: Record<PieceType, string> = {
  laterala_s: 'Laterala stanga',
  laterala_d: 'Laterala dreapta',
  fund: 'Fund',
  capac: 'Capac',
  legatura_o: 'Legatura orizontala',
  legatura_v: 'Legatura verticala',
  polita: 'Polita',
  spate: 'Spate',
  sertar_corp: 'Corp sertar',
  custom: 'Piesa custom',
};

export interface CabinetPiece {
  id: string;
  cabinet_type_id: string;
  piece_index: number;
  piece_type: PieceType;
  label: string;
  width_mm: number;
  height_mm: number;
  qty: number;
  material_override: string;
  note: string;
  created_at: string;
}

export interface CabinetType {
  id: string;
  code: string;
  name: string;
  slug: string;
  description: string;
  category_id: string | null;
  subcategory_id: string | null;
  base_price: number;
  front_width_mm: number;
  front_height_mm: number;
  width_mm: number;
  height_mm: number;
  depth_mm: number;
  image_url: string;
  gallery: string[];
  featured: boolean;
  stock: number;
  created_at: string;
  categories?: Category;
  subcategories?: Subcategory;
  cabinet_hardware?: CabinetHardware[];
  cabinet_fronts?: CabinetFront[];
  cabinet_pieces?: CabinetPiece[];
}

export interface ProductDimensions {
  width: number;
  height: number;
  depth: number;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  short_description: string;
  price: number;
  original_price: number | null;
  category_id: string;
  image_url: string;
  gallery: string[];
  material: string;
  color: string;
  dimensions: ProductDimensions;
  stock: number;
  featured: boolean;
  rating: number;
  reviews_count: number;
  created_at: string;
  categories?: Category;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface CabinetCartItem {
  itemId: string;
  cabinet: ShopCabinet;
  quantity: number;
  corpMaterialId: string | null;
  frontMaterialId: string | null;
  corpMaterial?: Material;
  frontMaterial?: Material;
  unitPrice: number;
}

export interface Profile {
  id: string;
  full_name: string;
  phone: string;
  role: 'customer' | 'admin';
  created_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  product_name: string;
  product_image: string;
  unit_price: number;
  quantity: number;
}

export interface Order {
  id: string;
  user_id: string;
  status: 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
  total_price: number;
  shipping_name: string;
  shipping_email: string;
  shipping_phone: string;
  shipping_address: string;
  shipping_city: string;
  shipping_county: string;
  shipping_zip: string;
  notes: string;
  created_at: string;
  order_items?: OrderItem[];
}

// ─── Body Configurator V2 ──────────────────────────────────────────────────

export type PanelConstruction =
  | 'full'          // Capac/Fund plin
  | 'rail_front'    // 1 traversa fata
  | 'rail_back'     // 1 traversa spate
  | 'two_rails'     // 2 traverse
  | 'none';         // Fara

export type CornerJoint = 'inset' | 'overlay'; // incadrat / exterior

export type RailOrientation = 'horizontal' | 'vertical';

export interface PanelConfig {
  construction: PanelConstruction;
  thickness_mm: number;
  joint_left: CornerJoint;
  joint_right: CornerJoint;
  // full panel setbacks (fata/spate) — valid for all joint types
  setback_front_mm: number;
  setback_back_mm: number;
  // coupling: moves the panel inward (up for bottom, down for top); only for inset joints
  coupling_distance_mm: number;
  // incadrat only
  include_lateral_left: boolean;
  include_lateral_right: boolean;
  // traverse
  rail_front_orientation: RailOrientation;
  rail_front_width_mm: number;
  rail_front_setback_mm: number;
  rail_back_orientation: RailOrientation;
  rail_back_width_mm: number;
  rail_back_setback_mm: number;
}

export interface LateralConfig {
  present: boolean;
  thickness_mm: number;
  setback_front_mm: number;
  setback_back_mm: number;
}

export type GapSide = 'top' | 'bottom' | 'left' | 'right';

export interface BodyV2Gaps {
  top_mm: number;
  bottom_mm: number;
  left_mm: number;
  right_mm: number;
  middle_mm: number; // rost intermediar (intre fronturi alaturate)
}

export interface BodyV2Dims {
  width_mm: number;
  height_mm: number;
  depth_mm: number;
  thickness_mm: number; // grosime generala material
}

// Front zone - a rectangular zone that can have a front or be open
export type FrontOrientation = 'horizontal' | 'vertical';
export type FrontType = 'applied' | 'inset' | 'open'; // aplicat / incadrat / polita deschisa

// Bounds of a top-level front zone in exterior cabinet coords (mm from each edge).
// Applied fronts: use outer_* (reaches the outside face of panels/obstacle).
// Inset fronts: use inner_* (reaches the inner face of panels/obstacle).
// These are set when the user drops the zone onto a structural area.
export interface FrontZoneBounds {
  // Exterior boundaries (outer face of surrounding obstacles)
  outer_top_mm: number;
  outer_bottom_mm: number;
  outer_left_mm: number;
  outer_right_mm: number;
  // Interior boundaries (inner face of surrounding obstacles)
  inner_top_mm: number;
  inner_bottom_mm: number;
  inner_left_mm: number;
  inner_right_mm: number;
}

export interface FrontZone {
  id: string;
  orientation: FrontOrientation; // cum e impartit corpul in aceasta zona
  thickness_mm: number;
  front_type: FrontType;
  sub_zones: FrontZone[];
  weight: number; // proportional size (1 = equal share) — computed from size_mm when set
  size_mm?: number; // dimensiune exacta setata manual; undefined = auto (distribuit egal)
  bounds?: FrontZoneBounds; // set on root zones when dropped onto structural zone
  // Extensii/retrageri față de marginile corpului (mm). Pozitiv = iese în afara, negativ = se retrage.
  ext_top_mm?: number;
  ext_bottom_mm?: number;
  ext_left_mm?: number;
  ext_right_mm?: number;
}

// Defines the rectangular area on the cabinet face covered by fronts.
// All values in mm, measured from the respective edge of the cabinet exterior.
// Default: all zeros → covers the full cabinet face.
export interface FrontArea {
  offset_top_mm: number;    // distance from top of cabinet to top of front area
  offset_bottom_mm: number; // distance from bottom of cabinet to bottom of front area
  offset_left_mm: number;   // distance from left of cabinet to left of front area
  offset_right_mm: number;  // distance from right of cabinet to right of front area
}

// Interior structural elements
export type InteriorElementType = 'fixed_shelf' | 'divider' | 'shelf' | 'back_panel' | 'drawer' | 'fixed_face';

// Blum Tandem available rail lengths (mm)
export const BLUM_TANDEM_RAIL_LENGTHS = [270, 350, 400, 450, 500, 550] as const;
export type BlumRailLength = typeof BLUM_TANDEM_RAIL_LENGTHS[number];

export type DrawerFrontType = 'applied' | 'inset';

export interface InteriorElement {
  id: string;
  type: InteriorElementType;
  thickness_mm: number;
  // For shelves (fixed_shelf, shelf, back_panel): distance from previous obstacle
  distance_from_prev_mm: number;
  // back_panel only: explicit height; if 0 stretches to next obstacle
  height_mm: number;
  // For dividers: horizontal position as fraction 0-1 of inner width
  position_x: number;
  setback_front_mm: number;
  setback_back_mm: number;
  joint_left: CornerJoint;
  joint_right: CornerJoint;
  // For shelves: horizontal column bounds (mm from left lateral inner face).
  column_left_mm?: number;
  column_right_mm?: number;
  // Absolute Y position from top of inner box (mm).
  y_from_inner_top_mm?: number;
  // For dividers: vertical zone bounds (mm from top of cabinet).
  zone_top_mm?: number;
  zone_bottom_mm?: number;
  // For drawer: type of front (applied = flush with cabinet face, inset = 18mm recessed)
  drawer_front_type?: DrawerFrontType;
  // For drawer: height of the side panel (= box height), in mm
  drawer_side_height_mm?: number;
  // For drawer: distance from below obstacle (fund corp or top of previous drawer side), in mm
  drawer_distance_from_below_mm?: number;
  // For fixed_face: setbacks from outer cabinet edges (mm)
  face_setback_top_mm?: number;
  face_setback_bottom_mm?: number;
  face_setback_left_mm?: number;
  face_setback_right_mm?: number;
}

export interface BodyV2Config {
  id: string;
  name: string;
  code: string;
  dims: BodyV2Dims;
  gaps: BodyV2Gaps;
  top: PanelConfig;
  bottom: PanelConfig;
  lateral_left: LateralConfig;
  lateral_right: LateralConfig;
  front_zones: FrontZone[];
  front_area: FrontArea;
  interior_elements: InteriorElement[];
  has_back: boolean;
  back_thickness_mm: number;
  back_gap_mm: number; // rost intre marginea HDF si exteriorul corpului (pe fiecare latura)
  back_setback_mm: number; // retragere HDF fata de muchia exterioara din spate (pe axa Z)
  back_inset_top_mm: number;
  back_inset_bottom_mm: number;
  back_inset_left_mm: number;
  back_inset_right_mm: number;
  notes: string;
  grain_invert_corp?: boolean;
  grain_invert_front?: boolean;
  created_at: string;
}

export type BodyV2ViewMode = 'front' | 'back' | 'left' | 'right' | 'top' | 'bottom' | 'perspective' | 'explode';

// ─── Shop Cabinet (body_configs_v2 published to shop) ─────────────────────────
// This is the full row from body_configs_v2 when used as a shop product.
// All BodyV2Config fields are present plus shop-specific fields.
export interface ShopCabinet extends BodyV2Config {
  // Shop fields
  published: boolean;
  category_id: string | null;
  subcategory_id: string | null;
  slug: string;
  description: string;
  base_price: number;
  preview_image_url: string;
  image_mode: 'sketch' | 'photo';
  stock: number;
  // Calculator-remembered material selections + manual inputs
  calc_corp_material_id?: string | null;
  calc_hdf_material_id?: string | null;
  calc_front_material_id?: string | null;
  calc_manual_inputs?: import('./priceCalculator').ManualInputs | null;
  calc_price_breakdown?: import('./priceCalculator').CorpPriceBreakdown | null;
  // Joined relations (from Supabase select)
  categories?: Category;
  subcategories?: Subcategory;
}

export function calcShopCabinetFrontAreaM2(cabinet: ShopCabinet): number {
  return calcBodyMetrics(cabinet as BodyV2Config).front_area_m2;
}

export interface FrontPricingSettings {
  edgebandPrices: EdgebandPrices;
  labor: Pick<LaborSettings,
    'front_labor_debitare_ml' | 'front_labor_cantuire_ml' |
    'front_labor_cnc_gaura' | 'front_labor_altele' | 'front_adaos_percent'
  >;
}

export interface CorpPricingSettings {
  edgebandPrices: EdgebandPrices;
  labor: Pick<LaborSettings,
    'corp_labor_debitare_ml' | 'corp_labor_cantuire_ml' |
    'corp_labor_altele' | 'corp_adaos_percent'
  >;
  hdfMaterial: Material | null;
}

export function calcShopCorpPrice(
  cabinet: ShopCabinet,
  corpMaterial: Material,
  settings: CorpPricingSettings | null,
): number {
  const metrics = calcBodyMetrics(cabinet as BodyV2Config);
  const r = (v: number) => Math.round(v * 100) / 100;

  const mat_pal = r(corpMaterial.price_per_m2 * metrics.corp_area_m2);

  if (!settings) return mat_pal;

  const { edgebandPrices, labor, hdfMaterial } = settings;
  const edgeKey = edgebandCategory(corpMaterial, 'corp');
  const mat_hdf  = r((hdfMaterial?.price_per_m2 ?? 0) * metrics.hdf_area_m2);
  const mat_cant = r(edgebandPrices[edgeKey] * metrics.corp_edgeband_ml);
  const totalMat = r(mat_pal + mat_hdf + mat_cant);

  const debitare = r(labor.corp_labor_debitare_ml * metrics.corp_edgeband_ml * 1.5);
  const cantuire = r(labor.corp_labor_cantuire_ml * metrics.corp_edgeband_ml);
  const altele   = r(labor.corp_labor_altele);
  const adaos    = r(totalMat * labor.corp_adaos_percent / 100);

  return r(totalMat + debitare + cantuire + altele + adaos);
}

export function calcShopFrontPrice(
  cabinet: ShopCabinet,
  frontMaterial: Material,
  settings: FrontPricingSettings | null,
): number {
  const metrics = calcBodyMetrics(cabinet as BodyV2Config);
  const m2 = metrics.front_area_m2;
  if (m2 <= 0) return 0;

  const mat = Math.round(frontMaterial.price_per_m2 * m2 * 100) / 100;

  if (!settings) return mat;

  const { edgebandPrices, labor } = settings;
  const edgeKey = edgebandCategory(frontMaterial, 'front');
  const cant = Math.round(edgebandPrices[edgeKey] * metrics.front_edgeband_ml * 100) / 100;
  const totalMat = mat + cant;

  const debitare = Math.round(labor.front_labor_debitare_ml * metrics.front_edgeband_ml * 1.5 * 100) / 100;
  const cantuire = Math.round(labor.front_labor_cantuire_ml * metrics.front_edgeband_ml * 100) / 100;
  const altele   = Math.round(labor.front_labor_altele * 100) / 100;
  const adaos    = Math.round(totalMat * labor.front_adaos_percent / 100 * 100) / 100;

  return Math.round((totalMat + debitare + cantuire + altele + adaos) * 100) / 100;
}

export function calcShopCabinetPrice(
  cabinet: ShopCabinet,
  corpMaterial: Material | null,
  frontMaterial: Material | null,
  corpSettings: CorpPricingSettings | null = null,
  frontSettings: FrontPricingSettings | null = null,
): number {
  const corpPrice = corpMaterial
    ? calcShopCorpPrice(cabinet, corpMaterial, corpSettings)
    : cabinet.base_price;
  const frontPrice = frontMaterial
    ? calcShopFrontPrice(cabinet, frontMaterial, frontSettings)
    : 0;
  return Math.round((corpPrice + frontPrice) * 100) / 100;
}

export interface BodyV2Piece {
  id: string;
  label: string;
  description: string;
  width_mm: number;
  height_mm: number;
  qty: number;
  material: 'PAL' | 'HDF' | 'custom';
  category: 'corp' | 'front' | 'hdf';
  edgeband_top: boolean;
  edgeband_bottom: boolean;
  edgeband_left: boolean;
  edgeband_right: boolean;
  grain_direction: 'vertical' | 'horizontal';
}

export type BodyType = 'inferior' | 'superior' | 'chiuveta' | 'cuptor' | 'custom';
export type BottomPlacement = 'exterior' | 'interior';
export type TopType = 'fasii' | 'capac' | 'fasii_v';
export type BackMaterial = 'hdf' | 'pal' | 'none';

export interface BodyConfig {
  id: string;
  name: string;
  code: string;
  body_type: BodyType;
  width_mm: number;
  height_mm: number;
  depth_mm: number;
  material_thickness_mm: number;
  back_thickness_mm: number;
  strip_width_mm: number;
  bottom_placement: BottomPlacement;
  top_type: TopType;
  has_back: boolean;
  back_material: BackMaterial;
  back_pal_height_mm: number;
  shelf_count: number;
  drawer_count: number;
  front_strip_width_mm: number;
  back_strip_width_mm: number;
  notes: string;
  created_at: string;
}

export interface CalculatedPiece {
  label: string;
  piece_type: PieceType;
  width_mm: number;
  height_mm: number;
  qty: number;
  material: 'PAL' | 'HDF';
  note?: string;
}

export type Page =
  | 'home'
  | 'products'
  | 'product-detail'
  | 'cabinets'
  | 'cabinet-detail'
  | 'room-configurator'
  | 'checkout'
  | 'order-confirmation'
  | 'profile'
  | 'page-view'
  | 'admin'
  | 'admin-products'
  | 'admin-product-edit'
  | 'admin-orders'
  | 'admin-cabinets'
  | 'admin-cabinet-edit'
  | 'admin-materials'
  | 'admin-hardware'
  | 'admin-edgebands'
  | 'admin-subcategories'
  | 'admin-body-configurator'
  | 'admin-bodies'
  | 'admin-pages'
  | 'admin-settings'
  | 'admin-price-calculator';

export interface NavigationState {
  page: Page;
  productSlug?: string;
  categorySlug?: string;
  subcategorySlug?: string;
  cabinetSlug?: string;
  orderId?: string;
  adminProductId?: string;
  adminCabinetId?: string;
  adminBodyId?: string;
  pageSlug?: string;
}

export function calcFrontPrice(material: Material, frontWidthMm: number, frontHeightMm: number): number {
  const m2 = (frontWidthMm * frontHeightMm) / 1_000_000;
  return Math.round(material.price_per_m2 * m2 * 100) / 100;
}

export function calcTotalFrontsArea(cabinet: CabinetType): number {
  if (cabinet.cabinet_fronts && cabinet.cabinet_fronts.length > 0) {
    return cabinet.cabinet_fronts.reduce((sum, f) => sum + (f.width_mm * f.height_mm) / 1_000_000, 0);
  }
  if (cabinet.front_width_mm > 0 && cabinet.front_height_mm > 0) {
    return (cabinet.front_width_mm * cabinet.front_height_mm) / 1_000_000;
  }
  return 0;
}

export function calcCabinetPrice(
  cabinet: CabinetType,
  frontMaterial: Material | null
): number {
  let price = cabinet.base_price;
  if (frontMaterial) {
    const totalM2 = calcTotalFrontsArea(cabinet);
    if (totalM2 > 0) {
      price += Math.round(frontMaterial.price_per_m2 * totalM2 * 100) / 100;
    }
  }
  return Math.round(price * 100) / 100;
}
