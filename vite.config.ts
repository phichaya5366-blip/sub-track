import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { TanStackRouterVite } from "@tanstack/router-plugin/vite";
import tailwindcss from "@tailwindcss/vite";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig(async ({ command, mode }): Promise<any> => {
  const loadedEnv = loadEnv(mode, process.cwd(), "VITE_");
  const envDefine: Record<string, string> = {};
  for (const [key, value] of Object.entries(loadedEnv)) {
    envDefine[`import.meta.env.${key}`] = JSON.stringify(value);
  }

  const isSpa = process.env.VITE_SPA === "true";

  const plugins = [tailwindcss(), tsconfigPaths({ projects: ["./tsconfig.json"] })] as any;

  if (isSpa) {
    plugins.push(
      TanStackRouterVite({
        routesDirectory: "frontend/routes",
        generatedRouteTree: "frontend/routeTree.gen.ts",
      }),
      react(),
    );
  } else {
    plugins.push(
      tanstackStart({
        srcDirectory: "frontend",
        importProtection: {
          behavior: "error",
          client: {
            files: ["**/server/**"],
            specifiers: ["server-only"],
          },
        },
        server: { entry: "backend/server.ts" },
      }),
      react(),
    );

    if (command === "build") {
      try {
        const { nitro } = await import("nitro/vite");
        plugins.push(
          nitro({
            preset: process.env.VERCEL ? "vercel" : "node-server",
            noExternals: true,
          }),
        );
      } catch (e) {
        console.warn("Nitro plugin not found, skipping");
      }
    }
  }

  return {
    publicDir: "frontend/public",
    define: envDefine,
    css: { transformer: "lightningcss" },
    resolve: {
      alias: {
        "@/components": `${process.cwd()}/frontend/components`,
        "@/routes": `${process.cwd()}/frontend/routes`,
        "@/hooks": `${process.cwd()}/frontend/hooks`,
        "@/styles": `${process.cwd()}/frontend/styles`,
        "@/lib": `${process.cwd()}/frontend/lib`,
        "@/integrations": `${process.cwd()}/backend/integrations`,
        "@/start": `${process.cwd()}/frontend/start.ts`,
        "@/router": `${process.cwd()}/frontend/router.tsx`,
        "@/routeTree.gen": `${process.cwd()}/frontend/routeTree.gen.ts`,
        "@/server": `${process.cwd()}/backend/server.ts`,
        "@": `${process.cwd()}`,
      },
      dedupe: [
        "react",
        "react-dom",
        "react/jsx-runtime",
        "react/jsx-dev-runtime",
        "@tanstack/react-query",
        "@tanstack/query-core",
      ],
    },
    optimizeDeps: {
      include: [
        "react",
        "react-dom",
        "react-dom/client",
        "react/jsx-runtime",
        "react/jsx-dev-runtime",
      ],
      ignoreOutdatedRequests: true,
    },
    server: {
      host: "::",
      port: 8080,
    },
    plugins,
  };
});
