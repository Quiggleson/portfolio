import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores(["app/lib/content/notes.generated.ts", ".next/**", ".open-next/**", "out/**", "build/**", "next-env.d.ts", "cloudflare-env.d.ts"]),
]);
