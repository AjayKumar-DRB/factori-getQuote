import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { resolve } from "node:path";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    lib: {
      entry: resolve(import.meta.dirname, "src/embed.tsx"),
      name: "FactoriQuoteWidget",
      formats: ["es", "umd"],
      fileName: (format) => `factori-quote-widget.${format}.js`,
    },
    cssCodeSplit: false,
    minify: true,
    rollupOptions: {
      external: ["react", "react-dom"],
      output: {
        globals: {
          react: "React",
          "react-dom": "ReactDOM",
        },
        assetFileNames: (assetInfo) =>
          assetInfo.name?.endsWith(".css")
            ? "factori-quote-widget.css"
            : "[name].[ext]",
      },
    },
  },
});
