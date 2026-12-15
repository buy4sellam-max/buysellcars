import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://buysellcars.am"),
  title: {
    default: "BuySellCars.am — Ավտոմեքենաների առք ու վաճառք Հայաստանում",
    template: "%s | BuySellCars.am",
  },
  description:
    "Ավտոմեքենաների, էլեկտրամոբիլների, մոտոցիկլետների և ԱՄՆ-ից ներմուծված մեքենաների առք ու վաճառք Հայաստանում։ VIN ստուգում, անմիջական կապ վաճառողների հետ։",
  keywords: [
    "ավտոմեքենաների վաճառք",
    "ավտոշուկա Հայաստան",
    "մեքենա գնել",
    "էլեկտրամոբիլներ",
    "ԱՄՆ աճուրդ մեքենաներ",
    "buysellcars",
    "buysellcars.am",
    "продажа авто в Армении",
    "авторынок Армения",
    "купить машину Ереван",
    "cars for sale Armenia",
  ],
  alternates: {
    canonical: "https://buysellcars.am",
  },
  openGraph: {
    type: "website",
    locale: "hy_AM",
    alternateLocale: ["ru_RU", "en_US"],
    url: "https://buysellcars.am",
    siteName: "BuySellCars.am",
    title: "BuySellCars.am — Ավտոմեքենաների առք ու վաճառք Հայաստանում",
    description:
      "Գտիր կամ վաճառիր քո ավտոմեքենան արագ և հարմար։ Նոր և օգտագործված մեքենաներ, էլեկտրամոբիլներ, մոտոցիկլետներ և ԱՄՆ-ից ներմուծված ավտոմեքենաներ։",
  },
  twitter: {
    card: "summary_large_image",
    title: "BuySellCars.am — Ավտոմեքենաների առք ու վաճառք Հայաստանում",
    description:
      "Ավտոմեքենաների, էլեկտրամոբիլների և մոտոցիկլետների առք ու վաճառքի հարթակ Հայաստանում։",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="hy"
      className={[geistSans.variable, geistMono.variable, "h-full antialiased"].join(" ")}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
