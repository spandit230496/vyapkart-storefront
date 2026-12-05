import type { Metadata } from "next";
import "./globals.css";
import { CartProvider } from "@/lib/cart-context";
import { WishlistProvider } from "@/lib/wishlist-context";
import { StorefrontBrandProvider } from "@/lib/storefront-brand";
import DynamicFavicon from "@/components/DynamicFavicon";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import BottomNav from "@/components/BottomNav";
import FrontendErrorLogger from "@/components/FrontendErrorLogger";

export const metadata: Metadata = {
  title: {
    default: "Vyapkart — Online Shopping",
    template: "%s | Vyapkart",
  },
  description: "India's multi-vendor marketplace. Buy from trusted sellers with doorstep delivery.",
  icons: {
    icon: "/vyapkart-favicon.png",
    shortcut: "/vyapkart-favicon.png",
    apple: "/vyapkart-icon.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-white text-gray-900 pb-14 md:pb-0">
        <FrontendErrorLogger />
        <StorefrontBrandProvider>
          <CartProvider>
            <WishlistProvider>
              <DynamicFavicon />
              <Header />
              <main className="flex-1">{children}</main>
              <Footer />
              <BottomNav />
            </WishlistProvider>
          </CartProvider>
        </StorefrontBrandProvider>
      </body>
    </html>
  );
}
