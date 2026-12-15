import type { MetadataRoute } from "next";
import { supabase } from "@/lib/supabase";

export const revalidate = 60;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://www.buysellcars.am";

  const { data: cars } = await supabase
    .from("cars")
    .select("id, created_at")
    .order("created_at", { ascending: false });

  const carUrls: MetadataRoute.Sitemap = (cars || []).map((car) => ({
    url: `${baseUrl}/car/${car.id}`,
    lastModified: car.created_at ? new Date(car.created_at) : new Date(),
    changeFrequency: "daily",
    priority: 0.8,
  }));

  return [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: "hourly",
      priority: 1,
    },
    ...carUrls,
  ];
}