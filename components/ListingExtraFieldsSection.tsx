"use client";

import React, { useMemo } from "react";
import {
  ListingAvailability,
  ListingCondition,
  ListingExtraFields,
  ListingType,
  PartCondition,
  applyListingTypeRules,
} from "@/types/listing";

interface ListingExtraFieldsSectionProps {
  value: ListingExtraFields;
  onChange: (next: ListingExtraFields) => void;
  vinValue?: string;
  onVinChange?: (vin: string) => void;
}

const LISTING_TYPE_OPTIONS: { value: ListingType; label: string }[] = [
  { value: "car", label: "Մեքենաներ ԱՄՆ-ից / Ընդհանուր" },
  { value: "moto", label: "Մոտոցիկլներ" },
  { value: "truck", label: "Բեռնատարներ" },
  { value: "bus", label: "Ավտոբուսներ" },
  { value: "damaged_for_parts", label: "Վթարված՝" },
  { value: "parts", label: "Պահեստամասեր" },
];

const DAMAGE_ZONES: { value: string; label: string }[] = [
  { value: "front", label: "Առջևի մաս" },
  { value: "rear", label: "Հետևի մաս" },
  { value: "left_side", label: "Ձախ կողմ" },
  { value: "right_side", label: "Աջ կողմ" },
  { value: "roof", label: "Տանիք" },
  { value: "engine", label: "Շարժիչ" },
  { value: "suspension", label: "Կախոց / խադավո" },
  { value: "airbags", label: "Անվտանգության բարձիկներ" },
];

const COMFORT_FEATURES: { value: string; label: string }[] = [
  { value: "heated_seats", label: "Տաքացվող նստատեղեր" },
  { value: "ventilated_seats", label: "Հովացվող նստատեղեր" },
  { value: "camera_360", label: "360° տեսախցիկ" },
  { value: "carplay", label: "Apple CarPlay" },
  { value: "adaptive_cruise", label: "Ադապտիվ կրուիզ" },
  { value: "keyless_entry", label: "Առանց բանալի մուտք" },
];

const PART_QUICK_CATEGORIES: string[] = [
  "Շարժիչ և փոխանցման տուփ",
  "Կախոց / Խադավո",
  "Լուսարձակ և օպտիկա",
  "Թափքի դետալներ",
  "Սրահի դետալներ",
  "Էլեկտրիկա և սենսորներ",
  "Արգելակային համակարգ",
  "Ֆիլտրեր և հեղուկներ",
];

function toggleInArray(arr: string[], item: string): string[] {
  return arr.includes(item) ? arr.filter((x) => x !== item) : [...arr, item];
}

