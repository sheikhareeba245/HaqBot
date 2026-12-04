import "./globals.css";

export const metadata = {
  title: "HaqBot - Know your rights",
  description: "AI legal rights assistant for women in Pakistan.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
