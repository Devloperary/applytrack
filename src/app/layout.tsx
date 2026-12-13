import type { Metadata } from "next";
import { Schibsted_Grotesk, Geist_Mono } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import LayoutWrapper from "@/components/ui/layout-wrapper";
import { MotionProvider } from "@/components/motion-provider";

const appSans = Schibsted_Grotesk({
  variable: "--font-app-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ApplyTrack",
  description: "Track your job and internship applications",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <ClerkProvider>
      <html lang="en" suppressHydrationWarning>
        <body
          className={`${appSans.variable} ${geistMono.variable} min-h-screen bg-background font-sans text-foreground antialiased`}
        >
          <MotionProvider>
            <LayoutWrapper>{children}</LayoutWrapper>
          </MotionProvider>
          <Toaster richColors position="bottom-right" />
        </body>
      </html>
    </ClerkProvider>
  );
}
