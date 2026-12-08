import Script from "next/script";
import NavBar from "./components/NavBar";
import "./globals.css";

export const metadata = {
  title: "Bill Splitter",
  description: "Split a bill with tax and tip between friends.",
};

// Runs before the page paints so there's no flash of the wrong theme.
// Uses the saved choice if there is one, otherwise the system setting.
const themeScript = `
try {
  var t = localStorage.getItem("theme");
  if (t !== "light" && t !== "dark") {
    t = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  document.documentElement.dataset.theme = t;
} catch (e) {}
`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Script id="theme" strategy="beforeInteractive">
          {themeScript}
        </Script>
        <NavBar />
        {children}
      </body>
    </html>
  );
}
