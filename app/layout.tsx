// @featuretrace:marketing-site — Root metadata: base URL, description, Open Graph and Twitter cards (WEB-7).
// @featuretrace:theme-mode — Boot script paints the saved theme on <html> before hydration (no flash).
// Layer: frontend
// Data flow: localStorage.themeMode → <html class=theme-*|dark>
// Related: contexts/ThemeContext.tsx
//          app/globals.css
import type { Metadata } from "next";
import "./globals.css";
import { lexend, inter, atkinson, jetbrains } from "./fonts";
import { Providers } from "@/components/Providers";
import { siteUrl } from "@/lib/marketing/site";

const DESCRIPTION =
  "Small-group English and Maths tutoring, Foundation to Year 10. Each child works on their own lesson, the tutor sees when they are stuck, and parents get session reports.";

// WEB-7: base URL for absolute links, and the card shown when a page is shared (app/opengraph-image.tsx).
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: "AetherLearn | Small-group tutoring for children and centres",
  description: DESCRIPTION,
  openGraph: { siteName: "AetherLearn", locale: "en_AU", type: "website", description: DESCRIPTION },
  twitter: { card: "summary_large_image" },
  icons: {
    icon: '/aetherlearn-favicon.ico',
    apple: '/aetherlearn-favicon.png',
    shortcut: '/aetherlearn-favicon.ico',
  },
};

const THEME_BOOT_SCRIPT = `try{var m=localStorage.getItem("themeMode");if(m==="LIGHT"||m==="GRAY"||m==="DARK"){var r=document.documentElement,n=m.toLowerCase();r.classList.add("theme-"+n);if(m==="DARK")r.classList.add("dark");r.style.colorScheme=m==="DARK"?"dark":"light";r.setAttribute("data-theme",n)}}catch(e){}`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en-AU"
      className={`${lexend.variable} ${inter.variable} ${atkinson.variable} ${jetbrains.variable}`}
      suppressHydrationWarning // the theme script below adds classes before React hydrates
    >
      <head>
        {/* Paint in the saved theme before first render; mirrors applyThemeMode in contexts/ThemeContext.tsx. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:px-4 focus:py-2 focus:bg-blue-600 focus:text-white focus:rounded-lg focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2"
        >
          Skip to content
        </a>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
