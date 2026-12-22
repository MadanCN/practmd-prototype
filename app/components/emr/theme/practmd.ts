import { defineTheme } from "@astryxdesign/core/theme";

// From the logo: deep navy ink and teal. The accent is the logo teal darkened until white text on it passes 4.5:1.
export const practmdTheme = defineTheme({
  name: "practmd",
  color: { accent: ["#02767C", "#35C2C4"], neutralStyle: "cool" },
  typography: {
    scale: { base: 14, ratio: 1.2 },
    body: { family: "Instrument Sans Variable", fallbacks: "ui-sans-serif, system-ui, sans-serif" },
    heading: { family: "Instrument Sans Variable", fallbacks: "ui-sans-serif, system-ui, sans-serif" },
  },
  radius: { base: 4, multiplier: 1 },
  tokens: {
    // Neutral surfaces with navy ink: people look at these screens all day, so the brand stays in the accent.
    "--color-accent": ["#02767C", "#35C2C4"],
    "--color-text-primary": ["#0B1D3F", "#E8EEF8"],
    "--color-text-secondary": ["#4B586E", "#A3AFC2"],
    "--color-text-disabled": ["#8A94A6", "#65728A"],
    "--color-icon-primary": ["#0B1D3F", "#E8EEF8"],
    "--color-icon-secondary": ["#5A677D", "#A3AFC2"],
    "--color-background-body": ["#F6F7F9", "#0B111C"],
    "--color-background-surface": ["#FFFFFF", "#121A28"],
    "--color-background-card": ["#FFFFFF", "#121A28"],
    "--color-background-popover": ["#FFFFFF", "#1A2435"],
    "--color-background-muted": ["#0B1D3F0A", "#FFFFFF0F"],
    "--color-border": ["#0B1D3F1A", "#FFFFFF1F"],
    "--color-border-emphasized": ["#A9B2C1", "#4A5872"],
    "--color-border-control": ["#8591A5", "#5C6B87"],
    "--color-track": ["#D5DAE2", "#33415A"],
    "--color-skeleton": ["#E4E8EE", "#202C40"],
    "--color-overlay": ["#0B1D3F66", "#00000099"],
  },
});
