"use client";

import React from "react";
import { ListingExtraFields, normalizeOemCode } from "@/types/listing";

interface ListingPreviewModalProps {
  open: boolean;
  onClose: () => void;
  onConfirmPublish: () => void;
  isSubmitting?: boolean;
  title: string;
  priceText: string;
  vin?: string;
  photos: string[];
  extra: ListingExtraFields;
}

const TYPE_LABELS: Record<ListingExtraFields["listing_type"], string> = {
  car: "Մեքենաներ",
  damaged_for_parts: "Վթարված՝ մասերի համար",
  auction_car: "Աճուրդից",
  parts: "Պահեստամասեր",
  moto: "Մոտո",
  truck: "Բեռնատար",
  bus: "Ավտոբուս",
};

const AVAILABILITY_LABELS: Record<ListingExtraFields["availability"], string> = {
  armenia: "Հայաստանում",
  on_way: "Ճանապարհին է",
  order: "Պատվերով",
};

export function ListingPreviewModal({
  open,
  onClose,
  onConfirmPublish,
  isSubmitting = false,
  title,
  priceText,
  vin = "",
  photos,
  extra,
}: ListingPreviewModalProps) {
  if (!open) return null;

  const isParts = extra.listing_type === "parts";
  const normalizedOem = normalizeOemCode(extra.oem_code);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-950 p-5 text-zinc-100">
        <div className="mb-4 flex items-center justify-between border-b border-zinc-800 pb-3">
          <div>
            <p className="text-xs text-amber-400">Նախադիտում</p>
            <h3 className="text-lg font-semibold">
              {title || "Առանց վերնագրի հայտարարություն"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-zinc-800 px-3 py-1.5 text-xs text-zinc-300 hover:bg-zinc-700"
          >
            Փակել
          </button>
        </div>

        {/* Նկարներ */}
        {photos.length > 0 && (
          <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
            {photos.map((src, idx) => (
              <img
                key={`${src}-${idx}`}
                src={src}
                alt={`Preview ${idx + 1}`}
                className="h-32 w-44 shrink-0 rounded-xl object-cover border border-zinc-800"
              />
            ))}
          </div>
        )}

        {/* Badge-եր */}
        <div className="mb-4 flex flex-wrap gap-2 text-xs">
          <span className="rounded-full bg-amber-500/20 px-3 py-1 text-amber-300">
            {TYPE_LABELS[extra.listing_type]}
          </span>
          <span className="rounded-full bg-zinc-800 px-3 py-1 text-zinc-200">
            {AVAILABILITY_LABELS[extra.availability]}
          </span>
          {!isParts && (
            <span className="rounded-full bg-zinc-800 px-3 py-1 text-zinc-200">
              {extra.condition === "damaged" ? "Վթարված" : "Անվնաս"}
            </span>
          )}
          {extra.is_exchangeable && (
            <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-emerald-300">
              Փոխանակում
            </span>
          )}
        </div>

        <div className="mb-4 text-2xl font-bold text-amber-400">
          {priceText || "Գինը նշված չէ"}
        </div>

        {/* Մանրամասներ */}
        <div className="grid grid-cols-1 gap-2 rounded-xl border border-zinc-800 bg-zinc-900/60 p-3 text-xs sm:grid-cols-2">
          <div>
            <span className="text-zinc-400">Տեղադրություն․ </span>
            <span>
              {[extra.region, extra.city].filter(Boolean).join(", ") || "Նշված չէ"}
            </span>
          </div>

          {!isParts && (
            <div>
              <span className="text-zinc-400">VIN․ </span>
              <span>
                {extra.show_vin && vin ? vin : "Թաքցված է (կամ նշված չէ)"}
              </span>
            </div>
          )}

          {isParts && (
            <>
              <div>
                <span className="text-zinc-400">Կատեգորիա․ </span>
                <span>{extra.part_category || "—"}</span>
              </div>
              <div>
                <span className="text-zinc-400">OEM կոդ․ </span>
                <span>{extra.oem_code || "—"}</span>
              </div>
              <div>
                <span className="text-zinc-400">OEM (որոնման)․ </span>
                <span>{normalizedOem || "—"}</span>
              </div>
              <div>
                <span className="text-zinc-400">Քանակ / Առաքում․ </span>
                <span>
                  {extra.stock_qty} հատ •{" "}
                  {extra.delivery_available ? "Առաքմամբ" : "Ինքնահանում"}
                </span>
              </div>
            </>
          )}
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-zinc-700 px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-900"
          >
            Խմբագրել
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onConfirmPublish}
            className="rounded-xl bg-amber-500 px-5 py-2 text-sm font-semibold text-black hover:bg-amber-400 disabled:opacity-50"
          >
            {isSubmitting ? "Ուղարկվում է..." : "Հաստատել և ուղարկել"}
          </button>
        </div>
      </div>
    </div>
  );
}