import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Header from "@/components/shared/Header/Header";
import ThemeRegistry from "@/components/shared/Theme/ThemeRegistry";
import ScrollButton from "@/components/shared/ScrollButton";
import BackgroundEffects from "@/components/shared/BackgroundEffects";
import ScrollReveal from "@/components/shared/ScrollReveal";
import Footer from "@/components/shared/Footer/Footer";
import { Bounce, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteDescription =
  "Ahad Hossain — Full-Stack Developer building scalable APIs, SaaS products and marketplaces with React, Next.js, Node.js and TypeScript.";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://ahad-hossain.netlify.app"
  ),
  title: "Ahad Hossain — Full-Stack Developer",
  description: siteDescription,
  keywords: [
    "Ahad Hossain",
    "Full-Stack Developer",
    "React",
    "Next.js",
    "Node.js",
    "TypeScript",
    "MERN Stack",
    "Bangladesh",
  ],
  authors: [{ name: "Ahad Hossain", url: "https://github.com/ahadverse" }],
  creator: "Ahad Hossain",
  openGraph: {
    type: "website",
    locale: "en_US",
    title: "Ahad Hossain — Full-Stack Developer",
    description: siteDescription,
    siteName: "Ahad Hossain",
    images: [{ url: "/portfolio-cover.png", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Ahad Hossain — Full-Stack Developer",
    description: siteDescription,
    images: ["/portfolio-cover.png"],
  },
};

// Runs before first paint, so the correct theme class is already on <html>
// by the time anything renders. Without this the page paints light and only
// switches to dark once React hydrates.
const themeInitScript = `
(function () {
  try {
    var stored = localStorage.getItem("theme");
    var theme =
      stored ||
      (window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light");
    document.documentElement.classList.add(theme);
  } catch (e) {
    document.documentElement.classList.add("light");
  }
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang='en' suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <ThemeRegistry>
          <BackgroundEffects />
          <Header />
          {children}
          <Footer />
          <ScrollReveal />
          <ScrollButton />
          <ToastContainer
            position='bottom-right'
            autoClose={5000}
            hideProgressBar={false}
            newestOnTop={false}
            closeOnClick={false}
            rtl={false}
            pauseOnFocusLoss
            draggable
            pauseOnHover
            theme='light'
            transition={Bounce}
          />
        </ThemeRegistry>
      </body>
    </html>
  );
}
