import type { Metadata, Viewport } from "next";
import { CartDrawer } from "@/components/cart-drawer";
import { ShoppingAssistant } from "@/components/chat";
import { Header } from "@/components/header";
import { LocationPicker } from "@/components/location-picker";
import { Providers } from "@/components/providers";
import { aiEnabled } from "@/lib/ai/model";
import { getLocation } from "@/lib/catalog";
import { APP_NAME, APP_TAGLINE } from "@/lib/config";
import { currentUser } from "@/lib/supabase/server";
import { isDemoMode } from "@/lib/demo-mode";
import "./globals.css";

export const metadata: Metadata = {
  title: `${APP_NAME} — ${APP_TAGLINE}`,
  description: "Groceries and essentials delivered in minutes, with an AI shopping assistant.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0f9d76" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [location, user] = await Promise.all([getLocation(), currentUser().catch(() => null)]);
  return (
    <html lang="en">
      <body className="min-h-screen font-sans antialiased">
        <Providers initialLocation={location} aiEnabled={!isDemoMode() && aiEnabled()} userEmail={user?.email ?? null} demoMode={isDemoMode()}>
          <Header />
          {isDemoMode() && <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs text-amber-900">Local demo · Browse and place simulated orders without an account.</div>}
          <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
          <footer className="mx-auto max-w-7xl px-4 pb-24 pt-10 text-xs text-zinc-500">
            {APP_NAME} is a personal learning project. Prices, stores and deliveries are simulated.
          </footer>
          <CartDrawer />
          <LocationPicker />
          <ShoppingAssistant />
        </Providers>
      </body>
    </html>
  );
}
