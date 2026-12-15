import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";

type PageProps = {
  params: Promise<{ id: string }>;
};

export async function generateStaticParams() {
  const { data: cars } = await supabase.from("cars").select("id");
  return (cars || []).map((car) => ({
    id: String(car.id),
  }));
}

async function getCar(id: string) {
  "use cache";

  const { data, error } = await supabase
    .from("cars")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !data) return null;
  return data;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const car = await getCar(id);

  if (!car) {
    return { title: "Հայտարարությունը չի գտնվել — BuySellCars.am" };
  }

  const title = `${car.make} ${car.model} (${car.year}) — $${Number(car.price).toLocaleString()} | BuySellCars.am`;
  const description =
    car.description ||
    `${car.make} ${car.model} ${car.year} թ., ${car.location || "Հայաստան"}, վազքը՝ ${car.mileage} ${car.mileage_unit || "km"}`;
  const mainImage =
    (Array.isArray(car.images) && car.images[0]) || car.image_url || "";

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: `https://www.buysellcars.am/car/${car.id}`,
      images: mainImage ? [{ url: mainImage }] : [],
    },
  };
}

async function CarDetailsContent({ params }: PageProps) {
  const { id } = await params;
  const car = await getCar(id);

  if (!car) {
    notFound();
  }

  const gallery: string[] =
    Array.isArray(car.images) && car.images.length > 0
      ? car.images
      : car.image_url
      ? [car.image_url]
      : [];

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-800"
        >
          ← Վերադառնալ բոլոր հայտարարություններին
        </Link>
        <span className="text-xs text-slate-400">ID: #{car.id}</span>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
              {car.make} {car.model}
            </h1>
            <p className="text-slate-500 mt-1">
              {car.year} • {car.location || "Հայաստան"}
            </p>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-blue-600">
            ${Number(car.price).toLocaleString()}
          </div>
        </div>

        {gallery.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
            {gallery.map((img, index) => (
              <img
                key={index}
                src={img}
                alt={`${car.make} ${car.model} ${index + 1}`}
                className="w-full h-64 object-cover rounded-xl border border-slate-100"
              />
            ))}
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-xl text-sm mb-6">
          <div>
            <span className="text-slate-400 block">Վազքը</span>
            <span className="font-semibold text-slate-800">
              {car.mileage} {car.mileage_unit || "km"}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block">Շարժիչը</span>
            <span className="font-semibold text-slate-800">
              {car.fuel} {car.engine_volume ? `• ${car.engine_volume}` : ""}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block">Փոխանցման տուփ</span>
            <span className="font-semibold text-slate-800">
              {car.transmission}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block">Թափք / Ղեկ</span>
            <span className="font-semibold text-slate-800">
              {car.body_type} • {car.steering}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block">Գույնը</span>
            <span className="font-semibold text-slate-800">{car.color}</span>
          </div>
          <div>
            <span className="text-slate-400 block">Մաքսազերծված</span>
            <span className="font-semibold text-slate-800">
              {car.customs_cleared ? "Այո" : "Ոչ"}
            </span>
          </div>
        </div>

        {car.vin && (
          <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-medium text-emerald-700 block">
                ✓ VIN կոդ
              </span>
              <span className="font-mono font-bold text-slate-900">
                {car.vin}
              </span>
            </div>
            <a
              href={`https://bid.cars/en/search/results?search-type=typing&query=${car.vin}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700"
            >
              Ստուգել BidCars-ում
            </a>
          </div>
        )}

        {car.description && (
          <div className="mb-6">
            <h2 className="font-semibold text-slate-900 mb-2">Նկարագրություն</h2>
            <p className="text-slate-700 whitespace-pre-line leading-relaxed">
              {car.description}
            </p>
          </div>
        )}

        {car.phone && (
          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs text-slate-400 block">Վաճառող</span>
              <span className="font-semibold text-slate-900">
                {car.seller_name || "Վաճառող"}
              </span>
            </div>
            <a
              href={`tel:${car.phone}`}
              className="px-6 py-3 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700"
            >
              📞 {car.phone}
            </a>
          </div>
        )}
      </div>
    </div>
  );
}

export default function CarDetailsPage({ params }: PageProps) {
  return (
    <main className="min-h-screen bg-slate-50 py-8 px-4">
      <Suspense fallback={<div className="text-center py-12 text-slate-500">Բեռնվում է...</div>}>
        <CarDetailsContent params={params} />
      </Suspense>
    </main>
  );
}