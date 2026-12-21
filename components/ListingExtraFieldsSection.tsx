"use client";

import React, { useMemo, useState } from "react";
import {
  ListingAvailability,
  ListingExtraFields,
  ListingType,
  PartCondition,
  applyListingTypeRules,
} from "@/types/listing";

export interface MainFormValues {
  vehicleType?: string;
  make?: string;
  model?: string;
  year?: string | number;
  price?: string | number;
  currency?: string;
  mileage?: string | number;
  mileageUnit?: string;
  engineVolume?: string;
  color?: string;
  fuel?: string;
  transmission?: string;
  bodyType?: string;
  steering?: string;
  gasEquipment?: string;
  clearance?: string;
  interiorColor?: string;
  headlights?: string;
  suspension?: string;
  driveType?: string;
  wheels?: string;
  phone?: string;
  hasWhatsapp?: boolean;
  hasViber?: boolean;
  description?: string;

  // Ընտրության ցուցակներ (բազայից / page.tsx-ից)
  makeOptions?: string[];
  modelOptions?: string[];
  yearOptions?: number[];
  engineVolumeOptions?: string[];
  colorOptions?: string[];
  fuelOptions?: string[];
  gasEquipmentOptions?: string[];
  driveTypeOptions?: string[];
  transmissionOptions?: string[];
  bodyTypeOptions?: string[];
  steeringOptions?: string[];
  clearanceOptions?: string[];
  interiorColorOptions?: string[];
  headlightsOptions?: string[];
  wheelsOptions?: string[];
}
const ARMENIA_LOCATIONS: Record<string, string[]> = {
  Երևան: ["Երևան"],
  Արագածոտն: ["Աշտարակ", "Ապարան", "Թալին"],
  Արարատ: ["Արտաշատ", "Արարատ", "Մասիս", "Վեդի"],
  Արմավիր: ["Արմավիր", "Վաղարշապատ (Էջմիածին)", "Մեծամոր"],
  Գեղարքունիք: ["Գավառ", "Սևան", "Մարտունի", "Վարդենիս", "Ճամբարակ"],
  Լոռի: ["Վանաձոր", "Սպիտակ", "Ստեփանավան", "Ալավերդի", "Տաշիր"],
  Կոտայք: ["Հրազդան", "Աբովյան", "Չարենցավան", "Եղվարդ", "Ծաղկաձոր"],
  Շիրակ: ["Գյումրի", "Արթիկ", "Մարալիկ"],
  Սյունիք: ["Կապան", "Գորիս", "Սիսիան", "Մեղրի", "Քաջարան"],
  "Վայոց Ձոր": ["Եղեգնաձոր", "Ջերմուկ", "Վայք"],
  Տավուշ: ["Իջևան", "Դիլիջան", "Բերդ", "Նոյեմբերյան"],
};
export interface MainFormHandlers {
  onVehicleTypeChange?: (nextType: string) => void;
  onFieldChange?: <K extends keyof MainFormValues>(
    field: K,
    value: MainFormValues[K]
  ) => void;
  onPhotosChange?: (files: FileList | null) => void;
  photoPreviews?: string[];
  onRemovePhoto?: (index: number) => void;
  onGenerateAiDescription?: () => void;
  aiGenerating?: boolean;
  existingImages?: string[];
  onClearAllImages?: () => void;
  onRemoveExistingImage?: (index: number) => void;
  onMakeExistingImageMain?: (index: number) => void;
  onMakeNewImageMain?: (index: number) => void;
  imageFilesCount?: number;
  fileInputRef?: React.RefObject<HTMLInputElement | null>;
  labels?: {
    mainPhotoTag?: string;
    makeMainPhotoBtn?: string;
  };
}

interface ListingExtraFieldsSectionProps {
  value: ListingExtraFields;
  onChange: (next: ListingExtraFields) => void;
  vinValue?: string;
  onVinChange?: (vin: string) => void;
  formValues?: MainFormValues;
  formHandlers?: MainFormHandlers;
  showCoreFields?: boolean;
  showMediaAndContact?: boolean;
}

