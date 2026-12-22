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

/* =========================================================
 * AI Config — 3 ֆունկցիա՝ բոլոր 7 ListingType-երի համար
 * ========================================================= */

export type AiFunctionType = "description" | "search" | "moderation";

export interface ListingAiRule {
  type: ListingType;
  labelHy: string;
  descriptionPrompt: string;
  searchPrompt: string;
  moderationPrompt: string;
  /** Առանց կոշտ մերժման՝ կասկածի դեպքում ուղարկել ստուգման (review) */
  preferReviewOnMismatch: boolean;
}

export const LISTING_AI_RULES: Record<ListingType, ListingAiRule> = {
  car: {
    type: "car",
    labelHy: "Ավտոմեքենա",
    descriptionPrompt:
      "Գրիր հայերեն հակիրճ, վաճառող նկարագրություն մարդատար ավտոմեքենայի համար՝ վիճակը, կոմպլեկտավորումը և փաստաթղթային կարգավիճակը։",
    searchPrompt:
      "Առանձնացրու listing_type='car', make, model, year, priceMin, priceMax, availability, condition։",
    moderationPrompt:
      "Ստուգիր, որ հայտարարությունը վերաբերում է ավտոմեքենային։ Եթե նկարում միայն պահեստամաս է, նշիր անհամապատասխանություն։",
    preferReviewOnMismatch: false,
  },
  damaged_for_parts: {
    type: "damaged_for_parts",
    labelHy: "Վնասված / Պահեստամասերի համար",
    descriptionPrompt:
      "Նկարագրիր վնասված մեքենան որպես աղբյուր պահեստամասերի կամ վերականգնման համար. նշիր շարժիչի վիճակը, ընթացքային լինելը և պահպանված հանգույցները։ Արգելվում է գրել «իդեալական վիճակ»։",
    searchPrompt:
      "Առանձնացրու listing_type='damaged_for_parts', damage_zones, engine_starts, is_drivable, compatible_makes։",
    moderationPrompt:
      "Վնասված/կիսաքանդ մեքենայի նկարները թույլատրելի են, եթե չկա կեղծ կամ վտանգավոր բովանդակություն։",
    preferReviewOnMismatch: true,
  },
  auction_car: {
    type: "auction_car",
    labelHy: "Աճուրդային մեքենա",
    descriptionPrompt:
      "Նկարագրիր աճուրդային ավտոմեքենան՝ առաքման/սպասման կարգավիճակը (ճանապարհին/պատվերով), նախնական վնասները և հաշվարկային պայմանները։",
    searchPrompt:
      "Առանձնացրու listing_type='auction_car', availability ('on_way' | 'order'), make, model, year։",
    moderationPrompt:
      "Թույլատրելի են աճուրդային հարթակների/բեռնափոխադրման նկարները, եթե չկա մոլորեցնող կամ կեղծ գին։",
    preferReviewOnMismatch: true,
  },
  parts: {
    type: "parts",
    labelHy: "Պահեստամասեր",
    descriptionPrompt:
      "Գրիր ՄԻԱՅՆ ավտոպահեստամասի/դետալի նկարագրություն՝ վիճակ (part_condition), OEM/SKU կոդ (եթե կա), համատեղելի մեքենաներ/տարեթվեր և առաքում։ ԱՐԳԵԼՎՈՒՄ Է գրել «վաճառվում է ավտոմեքենա» կամ «մաքսազերծված է»։",
    searchPrompt:
      "Առանձնացրու listing_type='parts', oem_code, sku, part_category, part_condition, compatible_makes, compatible_models, year_from, year_to։",
    moderationPrompt:
      "Նկարում պետք է լինի դետալ, ագրեգատ կամ պահեստամաս։ Մի՛ մերժիր միայն այն պատճառով, որ ամբողջական մեքենա չէ։",
    preferReviewOnMismatch: true,
  },
  moto: {
    type: "moto",
    labelHy: "Մոտոտեխնիկա",
    descriptionPrompt:
      "Գրիր նկարագրություն մոտոցիկլի/քվադրոցիկլի համար՝ շարժիչի տիպը, վիճակը և շահագործման պատրաստ լինելը։",
    searchPrompt:
      "Առանձնացրու listing_type='moto', make, model, year, priceMin, priceMax։",
    moderationPrompt:
      "Ստուգիր, որ բովանդակությունը համապատասխանում է մոտոտեխնիկային։",
    preferReviewOnMismatch: true,
  },
  truck: {
    type: "truck",
    labelHy: "Բեռնատար",
    descriptionPrompt:
      "Գրիր նկարագրություն բեռնատարի/հատուկ տեխնիկայի համար՝ բեռնունակությունը, տեխնիկական վիճակը և փաստաթղթերը։",
    searchPrompt:
      "Առանձնացրու listing_type='truck', make, model, year, availability։",
    moderationPrompt:
      "Ստուգիր, որ բովանդակությունը համապատասխանում է բեռնատար/կոմերցիոն տեխնիկային։",
    preferReviewOnMismatch: true,
  },
  bus: {
    type: "bus",
    labelHy: "Ավտոբուս / Միկրոավտոբուս",
    descriptionPrompt:
      "Գրիր նկարագրություն ավտոբուսի կամ միկրոավտոբուսի համար՝ նստատեղերի քանակը, տեխնիկական վիճակը և ուղևորափոխադրման պատրաստությունը։",
    searchPrompt:
      "Առանձնացրու listing_type='bus', make, model, year, availability։",
    moderationPrompt:
      "Ստուգիր, որ բովանդակությունը համապատասխանում է ավտոբուս/միկրոավտոբուս բաժնին։",
    preferReviewOnMismatch: true,
  },
};

