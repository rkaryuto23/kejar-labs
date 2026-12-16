import "@kejar-pixels/tokens/fonts.css";
import "@kejar-pixels/tokens/tokens.css";
import "@kejar-pixels/react/styles.css";
import "./site.css";

import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { ThemeToggle } from "../components/theme-toggle";
import { THEME_SCRIPT } from "../components/theme";

export const metadata: Metadata = {
  title: "kejar-lab",
  description: "Spesifikasi produk Kejar: apa yang kita bangun dan mengapa.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <header className="site-top">
          <Link className="site-name" href="/">
            kejar-lab
          </Link>
          <ThemeToggle />
        </header>
        {children}
      </body>
    </html>
  );
}
