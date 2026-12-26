import "@fontsource-variable/inter";
import "./style.css";
import "./design.css";
export const metadata = {
  title: "METAL PROM ERP",
  description: "OOO METAL PROM TASHKENT",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/mark.svg" },
};
export const viewport = { themeColor: "#2563eb" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uz">
      <body>{children}</body>
    </html>
  );
}
