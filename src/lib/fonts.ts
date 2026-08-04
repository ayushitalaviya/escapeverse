import { Sora, IBM_Plex_Mono } from "next/font/google";

// Shared by the cinematic homepage and campaign-hub designs, both ported
// from the same Claude Design project — one font load, not one per file.
export const sora = Sora({ subsets: ["latin"], weight: ["200", "400", "600", "800"], variable: "--font-sora" });
export const plexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex-mono" });
