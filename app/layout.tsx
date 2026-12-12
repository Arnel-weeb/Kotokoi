import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FFFFFF" },
    { media: "(prefers-color-scheme: dark)", color: "#111111" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "KOTOKOI | Planificador Diario",
  description:
    "Planifica con claridad y agilidad tus actividades del día: casa, trabajo, estudio, vida personal y proyectos.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "KOTOKOI",
  },
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
};

// Default to the warm organic cream light theme matching the reference design,
// unless the user explicitly selected dark mode.
const themeInitScript = `
(function(){
  try {
    var stored = localStorage.getItem('kairo_theme_v2');
    if (stored === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="font-sans antialiased bg-[#FAFAFA] dark:bg-[#111111] text-[#111111] dark:text-[#FFFFFF] selection:bg-[#F97316] selection:text-white">
        {children}
      </body>
    </html>
  );
}
