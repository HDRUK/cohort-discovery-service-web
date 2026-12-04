import createMDX from "@next/mdx";
import type { NextConfig } from "next";
import path from "path";
import { routes } from "./src/config/routes";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  logging: {
    fetches: {
      fullUrl: true,
    },
  },
  experimental: {
    agentUpgrade: "security",
    authInterrupts: true,
    useTypeScriptCli: false,
  },
  typescript: {
    ignoreBuildErrors: process.env.CYPRESS === "true",
  },
  transpilePackages: ["@faker-js/faker"],
  outputFileTracingRoot: path.join(__dirname, "../"),
  // Boundary GeoJSON lives outside `public/`; ensure it ships with the
  // standalone build so the route handler can stream it at runtime.
  outputFileTracingIncludes: {
    "/api/location/boundaries/[region]": ["./boundaries/**"],
  },
  async redirects() {
    return [
      {
        source: routes.home,
        destination: routes.dashboardNewQuery(),
        permanent: false,
      },
      {
        source: routes.dashboard,
        destination: routes.dashboardNewQuery(),
        permanent: false,
      },
      {
        source: routes.admin,
        destination: routes.adminWorkgroups,
        permanent: false,
      },
      {
        source: routes.help(),
        destination: routes.help("overview"),
        permanent: false,
      },
      {
        source: routes.teamHome(":custodianPid"),
        destination: routes.teamHosts(":custodianPid"),
        permanent: false,
      },
    ];
  },
  async headers() {
    if (process.env.NODE_ENV === "production") {
      return [
        {
          source: "/(.*)",
          headers: [
            {
              key: "Strict-Transport-Security",
              value: "max-age=31536000; includeSubDomains; preload",
            },
          ],
        },
      ];
    } else {
      return [];
    }
  },
};

const withMDX = createMDX({
  extension: /\.(md|mdx)$/,
  options: {},
  // Add markdown plugins here, as desired
});

export default withMDX(nextConfig);
