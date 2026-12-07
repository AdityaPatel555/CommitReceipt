/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_APP_WATERMARK_DOMAIN?: string;
  readonly VITE_MAKER_NAME?: string;
  readonly VITE_MAKER_X_HANDLE?: string;
  readonly VITE_PORTFOLIO_URL?: string;
  readonly VITE_GITHUB_REPO_URL?: string;
  readonly VITE_LABS_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
