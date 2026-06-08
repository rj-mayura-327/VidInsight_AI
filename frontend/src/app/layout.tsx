import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VidInsight AI - YouTube Video Summarizer & Chatbot",
  description: "Understand any YouTube video in seconds. Get AI-powered summaries, key insights, timestamped chapters, and chat directly with the video content using RAG.",
  keywords: ["youtube summarizer", "video summary", "rag chatbot", "ai insights", "transcript extractor"],
  openGraph: {
    title: "VidInsight AI",
    description: "Understand any YouTube video in seconds with AI summaries and chat.",
    type: "website",
  }
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap" rel="stylesheet" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var theme = localStorage.getItem('theme') || 'dark';
                  if (theme === 'dark') {
                    document.documentElement.classList.add('dark');
                  } else {
                    document.documentElement.classList.remove('dark');
                  }
                } catch (e) {}
              })()
            `,
          }}
        />
      </head>
      <body className="antialiased min-h-screen">
        {children}
      </body>
    </html>
  );
}
