import { fileURLToPath } from "node:url";
import tailwind from "@tailwindcss/vite";
export default {
  plugins: [tailwind()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
    proxy: {
      "/api/": "http://127.0.0.1:8000",
      "/admin": "http://127.0.0.1:8000",
      "/static/": "http://127.0.0.1:8000",
    },
  },
};
