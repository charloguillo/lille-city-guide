import type { Metadata, Viewport } from "next"
import { Inter, Plus_Jakarta_Sans } from "next/font/google"

import "./globals.css"
import { Providers } from "@/components/providers"
import { places } from "@/lib/places"

// Inter with its optical-size axis (Fluid animates weight with opsz).
const inter = Inter({
  subsets: ["latin"],
  axes: ["opsz"],
  variable: "--font-sans",
})
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-heading",
})

const count = places.filter((p) => p.category !== "hotel").length
const shareTitle = "Lille, notre city guide"
const shareText = `${count} adresses qu'on aime : cafés, estaminets, fripes, musées, balades.`
// Share card (WhatsApp, iMessage...). Rebuild it with: node scripts/make-og.mjs
const shareImage = {
  url: "/og.jpg",
  width: 1200,
  height: 630,
  alt: "Carte de Lille avec nos adresses",
}

export const metadata: Metadata = {
  metadataBase: new URL("https://lille-city-guide.vercel.app"),
  title: "Lille",
  description: shareText,
  openGraph: {
    type: "website",
    locale: "fr_FR",
    url: "/",
    siteName: "Lille",
    title: shareTitle,
    description: shareText,
    images: [shareImage],
  },
  twitter: {
    card: "summary_large_image",
    title: shareTitle,
    description: shareText,
    images: [shareImage.url],
  },
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Lille", statusBarStyle: "default" },
  icons: { icon: "/icon-192.png", apple: "/apple-touch-icon.png" },
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#fafaf9",
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="fr"
      suppressHydrationWarning
      className={`${inter.variable} ${jakarta.variable} font-sans antialiased`}
      style={{ "--fluid-accent": "#0c0a09" } as React.CSSProperties}
    >
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