function parseCommaList(raw: string): string[] {
  return raw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function normalizeCode(raw: string): string | null {
  const cleaned = raw.replace(/\s+/g, "").toUpperCase();
  return cleaned || null;
}

export function ListingExtraFieldsSection({
  value,
  onChange,
  vinValue = "",
  onVinChange,
}: ListingExtraFieldsSectionProps) {
  const isParts = value.listing_type === "parts";
  const isDamagedFlow =
    value.listing_type === "damaged_for_parts" || value.condition === "damaged";

  const handleTypeChange = (nextType: ListingType) => {
    const updated = applyListingTypeRules(value, nextType);
    if (nextType === "parts") {
      onChange({
        ...updated,
        interior_material: null,
        sunroof_type: null,
        comfort_features: [],
        show_vin: false,
      });
      return;
    }
    if (nextType === "damaged_for_parts") {
      onChange({
        ...updated,
        condition: "damaged",
      });
      return;
    }
    onChange(updated);
  };

  const locationHint = useMemo(() => {
    if (value.availability === "armenia") {
      return "Գտնվելու վայրը Հայաստանում";
    }
    if (value.availability === "on_way") {
      return "Նշեք մոտավոր ժամանման կամ հանձնման վայրը (ըստ ցանկության)";
    }
    return "Նշեք պատվերի հանձնման վայրը (ըստ ցանկության)";
  }, [value.availability]);

  return (
    <div className="space-y-4 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 text-sm text-zinc-100">
      {/* Բաժին */}
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label className="text-xs font-medium text-zinc-400">
            Բաժին / Տեսակ
          </label>
          <span
            className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
              isParts
                ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/40"
                : isDamagedFlow
                  ? "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                  : "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
            }`}
          >
            {isParts ? "Պահեստամաս" : isDamagedFlow ? "Վթարված" : "Տրանսպորտ"}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {LISTING_TYPE_OPTIONS.map((opt) => {
            const active = value.listing_type === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => handleTypeChange(opt.value)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                  active
                    ? "bg-amber-500 text-black"
                    : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* VIN + ցուցադրման անջատիչ (միայն ոչ-պահեստամասերի դեպքում) */}
      {!isParts && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-zinc-400">VIN կոդ</label>
            <input
              type="text"
              value={vinValue}
              onChange={(e) => onVinChange?.(e.target.value.toUpperCase())}
              placeholder="Օր․՝ 5YJ3E1EA7KF..."
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm uppercase outline-none focus:border-amber-500"
            />
          </div>
          <label className="flex cursor-pointer items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 sm:mt-5">
            <span className="text-xs text-zinc-300">
              Ցուցադրել VIN-ը հայտարարությունում
            </span>
            <input
              type="checkbox"
              checked={value.show_vin}
              onChange={(e) =>
                onChange({ ...value, show_vin: e.target.checked })
              }
              className="h-4 w-4 accent-amber-500"
            />
          </label>
        </div>
      )}

      {/* Վիճակ և հասանելիություն */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {!isParts && (
          <div>
            <label className="mb-1 block text-xs text-zinc-400">Վիճակ</label>
            <select
              value={value.condition}
              disabled={value.listing_type === "damaged_for_parts"}
              onChange={(e) =>
                onChange({
                  ...value,
                  condition: e.target.value as ListingCondition,
                })
              }
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none disabled:opacity-60"
            >
              <option value="clean">Անվնաս</option>
              <option value="damaged">Վթարված</option>
            </select>
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs text-zinc-400">
            Հասանելիություն
          </label>
          <select
            value={value.availability}
            onChange={(e) =>
              onChange({
                ...value,
                availability: e.target.value as ListingAvailability,
              })
            }
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none"
          >
            <option value="armenia">Հայաստանում</option>
            <option value="on_way">Ճանապարհին է</option>
            <option value="order">Պատվերով</option>
          </select>
        </div>

        <label className="flex cursor-pointer items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 sm:mt-5">
          <span className="text-xs text-zinc-300">
            {isParts ? "Բարտեր / Փոխանակում" : "Փոխանակում"}
          </span>
          <input
            type="checkbox"
            checked={value.is_exchangeable}
            onChange={(e) =>
              onChange({ ...value, is_exchangeable: e.target.checked })
            }
            className="h-4 w-4 accent-amber-500"
          />
        </label>
      </div>

      {/* Մարզ / քաղաք */}
      <div className="space-y-1.5">
        <div className="text-xs text-zinc-400">{locationHint}</div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input
            type="text"
            value={value.region ?? ""}
            onChange={(e) =>
              onChange({ ...value, region: e.target.value || null })
            }
            placeholder="Մարզ (օր․՝ Երևան, Կոտայք)"
            className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-amber-500"
          />
          <input
            type="text"
            value={value.city ?? ""}
            onChange={(e) =>
              onChange({ ...value, city: e.target.value || null })
            }
            placeholder="Քաղաք / համայնք"
            className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-amber-500"
          />
        </div>
      </div>

      {/* Վթարված մեքենայի դաշտեր */}
      {!isParts && isDamagedFlow && (
        <div className="space-y-3 rounded-lg border border-red-900/40 bg-red-950/20 p-3">
          <div className="flex flex-wrap gap-4 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(value.engine_starts)}
                onChange={(e) =>
                  onChange({ ...value, engine_starts: e.target.checked })
                }
                className="accent-amber-500"
              />
              Շարժիչը աշխատում է / խափանված չէ
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(value.is_drivable)}
                onChange={(e) =>
                  onChange({ ...value, is_drivable: e.target.checked })
                }
                className="accent-amber-500"
              />
              Ընթացակարգային (քշվում է)
            </label>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {DAMAGE_ZONES.map((zone) => {
              const active = value.damage_zones.includes(zone.value);
              return (
                <button
                  key={zone.value}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...value,
                      damage_zones: toggleInArray(
                        value.damage_zones,
                        zone.value
                      ),
                    })
                  }
                  className={`rounded-md px-2.5 py-1 text-xs transition cursor-pointer ${
                    active
                      ? "bg-red-500 text-white"
                      : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
                  }`}
                >
                  {zone.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Սրահ, լյուկ և կոմֆորտ (միայն ոչ-պահեստամասերի դեպքում) */}
      {!isParts && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <select
              value={value.interior_material ?? ""}
              onChange={(e) =>
                onChange({
                  ...value,
                  interior_material: e.target.value || null,
                })
              }
              className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none"
            >
              <option value="">Սրահի նյութ (ընտրովի)</option>
              <option value="textile">Կտոր</option>
              <option value="leather">Կաշի</option>
              <option value="eco_leather">Էկո կաշի</option>
              <option value="velour">Թավշյա (Velour)</option>
              <option value="alcantara">Ալկանտարա</option>
            </select>

            <select
              value={value.sunroof_type ?? ""}
              onChange={(e) =>
                onChange({ ...value, sunroof_type: e.target.value || null })
              }
              className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none"
            >
              <option value="">Լյուկ / Պանորամա (ընտրովի)</option>
              <option value="none">Չունի</option>
              <option value="standard">Ստանդարտ լյուկ</option>
              <option value="panoramic">Պանորամային</option>
            </select>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {COMFORT_FEATURES.map((feat) => {
              const active = value.comfort_features.includes(feat.value);
              return (
                <button
                  key={feat.value}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...value,
                      comfort_features: toggleInArray(
                        value.comfort_features,
                        feat.value
                      ),
                    })
                  }
                  className={`rounded-md px-2.5 py-1 text-xs transition cursor-pointer ${
                    active
                      ? "bg-emerald-500 text-black"
                      : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
                  }`}
                >
                  {feat.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Պահեստամասերի խելացի բլոկ */}
      {isParts && (
        <div className="space-y-3 rounded-lg border border-amber-500/30 bg-amber-950/15 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-amber-300">
              Խելացի պահեստամասի քարտ (OEM / Համատեղելիություն / Պահեստ)
            </span>
            <span className="text-[11px] text-zinc-400">
              Սրահի և կոմֆորտի դաշտերը թաքցված են
            </span>
          </div>

          {/* Արագ կատեգորիաներ */}
          <div className="flex flex-wrap gap-1.5">
            {PART_QUICK_CATEGORIES.map((cat) => {
              const active = value.part_category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...value,
                      part_category: active ? null : cat,
                    })
                  }
                  className={`rounded-md px-2.5 py-1 text-xs transition cursor-pointer ${
                    active
                      ? "bg-amber-500 text-black font-semibold"
                      : "bg-zinc-900 text-zinc-300 border border-zinc-700 hover:border-amber-500/50"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="text"
              value={value.part_category ?? ""}
              onChange={(e) =>
                onChange({ ...value, part_category: e.target.value || null })
              }
              placeholder="Կատեգորիա (օր․՝ Կախոց, Լուսարձակ)"
              className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-amber-500"
            />
            <input
              type="text"
              value={value.oem_code ?? ""}
              onChange={(e) =>
                onChange({ ...value, oem_code: normalizeCode(e.target.value) })
              }
              placeholder="OEM կոդ (օր․՝ 81110-06C40)"
              className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm uppercase outline-none focus:border-amber-500"
            />
            <input
              type="text"
              value={value.sku ?? ""}
              onChange={(e) =>
                onChange({ ...value, sku: normalizeCode(e.target.value) })
              }
              placeholder="SKU / արտիկուլ (ընտրովի)"
              className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm uppercase outline-none focus:border-amber-500"
            />
            <select
              value={value.part_condition ?? "used"}
              onChange={(e) =>
                onChange({
                  ...value,
                  part_condition: e.target.value as PartCondition,
                })
              }
              className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none"
            >
              <option value="new">Նոր (Օրիգինալ / Անալոգ)</option>
              <option value="used">Օգտագործված (Բերովի)</option>
              <option value="refurbished">Վերականգնված</option>
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={(value.compatible_makes ?? []).join(", ")}
              onChange={(e) =>
                onChange({
                  ...value,
                  compatible_makes: parseCommaList(e.target.value),
                })
              }
              placeholder="Համատեղելի մակնիշներ (օր․՝ Toyota, Lexus)"
              className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-amber-500"
            />
            <input
              type="text"
              value={(value.compatible_models ?? []).join(", ")}
              onChange={(e) =>
                onChange({
                  ...value,
                  compatible_models: parseCommaList(e.target.value),
                })
              }
              placeholder="Համատեղելի մոդելներ (օր․՝ Camry, Avalon)"
              className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-amber-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <input
              type="number"
              min={1950}
              max={2030}
              value={value.year_from ?? ""}
              onChange={(e) =>
                onChange({
                  ...value,
                  year_from: e.target.value ? Number(e.target.value) : null,
                })
              }
              placeholder="Տարի՝ սկսած"
              className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none"
            />
            <input
              type="number"
              min={1950}
              max={2030}
              value={value.year_to ?? ""}
              onChange={(e) =>
                onChange({
                  ...value,
                  year_to: e.target.value ? Number(e.target.value) : null,
                })
              }
              placeholder="Տարի՝ մինչև"
              className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none"
            />
            <input
              type="number"
              min={1}
              value={value.stock_qty}
              onChange={(e) =>
                onChange({
                  ...value,
                  stock_qty: Math.max(1, Number(e.target.value) || 1),
                })
              }
              placeholder="Քանակ"
              className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none"
            />
            <label className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs cursor-pointer">
              <span>Առաքում ՀՀ-ում</span>
              <input
                type="checkbox"
                checked={value.delivery_available}
                onChange={(e) =>
                  onChange({ ...value, delivery_available: e.target.checked })
                }
                className="accent-amber-500"
              />
            </label>
          </div>
        </div>
      )}
    </div>
  );
}