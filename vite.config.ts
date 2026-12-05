import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { validationPlugin } from "./server/validationPlugin";
export default defineConfig({ plugins: [react(), validationPlugin()] });
