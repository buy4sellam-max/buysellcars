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
  icons: {
    icon: "/bs-icon.jpg?v=3",
    shortcut: "/bs-icon.jpg?v=3",
    apple: "/bs-icon.jpg?v=3",
  },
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
  openGraph: {
    title: "BuySellCars.am — Ավտոմեքենաների առք ու վաճառք Հայաստանում",
    description:
      "Ավտոմեքենաների, էլեկտրամոբիլների, մոտոցիկլետների և ԱՄՆ-ից ներմուծված մեքենաների առք ու վաճառք Հայաստանում:",
    url: "https://www.buysellcars.am",
    siteName: "BuySellCars.am",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "BuySellCars.am",
      },
    ],
    locale: "hy_AM",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "BuySellCars.am — Ավտոմեքենաների առք ու վաճառք Հայաստանում",
    description:
      "Ավտոմեքենաների, էլեկտրամոբիլների, մոտոցիկլետների և ԱՄՆ-ից ներմուծված մեքենաների առք ու վաճառք Հայաստանում:",
    images: ["/og-image.jpg"],
  },
  alternates: {
    canonical: "https://buysellcars.am",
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
      <head>
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3249362613673340"
          crossOrigin="anonymous"
        ></script>
        {/* Yandex Autoplacement 20676469 */}
<script src="https://yandex.ru/ads/system/context.js" async></script>
<script
  data-page-id="20676469"
  src="https://yandex.ru/ads/system/ap-loader.js"
  async
></script>
      </head>
    <body className="min-h-full flex flex-col pb-20 md:pb-0">{children}</body>
```[span_0](start_span)[span_0](end_span)

Դրանից հետո՝
1. **Save** արա երկու ֆայլերն էլ (`Ctrl + S`)՝ `app/layout.tsx`-ն և `app/page.tsx`-ը։
2. Տերմինալում (Terminal) գրիր ու արա `Enter`.
   ```bash
   git add .
   git commit -m "Add mobile bottom nav"
   git push
    </html>
  );
}
