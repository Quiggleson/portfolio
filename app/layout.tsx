import type { Metadata } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";
import TopNav from "./topnav";
import { themeInitScript } from "./theme/themes";

const nunito = Nunito({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "Robert Quigley",
  description: "Projects, work, and side quests of Robert Quigley.",
  // The dev site (dev.quiggleson.com) stays out of search results.
  ...(process.env.NEXT_PUBLIC_SITE_ENV === 'dev' && { robots: { index: false, follow: false } }),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // data-theme is set before paint by themeInitScript, so React's value may differ on the client.
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className={nunito.className + ' flex flex-col h-screen max-h-screen overflow-hidden'}>
        <TopNav />
        <div id="scroll-root" className="animate-fadeInBottom size-full overflow-y-auto overflow-x-hidden [scrollbar-gutter:stable]">
          {children}
        </div>
      </body>
    </html>
  );
}
