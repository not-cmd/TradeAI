import type { Metadata } from "next";
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";

export const metadata: Metadata = {
  title: "TradeAI — Intelligent Day Trading Assistant | Indian Markets",
  description: "AI-powered day trading assistant for NSE/BSE Indian stock markets. Real-time analysis, predictive signals, risk management, and actionable insights.",
  keywords: "trading, stocks, NSE, BSE, AI, day trading, Indian stock market, NIFTY, SENSEX",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <div className="app-layout">
          <Sidebar />
          <main className="app-main">
            <Header />
            <div className="app-content">
              {children}
            </div>
          </main>
        </div>
      </body>
    </html>
  );
}