export function normalizeListingType(raw?: string | null): ListingType {
  const v = (raw || "").trim().toLowerCase();
  if (v === "damaged_for_parts" || v === "salvage" || v === "wrecked") {
    return "damaged_for_parts";
  }
  if (v === "auction_car" || v === "auction" || v === "copart" || v === "iaai") {
    return "auction_car";
  }
  if (v === "parts" || v === "part" || v === "spare_parts" || v === "oem") {
    return "parts";
  }
  if (v === "moto" || v === "motorcycle" || v === "bike") {
    return "moto";
  }
  if (v === "truck" || v === "trucks" || v === "commercial") {
    return "truck";
  }
  if (v === "bus" || v === "buses" || v === "minibus" || v === "van") {
    return "bus";
  }
  return "car";
}

export function buildListingAiPrompt(params: {
  fn: AiFunctionType;
  listingType?: string | null;
  extra?: Partial<ListingExtraFields> | null;
  existingText?: string | null;
  searchQuery?: string | null;
}): {
  listingType: ListingType;
  preferReviewOnMismatch: boolean;
  prompt: string;
} {
  const listingType = normalizeListingType(
    params.listingType ?? params.extra?.listing_type
  );
  const rule = LISTING_AI_RULES[listingType];

  const metaLines = [
    `listing_type: ${listingType} (${rule.labelHy})`,
    params.extra?.part_category ? `part_category: ${params.extra.part_category}` : "",
    params.extra?.oem_code ? `oem_code: ${normalizeOemCode(params.extra.oem_code)}` : "",
    params.extra?.sku ? `sku: ${params.extra.sku}` : "",
    params.extra?.part_condition ? `part_condition: ${params.extra.part_condition}` : "",
    params.extra?.compatible_makes?.length
      ? `compatible_makes: ${params.extra.compatible_makes.join(", ")}`
      : "",
    params.extra?.compatible_models?.length
      ? `compatible_models: ${params.extra.compatible_models.join(", ")}`
      : "",
    params.extra?.year_from || params.extra?.year_to
      ? `years: ${params.extra.year_from ?? "?"}-${params.extra.year_to ?? "?"}`
      : "",
    params.existingText ? `existing_text: ${params.existingText}` : "",
    params.searchQuery ? `search_query: ${params.searchQuery}` : "",
  ].filter(Boolean);

  const taskRule =
    params.fn === "description"
      ? rule.descriptionPrompt
      : params.fn === "search"
      ? rule.searchPrompt
      : rule.moderationPrompt;

  return {
    listingType,
    preferReviewOnMismatch: rule.preferReviewOnMismatch,
    prompt: `${metaLines.join("\n")}\nrule: ${taskRule}`,
  };
}