const LISTING_TYPE_OPTIONS: { value: ListingType; label: string }[] = [
  { value: "car", label: "Մեքենաներ" },
  { value: "moto", label: "Մոտոցիկլներ" },
  { value: "truck", label: "Բեռնատարներ" },
  { value: "bus", label: "Ավտոբուսներ" },
  { value: "damaged_for_parts", label: "Վթարված Մեքենաներ" },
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

const DEFAULT_YEARS = Array.from({ length: 2026 - 1980 + 1 }, (_, i) => 2026 - i);
const DEFAULT_ENGINE_VOLUMES = [
  "0.5L","0.6L", "0.7L", "0.8L", "1.0L", "1.1L", "1.2L", "1.3L", "1.4L", "1.5L",
  "1.6L", "1.7L", "1.8L", "1.9L", "2.0L", "2.2L", "2.3L", "2.4L", "2.5L",
  "2.7L", "2.8L", "3.0L", "3.2L", "3.3L", "3.5L", "3.6L", "3.7L", "3.8L",
  "4.0L", "4.2L", "4.4L", "4.5L", "4.6L", "4.7L", "4.8L", "5.0L", "5.2L",
  "5.4L", "5.5L", "5.6L", "5.7L", "5.8L", "6.0L", "6.2L", "6.3L", "6.4L",
  "6.5L", "6.6L", "6.7L", "6.8L", "7.0L", "8.0L", "9.0L", "10.0L", "11.0L",
  "12.0L", "13.0L", "14.0L", "15.0+ L", "EV",
];
const DEFAULT_COLORS = [
  "Սև",
  "Սպիտակ",
  "Արծաթագույն",
  "Մոխրագույն",
  "Կապույտ",
  "Երկնագույն",
  "Կարմիր",
  "Կանաչ",
  "Շագանակագույն",
  "Բեժ",
  "Ոսկեգույն",
  "Դեղին",
];
const DEFAULT_FUELS = ["Բենզին", "Դիզել", "Հիբրիդ", "Էլեկտրական", "Գազ"];
const DEFAULT_GAS_EQUIPMENT = ["Չկա", "Բնական գազ (CNG)", "Հեղուկ գազ (LPG)"];
const DEFAULT_DRIVE_TYPES = ["Առջևի", "Հետևի", "Լիաքարշակ (4x4)"];
const DEFAULT_TRANSMISSIONS = ["Ավտոմատ", "Մեխանիկական", "Վարիատոր", "Ռոբոտ"];
const DEFAULT_BODY_TYPES = [
  "Սեդան",
  "SUV / Ամենագնաց",
  "Հետչբեք",
  "Կուպե",
  "Ունիվերսալ",
  "Մինիվեն",
  "Պիկապ",
  "Կաբրիոլետ",
];
const DEFAULT_STEERING = ["Ձախ", "Աջ"];
const DEFAULT_CLEARANCE = ["Այո", "Ոչ"];
const DEFAULT_INTERIOR_COLORS = [
  "Սև",
  "Բեժ",
  "Շագանակագույն",
  "Մոխրագույն",
  "Սպիտակ",
  "Կարմիր",
  "Կաթնագույն",
  "Կապույտ",
];
const DEFAULT_HEADLIGHTS = ["Ստանդարտ", "LED", "Xenon", "Laser", "Matrix"];
const DEFAULT_WHEELS = [
  "R13",
  "R14",
  "R15",
  "R16",
  "R17",
  "R18",
  "R19",
  "R20",
  "R21",
  "R22",
  "R23",
];

const COLOR_DOT_MAP: Record<string, string> = {
  "Սև": "#18181b",
  "Սպիտակ": "#f8fafc",
  "Արծաթագույն": "#cbd5e1",
  "Մոխրագույն": "#64748b",
  "Կապույտ": "#2563eb",
  "Երկնագույն": "#38bdf8",
  "Կարմիր": "#dc2626",
  "Կանաչ": "#16a34a",
  "Շագանակագույն": "#78350f",
  "Բեժ": "#d6c3a5",
  "Կաթնագույն": "#efe7d6",
  "Ոսկեգույն": "#eab308",
  "Դեղին": "#facc15",
  "Նարնջագույն": "#f97316",
  "Մանուշակագույն": "#9333ea",
};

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

const inputCls =
  "w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-amber-500";
const labelCls = "mb-1 block text-xs text-zinc-400";

interface SearchableSelectProps {
  label: string;
  value: string;
  options: string[];
  placeholder: string;
  onChange: (nextVal: string) => void;
  allowCustom?: boolean;
  showColorDots?: boolean;
}

function SearchableSelectField({
  label,
  value,
  options,
  placeholder,
  onChange,
  allowCustom = true,
  showColorDots = false,
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [isTyping, setIsTyping] = useState(false);

  const filtered = useMemo(() => {
    if (!isTyping) return options.slice(0, 80);
    const q = value.trim().toLowerCase();
    if (!q) return options.slice(0, 80);
    return options
      .filter((item) => item.toLowerCase().includes(q))
      .slice(0, 80);
  }, [options, value, isTyping]);

  const selectedDot = showColorDots ? COLOR_DOT_MAP[value] : undefined;

  return (
    <div className="relative">
      <label className={labelCls}>{label}</label>
      <div className="relative flex items-center">
        {selectedDot && (
          <span
            className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 rounded-full border border-zinc-500"
            style={{ backgroundColor: selectedDot }}
          />
        )}
        <input
          type="text"
          value={value}
          readOnly={!allowCustom && options.length > 0}
          onFocus={() => {
            setIsTyping(false);
            setOpen(true);
          }}
          onBlur={() =>
            setTimeout(() => {
              setOpen(false);
              setIsTyping(false);
            }, 140)
          }
          onChange={(e) => {
            onChange(e.target.value);
            setIsTyping(true);
            setOpen(true);
          }}
          placeholder={placeholder}
          className={`${inputCls} pr-8 ${selectedDot ? "pl-8" : ""}`}
        />
        <button
          type="button"
          tabIndex={-1}
          onMouseDown={(e) => {
            e.preventDefault();
            setIsTyping(false);
            setOpen((prev) => !prev);
          }}
          className="absolute right-2 cursor-pointer text-xs text-zinc-400 hover:text-zinc-200"
          aria-label="Toggle options"
        >
          ▾
        </button>
      </div>

      {open && filtered.length > 0 && (
        <div className="absolute z-40 mt-1 max-h-52 w-full overflow-y-auto rounded-lg border border-zinc-700 bg-zinc-900 py-1 shadow-xl">
          {filtered.map((item) => {
            const dot = showColorDots ? COLOR_DOT_MAP[item] : undefined;
            return (
              <button
                key={item}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  onChange(item);
                  setIsTyping(false);
                  setOpen(false);
                }}
                className={`flex w-full cursor-pointer items-center gap-2 px-3 py-1.5 text-left text-xs transition ${
                  value === item
                    ? "bg-amber-500/20 font-semibold text-amber-300"
                    : "text-zinc-200 hover:bg-zinc-800"
                }`}
              >
                {dot && (
                  <span
                    className="h-3.5 w-3.5 shrink-0 rounded-full border border-zinc-500"
                    style={{ backgroundColor: dot }}
                  />
                )}
                <span>{item}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function ListingExtraFieldsSection({
  value,
  onChange,
  vinValue = "",
  onVinChange,
  formValues,
  formHandlers,
  showCoreFields = true,
  showMediaAndContact = true,
}: ListingExtraFieldsSectionProps) {
  const isParts = value.listing_type === "parts";
  const isDamagedFlow = value.listing_type === "damaged_for_parts";

  const fv = formValues ?? {};
  const setField = <K extends keyof MainFormValues>(
    field: K,
    val: MainFormValues[K]
  ) => {
    formHandlers?.onFieldChange?.(field, val);
  };

  const handleTypeChange = (nextType: ListingType) => {
    const updated = applyListingTypeRules(value, nextType);
    const derivedCondition =
      nextType === "damaged_for_parts" ? "damaged" : "clean";

    if (nextType === "parts") {
      onChange({
        ...updated,
        condition: "clean",
        interior_material: null,
        sunroof_type: null,
        comfort_features: [],
        show_vin: false,
      });
      formHandlers?.onVehicleTypeChange?.("parts");
      return;
    }

    onChange({
      ...updated,
      condition: derivedCondition,
    });
    formHandlers?.onVehicleTypeChange?.(
      nextType === "damaged_for_parts" ? "damaged" : nextType
    );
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

  const yearOptions = useMemo(
    () =>
      (fv.yearOptions && fv.yearOptions.length > 0
        ? fv.yearOptions
        : DEFAULT_YEARS
      ).map(String),
    [fv.yearOptions]
  );

  return (
    <div className="space-y-4 rounded-xl border border-zinc-800 bg-zinc-900/70 p-4 text-sm text-zinc-100">
      {/* Բաժին / Տեսակ */}
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label className="text-xs font-medium text-zinc-400">
            Բաժին / Տեսակ
          </label>
          <span
            className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
              isParts
                ? "border border-indigo-500/40 bg-indigo-500/20 text-indigo-300"
                : isDamagedFlow
                  ? "border border-rose-500/40 bg-rose-500/20 text-rose-300"
                  : "border border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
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
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition ${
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

      {/* Հիմնական բնութագրեր */}
      {showCoreFields && (
        <div className="space-y-3 rounded-lg border border-zinc-800 bg-zinc-950/60 p-3">
          <div className="text-xs font-semibold text-zinc-300">
            Հիմնական տվյալներ
          </div>

          {/* 1. Մակնիշ, Մոդել, Տարի, Գին */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <SearchableSelectField
              label="Մակնիշ *"
              value={fv.make ?? ""}
              options={fv.makeOptions ?? []}
              placeholder="Ընտրել կամ գրել..."
              onChange={(nextVal) => setField("make", nextVal)}
            />

            <SearchableSelectField
              label="Մոդել *"
              value={fv.model ?? ""}
              options={fv.modelOptions ?? []}
              placeholder="Ընտրել կամ գրել..."
              onChange={(nextVal) => setField("model", nextVal)}
            />

            <SearchableSelectField
              label="Տարի *"
              value={
                fv.year !== undefined && fv.year !== null ? String(fv.year) : ""
              }
              options={yearOptions}
              placeholder="Ընտրել տարի..."
              onChange={(nextVal) => setField("year", nextVal)}
            />

            <div>
              <label className={labelCls}>Գին *</label>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  value={fv.price ?? ""}
                  onChange={(e) => setField("price", e.target.value)}
                  placeholder="15000"
                  className={inputCls}
                />
                <select
                  value={fv.currency ?? "$"}
                  onChange={(e) => setField("currency", e.target.value)}
                  className="rounded-lg border border-zinc-700 bg-zinc-950 px-2 text-xs text-zinc-200 outline-none"
                >
                  <option value="$">$</option>
                  <option value="֏">֏</option>
                </select>
              </div>
            </div>
          </div>

          {!isParts && (
            <>
              {/* 2. Վազք, Շարժիչի ծավալ, Գույն, Վառելիք */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className={labelCls}>Վազք</label>
                  <div className="flex gap-1.5">
                    <input
                      type="number"
                      value={fv.mileage ?? ""}
                      onChange={(e) => setField("mileage", e.target.value)}
                      placeholder="85000"
                      className={inputCls}
                    />
                    <select
                      value={fv.mileageUnit ?? "կմ"}
                      onChange={(e) => setField("mileageUnit", e.target.value)}
                      className="rounded-lg border border-zinc-700 bg-zinc-950 px-2 text-xs text-zinc-200 outline-none"
                    >
                      <option value="կմ">կմ</option>
                      <option value="մղոն">մղոն</option>
                    </select>
                  </div>
                </div>

                <SearchableSelectField
                  label="Շարժիչի ծավալ"
                  value={fv.engineVolume ?? ""}
                  options={fv.engineVolumeOptions ?? DEFAULT_ENGINE_VOLUMES}
                  placeholder="Ընտրել..."
                  onChange={(nextVal) => setField("engineVolume", nextVal)}
                />

                <SearchableSelectField
                  label="Գույն"
                  value={fv.color ?? ""}
                  options={fv.colorOptions ?? DEFAULT_COLORS}
                  placeholder="Ընտրել..."
                  showColorDots
                  onChange={(nextVal) => setField("color", nextVal)}
                />

                <SearchableSelectField
                  label="Վառելիք"
                  value={fv.fuel ?? ""}
                  options={fv.fuelOptions ?? DEFAULT_FUELS}
                  placeholder="Ընտրել..."
                  onChange={(nextVal) => setField("fuel", nextVal)}
                />
              </div>

              {/* 3. Գազի սարքավորումներ, Քարշակ, Փոխանցման տուփ, Թափք */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <SearchableSelectField
                  label="Գազի սարքավորումներ"
                  value={fv.gasEquipment ?? ""}
                  options={fv.gasEquipmentOptions ?? DEFAULT_GAS_EQUIPMENT}
                  placeholder="Ընտրել..."
                  onChange={(nextVal) => setField("gasEquipment", nextVal)}
                />

                <SearchableSelectField
                  label="Քարշակ"
                  value={fv.driveType ?? ""}
                  options={fv.driveTypeOptions ?? DEFAULT_DRIVE_TYPES}
                  placeholder="Ընտրել..."
                  onChange={(nextVal) => setField("driveType", nextVal)}
                />

                <SearchableSelectField
                  label="Փոխանցման տուփ"
                  value={fv.transmission ?? ""}
                  options={fv.transmissionOptions ?? DEFAULT_TRANSMISSIONS}
                  placeholder="Ընտրել..."
                  onChange={(nextVal) => setField("transmission", nextVal)}
                />

                <SearchableSelectField
                  label="Թափք"
                  value={fv.bodyType ?? ""}
                  options={fv.bodyTypeOptions ?? DEFAULT_BODY_TYPES}
                  placeholder="Ընտրել..."
                  onChange={(nextVal) => setField("bodyType", nextVal)}
                />
              </div>

              {/* 4. Ղեկ, Մաքսազերծված, Սրահի գույն, Լուսարձակներ */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <SearchableSelectField
                  label="Ղեկ"
                  value={fv.steering ?? "Ձախ"}
                  options={fv.steeringOptions ?? DEFAULT_STEERING}
                  placeholder="Ընտրել..."
                  onChange={(nextVal) => setField("steering", nextVal)}
                />

                <SearchableSelectField
                  label="Մաքսազերծված"
                  value={fv.clearance ?? "Այո"}
                  options={fv.clearanceOptions ?? DEFAULT_CLEARANCE}
                  placeholder="Ընտրել..."
                  onChange={(nextVal) => setField("clearance", nextVal)}
                />

                <SearchableSelectField
                  label="Սրահի գույն"
                  value={fv.interiorColor ?? ""}
                  options={fv.interiorColorOptions ?? DEFAULT_INTERIOR_COLORS}
                  placeholder="Ընտրել..."
                  showColorDots
                  onChange={(nextVal) => setField("interiorColor", nextVal)}
                />

                <SearchableSelectField
                  label="Լուսարձակներ"
                  value={fv.headlights ?? ""}
                  options={fv.headlightsOptions ?? DEFAULT_HEADLIGHTS}
                  placeholder="Ընտրել..."
                  onChange={(nextVal) => {
                    setField("headlights", nextVal);
                    setField("suspension", nextVal);
                  }}
                />
              </div>

              {/* 5. Անվահեծեր */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <SearchableSelectField
                  label="Անվահեծեր"
                  value={fv.wheels ?? ""}
                  options={fv.wheelsOptions ?? DEFAULT_WHEELS}
                  placeholder="Ընտրել..."
                  onChange={(nextVal) => setField("wheels", nextVal)}
                />
              </div>
            </>
          )}
        </div>
      )}

      {/* VIN + ցուցադրման անջատիչ */}
      {!isParts && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelCls}>VIN կոդ</label>
            <input
              type="text"
              value={vinValue}
              onChange={(e) => onVinChange?.(e.target.value.toUpperCase())}
              placeholder="Օր․՝ 5YJ3E1EA7KF..."
              className={`${inputCls} uppercase`}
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

      {/* Հասանելիություն և փոխանակում */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className={labelCls}>Հասանելիություն</label>
          <select
            value={value.availability}
           onChange={(e) => {
  const nextAvailability = e.target.value as ListingAvailability;
  onChange({
    ...value,
    availability: nextAvailability,
    ...(nextAvailability === "on_way" ? { region: "", city: "" } : {}),
  });
}}
            className={inputCls}
          >
            <option value="armenia">Հայաստանում 🇦🇲</option>
            <option value="on_way">ԱՄՆ 🇺🇸 Ճանապարհին է</option>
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
{value.availability === "armenia" && (
  <div className="space-y-1.5">
    <div className="text-xs text-zinc-400">{locationHint}</div>
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <select
        value={value.region ?? ""}
        onChange={(e) =>
          onChange({
            ...value,
            region: e.target.value || null,
            city: null,
          })
        }
        className={inputCls}
      >
        <option value="">Ընտրել մարզը...</option>
        {value.region && !ARMENIA_LOCATIONS[value.region] && (
          <option value={value.region}>{value.region}</option>
        )}
        {Object.keys(ARMENIA_LOCATIONS).map((region) => (
          <option key={region} value={region}>
            {region}
          </option>
        ))}
      </select>

      <select
        value={value.city ?? ""}
        disabled={!value.region}
        onChange={(e) =>
          onChange({
            ...value,
            city: e.target.value || null,
          })
        }
        className={inputCls}
      >
        <option value="">
          {value.region ? "Ընտրել քաղաքը / համայնքը..." : "Նախ ընտրեք մարզը"}
        </option>
        {value.city &&
          !(ARMENIA_LOCATIONS[value.region ?? ""] ?? []).includes(value.city) && (
            <option value={value.city}>{value.city}</option>
          )}
        {(ARMENIA_LOCATIONS[value.region ?? ""] ?? []).map((city) => (
          <option key={city} value={city}>
            {city}
          </option>
        ))}
      </select>
    </div>
  </div>
)}

      {/* Վթարված մեքենայի դաշտեր */}
      {!isParts && isDamagedFlow && (
        <div className="space-y-3 rounded-lg border border-red-900/40 bg-red-950/20 p-3">
          <div className="flex flex-wrap gap-4 text-xs">
            <label className="flex cursor-pointer items-center gap-2">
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
            <label className="flex cursor-pointer items-center gap-2">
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
                  className={`cursor-pointer rounded-md px-2.5 py-1 text-xs transition ${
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

      {/* Սրահ, լյուկ և կոմֆորտ */}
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
              className={inputCls}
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
              className={inputCls}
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
                  className={`cursor-pointer rounded-md px-2.5 py-1 text-xs transition ${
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
                  className={`cursor-pointer rounded-md px-2.5 py-1 text-xs transition ${
                    active
                      ? "bg-amber-500 font-semibold text-black"
                      : "border border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-amber-500/50"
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
              className={inputCls}
            />
            <input
              type="text"
              value={value.oem_code ?? ""}
              onChange={(e) =>
                onChange({ ...value, oem_code: normalizeCode(e.target.value) })
              }
              placeholder="OEM կոդ (օր․՝ 81110-06C40)"
              className={`${inputCls} uppercase`}
            />
            <input
              type="text"
              value={value.sku ?? ""}
              onChange={(e) =>
                onChange({ ...value, sku: normalizeCode(e.target.value) })
              }
              placeholder="SKU / արտիկուլ (ընտրովի)"
              className={`${inputCls} uppercase`}
            />
            <select
              value={value.part_condition ?? "used"}
              onChange={(e) =>
                onChange({
                  ...value,
                  part_condition: e.target.value as PartCondition,
                })
              }
              className={inputCls}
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
              className={inputCls}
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
              className={inputCls}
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
              className={inputCls}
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
              className={inputCls}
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
              className={inputCls}
            />
            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs">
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

      {/* Կապ, Նկարներ և Նկարագրություն */}
      {showMediaAndContact && (
        <div className="space-y-3 rounded-lg border border-zinc-800 bg-zinc-950/60 p-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className={labelCls}>Հեռախոս *</label>
              <input
                type="tel"
                value={fv.phone ?? ""}
                onChange={(e) => setField("phone", e.target.value)}
                placeholder="+374..."
                className={inputCls}
              />
            </div>
            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 sm:mt-5">
              <span className="text-xs text-zinc-300">WhatsApp</span>
              <input
                type="checkbox"
                checked={Boolean(fv.hasWhatsapp)}
                onChange={(e) => setField("hasWhatsapp", e.target.checked)}
                className="h-4 w-4 accent-emerald-500"
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 sm:mt-5">
              <span className="text-xs text-zinc-300">Viber</span>
              <input
                type="checkbox"
                checked={Boolean(fv.hasViber)}
                onChange={(e) => setField("hasViber", e.target.checked)}
                className="h-4 w-4 accent-purple-500"
              />
            </label>
          </div>

         {/* Նկարներ՝ նախադիտումով, գլխավոր դարձնելու և ջնջելու հնարավորությամբ */}
<div>
  <div className="mb-1.5 flex items-center justify-between">
    <label className="block font-medium text-slate-700">
      Նկարներ (
      {(formHandlers?.existingImages?.length ?? 0) +
        (formHandlers?.imageFilesCount ?? formHandlers?.photoPreviews?.length ?? 0)}
      )
    </label>
    {((formHandlers?.existingImages?.length ?? 0) > 0 ||
      (formHandlers?.imageFilesCount ?? formHandlers?.photoPreviews?.length ?? 0) > 0) && (
      <button
        type="button"
        onClick={() => {
          formHandlers?.onClearAllImages?.();
        }}
        className="cursor-pointer text-xs text-red-600 hover:underline"
      >
        Մաքրել բոլորը
      </button>
    )}
  </div>

  {/* Նախադիտման ցանց՝ թե՛ արդեն եղած, թե՛ նոր ընտրված նկարների համար */}
  {(formHandlers?.existingImages?.length ?? 0) > 0 && (
    <div className="mb-2.5 grid grid-cols-3 gap-2 sm:grid-cols-4">
      {formHandlers!.existingImages!.map((imgUrl, idx) => (
        <div
          key={`existing-${idx}`}
          className="group relative aspect-square overflow-hidden rounded-lg border border-slate-300"
        >
          <img
            src={imgUrl}
            alt=""
            className={`h-full w-full border-2 object-cover ${
              idx === 0 ? "border-blue-600" : "border-transparent"
            }`}
          />
          {idx === 0 ? (
            <span className="absolute bottom-1 left-1 rounded bg-blue-600 px-1.5 py-0.5 text-[10px] text-white">
              {formHandlers?.labels?.mainPhotoTag ?? "Գլխավոր"}
            </span>
          ) : (
            <button
              type="button"
              onClick={() => formHandlers?.onMakeExistingImageMain?.(idx)}
              className="absolute bottom-1 left-1 rounded bg-black/75 px-1.5 py-0.5 text-[10px] text-white hover:bg-blue-600"
            >
              {formHandlers?.labels?.makeMainPhotoBtn ?? "Դարձնել գլխավոր"}
            </button>
          )}
          <button
            type="button"
            onClick={() => formHandlers?.onRemoveExistingImage?.(idx)}
            title="Ջնջել նկարը"
            className="absolute right-1 top-1 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-red-600 text-xs text-white hover:bg-red-700"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  )}

  {(formHandlers?.photoPreviews?.length ?? 0) > 0 && (
    <div className="mb-2.5 grid grid-cols-3 gap-2 sm:grid-cols-4">
      {formHandlers!.photoPreviews!.map((previewUrl, idx) => {
        const isMain = (formHandlers?.existingImages?.length ?? 0) === 0 && idx === 0;
        return (
          <div
            key={`new-${idx}`}
            className="group relative aspect-square overflow-hidden rounded-lg border border-slate-300"
          >
            <img
              src={previewUrl}
              alt=""
              className={`h-full w-full border-2 object-cover ${
                isMain ? "border-blue-600" : "border-transparent"
              }`}
            />
            {isMain ? (
              <span className="absolute bottom-1 left-1 rounded bg-blue-600 px-1.5 py-0.5 text-[10px] text-white">
                {formHandlers?.labels?.mainPhotoTag ?? "Գլխավոր"}
              </span>
            ) : (
              (formHandlers?.existingImages?.length ?? 0) === 0 && (
                <button
                  type="button"
                  onClick={() => formHandlers?.onMakeNewImageMain?.(idx)}
                  className="absolute bottom-1 left-1 rounded bg-black/75 px-1.5 py-0.5 text-[10px] text-white hover:bg-blue-600"
                >
                  {formHandlers?.labels?.makeMainPhotoBtn ?? "Դարձնել գլխավոր"}
                </button>
              )
            )}
            <button
              type="button"
              onClick={() => formHandlers?.onRemovePhoto?.(idx)}
              title="Ջնջել նկարը"
              className="absolute right-1 top-1 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-red-600 text-xs text-white hover:bg-red-700"
            >
              ×
            </button>
          </div>
        );
      })}
    </div>
  )}

  <input
    ref={formHandlers?.fileInputRef}
    type="file"
    accept="image/*"
    multiple
    onChange={(e) => {
      formHandlers?.onPhotosChange?.(e.target.files);
      e.target.value = "";
    }}
    className="hidden"
  />
  <button
    type="button"
    onClick={() => formHandlers?.fileInputRef?.current?.click()}
    className="flex w-full cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-blue-300 px-4 py-3.5 text-center hover:border-blue-400 hover:bg-blue-50/40"
  >
    <span className="text-xs font-semibold text-blue-700 sm:text-sm">
      + Ավելացնել նկարներ
    </span>
    <span className="mt-0.5 text-[11px] text-slate-500">
      Կարող եք ընտրել մի քանի նկար միասին կամ ավելացնել մաս-մաս
    </span>
  </button>
</div>

          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label className="text-xs text-zinc-400">Նկարագրություն *</label>
              {formHandlers?.onGenerateAiDescription && (
                <button
                  type="button"
                  disabled={formHandlers.aiGenerating}
                  onClick={formHandlers.onGenerateAiDescription}
                  className="cursor-pointer rounded-lg bg-gradient-to-r from-indigo-600 to-purple-600 px-3 py-1 text-xs font-semibold text-white disabled:opacity-50"
                >
                  {formHandlers.aiGenerating ? "Գրվում է..." : "🤖 Գրել AI-ով"}
                </button>
              )}
            </div>
            <textarea
              rows={3}
              value={fv.description ?? ""}
              onChange={(e) => setField("description", e.target.value)}
              placeholder="Նկարագրեք մեքենայի վիճակը, առանձնահատկությունները..."
              className={inputCls}
            />
          </div>
        </div>
      )}
    </div>
  );
}