import type { Metadata } from "next";
import { Roboto, Poppins } from "next/font/google";
import { Providers } from "@/components/layout/providers";
import "./globals.css";

const roboto = Roboto({
  variable: "--font-roboto",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: "PaperTalk - Chat With Your Documents",
  description:
    "Upload documents and chat with them using AI. Get answers with citations.",
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: "/icon.svg",
    apple: "/icon.svg",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${roboto.variable} ${poppins.variable} h-full`}
      suppressHydrationWarning
    >
      <body className="min-h-full bg-[var(--app-background)] text-[var(--app-foreground)] antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
