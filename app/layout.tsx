import type { Metadata } from "next";
import "./globals.css";
import { InterviewProvider } from "@/lib/store";

export const metadata: Metadata = {
  title: "hotseat — AI mock interviewer",
  description: "Upload your resume, practise a real voice interview with Pip, and get a scorecard with a fix for every answer.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Archivo:wght@500;600;700;800&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500;700&display=swap"
        />
      </head>
      <body>
        <InterviewProvider>{children}</InterviewProvider>
      </body>
    </html>
  );
}
