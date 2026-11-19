import { Geist, Geist_Mono } from "next/font/google"

import "@/lib/legacy-polyfills"
import "./globals.css"
import { ThemeProvider } from "@/components/layout/theme-provider"
import { cn } from "@/lib/utils";
import { Metadata } from "next/dist/lib/metadata/types/metadata-interface";

const geist = Geist({subsets:['latin'],variable:'--font-sans'})

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

export const metadata: Metadata = {
  applicationName: "UHVHAI HOA Management System",
  title: {
    default: "UHVHAI HOA Management System",
    template: "%s | UHVHAI HOA Management System",
  },
  description: "UHVHAI HOA Management System",
 
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "UHVHAI HOA Management System",
  },
  formatDetection: {
    telephone: false,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn("antialiased", fontMono.variable, "font-sans", geist.variable)}
    >
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  )
}
