/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

/** Task 095: deploy (build) date in Prague, YYYY-MM-DD; set in vite.config.ts */
declare const __BUILD_DATE__: string

/** Task 105: public Supabase settings given at build time (deploy-app.yml, daily.yml) */
interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string
}
