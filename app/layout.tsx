import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "primz.store — Les bons plans prennent de la valeur",
  description: "Trouvez vos offres de parrainage, estimez vos gains et suivez votre plan sur primz.store.",
  icons: {
    icon: "/primz-mark.svg",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${geistSans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <div className="holiday-banner" role="note">
          <span className="holiday-banner-ornament" aria-hidden="true">❄</span>
          <span>Joyeuses fêtes — les bons plans sont sous le sapin</span>
          <span className="holiday-banner-ornament" aria-hidden="true">✦</span>
        </div>
        <div className="holiday-snowfall" aria-hidden="true">
          <span className="holiday-snowflake">❄</span>
          <span className="holiday-snowflake">❄</span>
          <span className="holiday-snowflake">❄</span>
          <span className="holiday-snowflake">❄</span>
          <span className="holiday-snowflake">❄</span>
          <span className="holiday-snowflake">❄</span>
          <span className="holiday-snowflake">❄</span>
          <span className="holiday-snowflake">❄</span>
        </div>
        {children}
      </body>
    </html>
  );
}
