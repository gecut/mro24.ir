import type { Metadata, Viewport } from "next";
import { Vazirmatn } from "next/font/google";
import { QueryProvider } from "@/components/providers/QueryProvider";
import { StoreProvider } from "@/components/providers/StoreProvider";
import "./globals.css";

// The archive has no Peyda files: their licence does not allow it. Vazirmatn stands in, so letters are a little wider or
// narrower than in the demo that the owner approved.
const peyda = Vazirmatn({ display: "swap", subsets: ["arabic", "latin"], variable: "--font-peyda" });

export const metadata: Metadata = {
  title: "مستر اُ | فروشگاه اینترنتی هایپرمارکتی",
  description:
    "فروشگاه اینترنتی هایپرمارکتی مستر اُ — خرید آنلاین میوه، لبنیات، پروتئین و مایحتاج روزانه",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fa"
      dir="rtl"
      className={`light ${peyda.variable} antialiased`}
      data-theme="light"
      data-scrollbar="none"
    >
      <body className="min-h-screen bg-background font-sans text-foreground">
        <QueryProvider>
          <StoreProvider>{children}</StoreProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
