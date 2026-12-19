import { preferredTheme } from "../lib/theme";
import "@fontsource-variable/inter/index.css";
import "./globals.css";
export const metadata = {
  icons: { apple: "/radar-180.png", icon: "/radar-192.png" },
  title: "JobRadar · Explore",
  description: "Find remote jobs and save the ones you like.",
};
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-theme={await preferredTheme()}>
      <body>{children}</body>
    </html>
  );
}
