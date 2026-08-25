import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"

const tauriDevHost = process.env.TAURI_DEV_HOST

export default defineConfig({
  root: "renderer",
  plugins: [react()],
  clearScreen: false,
  envPrefix: ["VITE_", "TAURI_ENV_*"],
  base: "./",
  server: {
    port: 5173,
    strictPort: true,
    host: tauriDevHost ?? false,
    hmr: tauriDevHost
      ? { protocol: "ws", host: tauriDevHost, port: 1421 }
      : undefined,
    watch: { ignored: ["**/src-tauri/**"] },
  },
  build: {
    outDir: "../dist/renderer",
    emptyOutDir: true,
    target: "chrome105",
  },
})
