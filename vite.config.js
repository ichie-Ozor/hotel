import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      // Use our own notification card in place of react-hot-toast.
      "react-hot-toast": path.resolve(dirname, "src/utils/notification.jsx"),
    },
  },
  // esbuild: {
  //   loader: "jsx",
  //   include: /src\/.*\.js$/,
  // },
});
