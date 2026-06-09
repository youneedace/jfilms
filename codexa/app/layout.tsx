import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Syntro — AI Code Agent for Roblox",
  description: "The first AI coding agent built for Roblox developers. Write Luau scripts, design game systems, and prototype faster than ever.",
  openGraph: {
    title: "Syntro",
    description: "The first AI code agent for Roblox.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Syntro",
    description: "The first AI code agent for Roblox.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
