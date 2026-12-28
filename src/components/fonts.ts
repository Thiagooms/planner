import { Hanken_Grotesk, Noto_Serif_Display } from "next/font/google";

const display = Noto_Serif_Display({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-display",
  fallback: ["Didot", "Georgia", "serif"],
});

const body = Hanken_Grotesk({
  subsets: ["latin"],
  variable: "--font-body",
  fallback: ["Segoe UI", "system-ui", "sans-serif"],
});

export const fontVariables = `${display.variable} ${body.variable}`;
