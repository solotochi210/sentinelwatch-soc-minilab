import type { Metadata } from "next";
import { Shell } from "@/components/shell";
import { getSnapshot } from "@/lib/store";
import "./globals.css";

export const metadata: Metadata = {
  title: "SentinelWatch · SOC Mini-Lab",
  description:
    "Detection-and-response console for a home-lab SOC: alerts, incidents, and an investigation timeline.",
};

export const dynamic = "force-dynamic";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement {
  const snap = getSnapshot();
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans antialiased">
        <Shell
          mode={snap.mode}
          counts={{
            alerts: snap.alerts.length,
            incidents: snap.incidents.filter(
              (i) => i.status === "open" || i.status === "investigating",
            ).length,
          }}
        >
          {children}
        </Shell>
      </body>
    </html>
  );
}
