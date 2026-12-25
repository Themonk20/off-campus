import "./globals.css";

export const metadata = { title: "off campus." };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-paper font-workspace text-charcoal">{children}</body>
    </html>
  );
}
