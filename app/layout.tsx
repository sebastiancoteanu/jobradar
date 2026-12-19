import "@fontsource-variable/inter/index.css";
import "./globals.css";
export const metadata = {
  icons: { apple: "/radar-180.png", icon: "/radar-192.png" },
  title: "JobRadar · Descoperă",
  description: "Prototip pentru căutarea de roluri remote",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ro">
      <body>{children}</body>
    </html>
  );
}
