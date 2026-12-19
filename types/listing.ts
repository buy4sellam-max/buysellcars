export type ListingType =
  | "car"
  | "damaged_for_parts"
  | "auction_car"
  | "parts"
  | "moto"
  | "truck"
  | "bus";

export type ListingCondition = "clean" | "damaged";
export type ListingAvailability = "armenia" | "on_way" | "order";
export type PartCondition = "new" | "used" | "refurbished";
export type InteriorMaterial =
  | "textile"
  | "leather"
  | "eco_leather"
  | "velour"
  | "alcantara";
export type SunroofType = "none" | "standard" | "panoramic";

export interface ListingExtraFields {
  listing_type: ListingType;
  condition: ListingCondition;
  show_vin: boolean;
  availability: ListingAvailability;
  region?: string | null;
  city?: string | null;
  is_exchangeable: boolean;
  damage_zones: string[];
  engine_starts?: boolean | null;
  is_drivable?: boolean | null;
  interior_material?: InteriorMaterial | string | null;
  sunroof_type?: SunroofType | string | null;
  comfort_features: string[];
  part_category?: string | null;
  oem_code?: string | null;
  sku?: string | null;
  part_condition?: PartCondition | null;
  compatible_makes: string[];
  compatible_models: string[];
  year_from?: number | null;
  year_to?: number | null;
  stock_qty: number;
  delivery_available: boolean;
}

export const DEFAULT_LISTING_EXTRA: ListingExtraFields = {
  listing_type: "car",
  condition: "clean",
  show_vin: false,
  availability: "armenia",
  region: null,
  city: null,
  is_exchangeable: false,
  damage_zones: [],
  engine_starts: null,
  is_drivable: null,
  interior_material: null,
  sunroof_type: null,
  comfort_features: [],
  part_category: null,
  oem_code: null,
  sku: null,
  part_condition: null,
  compatible_makes: [],
  compatible_models: [],
  year_from: null,
  year_to: null,
  stock_qty: 1,
  delivery_available: false,
};

export function normalizeOemCode(code?: string | null): string {
  return (code ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function matchesPartCodeQuery(
  extra: Pick<ListingExtraFields, "oem_code" | "sku"> | null | undefined,
  query: string
): boolean {
  const normalizedQuery = normalizeOemCode(query);
  if (!normalizedQuery) return true;
  if (!extra) return false;

  const oem = normalizeOemCode(extra.oem_code);
  const sku = normalizeOemCode(extra.sku);

  return oem.includes(normalizedQuery) || sku.includes(normalizedQuery);
}

export function applyListingTypeRules(
  prev: ListingExtraFields,
  nextType: ListingType
): ListingExtraFields {
  if (nextType === "parts") {
    return {
      ...prev,
      listing_type: nextType,
      show_vin: false,
      interior_material: null,
      sunroof_type: null,
      comfort_features: [],
      damage_zones: [],
      engine_starts: null,
      is_drivable: null,
      part_condition: prev.part_condition ?? "used",
    };
  }

  const clearPartFields = {
    part_category: null,
    oem_code: null,
    sku: null,
    part_condition: null,
    compatible_makes: [],
    compatible_models: [],
    year_from: null,
    year_to: null,
    stock_qty: 1,
    delivery_available: false,
  };

  if (nextType === "damaged_for_parts") {
    return {
      ...prev,
      ...clearPartFields,
      listing_type: nextType,
      condition: "damaged",
    };
  }

  if (nextType === "auction_car") {
    return {
      ...prev,
      ...clearPartFields,
      listing_type: nextType,
      availability:
        prev.availability === "armenia" ? "on_way" : prev.availability,
    };
  }

  return {
    ...prev,
    ...clearPartFields,
    listing_type: nextType,
    condition: nextType === "car" ? prev.condition : "clean",
  };
}