import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// GitHub Pagesのリポジトリ配下（/<repo>/）でも開けるよう相対パスにする。
export default defineConfig({
  base: "./",
  plugins: [react()],
});
