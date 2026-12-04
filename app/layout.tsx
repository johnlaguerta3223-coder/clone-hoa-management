import type { Metadata, Viewport } from "next"
import { Geist, Geist_Mono } from "next/font/google"

import "@/lib/legacy-polyfills"
import "./globals.css"
import { ThemeProvider } from "@/components/layout/theme-provider"
import { PwaInstallManager } from "@/components/pwa/pwa-install-manager"
import { cn } from "@/lib/utils"

const geist = Geist({ subsets: ["latin"], variable: "--font-sans" })

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

export const viewport: Viewport = {
  themeColor: "#1F8A7A",
  width: "device-width",
  initialScale: 1,
}

export const metadata: Metadata = {
  applicationName: "Web-Based Transaction Terminal System — UHVHAI",
  title: {
    default: "Web-Based Transaction Terminal System — UHVHAI",
    template: "%s | Web-Based Transaction Terminal System — UHVHAI",
  },
  description:
    "Web-Based Transaction Terminal System for United Hillcrest Village Homeowners Association, Inc. (UHVHAI)",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      {
        url: "/icons/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "UHVHAI HOA",
  },
  formatDetection: {
    telephone: false,
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "antialiased",
        fontMono.variable,
        "font-sans",
        geist.variable
      )}
    >
      <body>
        <ThemeProvider>
          {children}
          <PwaInstallManager />
        </ThemeProvider>
      </body>
    </html>
  )
}
