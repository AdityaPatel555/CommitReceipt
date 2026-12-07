export const appConfig = {
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/+$/, ""),
  watermarkDomain:
    import.meta.env.VITE_APP_WATERMARK_DOMAIN?.trim() ||
    "commitreceipt.vercel.app",
  makerName: import.meta.env.VITE_MAKER_NAME?.trim() || "Aditya",
  makerXHandle: import.meta.env.VITE_MAKER_X_HANDLE?.trim() || "",
  labsUrl: import.meta.env.VITE_LABS_URL?.trim() || "",
} as const;
