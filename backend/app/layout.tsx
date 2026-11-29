import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ParcelHub Admin",
  description: "ParcelHub Hub Operations & Administration",
  icons: {
    icon: "/parcelhub-logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Google+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full bg-[#f7f9fc] text-[#0f172a]">{children}</body>
    </html>
  );
}
