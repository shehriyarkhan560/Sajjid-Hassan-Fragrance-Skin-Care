import type { Metadata } from "next";
import "./globals.css";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { FloatingWhatsApp } from "@/components/layout/FloatingWhatsApp";
import { CartProvider } from "@/context/CartContext";
import { WishlistProvider } from "@/context/WishlistContext";
import { AuthProvider } from "@/context/AuthContext";

export const metadata: Metadata = {
  metadataBase: new URL("https://sajidhassan.pk"),
  title: "SAJID HASSAN – FRAGRANCE & SKIN CARE | Luxury in Every Drop",
  description:
    "Official website of Sajid Hassan Fragrance & Skin Care. Located at Shop #139, 1st Floor, Ocean Mall, Clifton, Karachi. Explore luxury French perfumes, Arabic attars, royal bakhoor, scented candles, and custom fragrances.",
  keywords: [
    "Sajid Hassan",
    "Fragrance & Skin Care",
    "Ocean Mall Karachi",
    "Perfumes Karachi",
    "French Perfumes Pakistan",
    "Arabic Attar",
    "Bakhoor Burners",
    "Custom Perfume Builder",
    "Luxury Scents Karachi",
  ],
  openGraph: {
    title: "SAJID HASSAN – FRAGRANCE & SKIN CARE",
    description: "Luxury Fragrances, Royal Bakhoor, and Bespoke Perfumery at Ocean Mall, Clifton, Karachi.",
    url: "https://sajidhassan.pk",
    siteName: "Sajid Hassan Fragrance & Skin Care",
    images: [
      {
        url: "/images/brand/store-entrance.jpg",
        width: 1200,
        height: 630,
        alt: "Sajid Hassan Fragrance & Skin Care Storefront at Ocean Mall",
      },
    ],
    locale: "en_PK",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-brand-ivory text-brand-black selection:bg-brand-gold selection:text-brand-black">
        <AuthProvider>
          <WishlistProvider>
            <CartProvider>
              <Header />
              <main className="flex-grow min-w-0 w-full overflow-x-clip">{children}</main>
              <Footer />
              <CartDrawer />
              <FloatingWhatsApp />
            </CartProvider>
          </WishlistProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
