import { createApp } from "./app.js";
import { loadEnv } from "./config/env.js";

const appEnv = loadEnv();
const app = createApp({ env: appEnv });

app.listen(appEnv.PORT, () => {
  const authMode = appEnv.GITHUB_TOKEN
    ? "authenticated (5,000 req/hr)"
    : "unauthenticated-fallback (60 req/hr)";
  console.info(
    JSON.stringify({
      event: "server_started",
      port: appEnv.PORT,
      nodeEnv: appEnv.NODE_ENV,
      githubAuthMode: authMode,
    })
  );
});
