import type { NextConfig } from "next";

// NEXT_PUBLIC_* values are frozen into the browser bundle at build time.
// Do not ship a production deployment with enquiry measurement silently disabled.
if (process.env.VERCEL_ENV === "production" && !/^G-[A-Z0-9]+$/.test(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "")) {
  throw new Error("Production analytics requires NEXT_PUBLIC_GA_MEASUREMENT_ID. Set the confirmed GA4 web-stream ID in Vercel's Production environment, then rebuild.");
}

function configuredSupabaseHostname() {
  try {
    return process.env.NEXT_PUBLIC_SUPABASE_URL
      ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
      : null;
  } catch {
    return null;
  }
}

const supabaseHostname = configuredSupabaseHostname();

const nextConfig: NextConfig = {
  deploymentId: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 32),
  poweredByHeader: false,
  serverExternalPackages: ["pdf-parse", "@napi-rs/canvas"],
  images: {
    // Serve originals directly while Vercel image optimization is payment-blocked.
    unoptimized: true,
    qualities: [75, 90],
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      {
        protocol: "https",
        hostname: "firebasestorage.googleapis.com",
        pathname: "/v0/b/marsos-82cb1.appspot.com/o/**"
      },
      ...(supabaseHostname ? [{ protocol: "https" as const, hostname: supabaseHostname }] : [])
    ]
  },
  async redirects() {
    return [
      // Existing external links still point to these pre-rebuild article URLs.
      ...[
        "rental-yields-dubai-marina-vs-downtown",
        "dubai-property-management-fees-overpaying",
        "dubai-subletting-legal-process",
        "rera-compliant-late-rent-recovery-guide-dubai"
      ].map((slug) => ({
        source: `/${slug}`,
        destination: `https://www.cordovaproperty.com/blog/${slug}`,
        permanent: true
      })),
      {
        source: "/:path*",
        has: [{ type: "host", value: "cordovaproperty.com" }],
        destination: "https://www.cordovaproperty.com/:path*",
        permanent: true
      },
      { source: "/blog-old", destination: "/blog", permanent: true },
      { source: "/blog-list", destination: "/blog", permanent: true },
      {
        source: "/blog/test",
        destination: "/blog/how-efficient-property-operations-increase-asset-value-in-dubai",
        permanent: true
      },
      {
        source: "/blog/planning-year-end-maintenance-before-vendor-demand-increases-861013",
        destination: "/blog/planning-year-end-maintenance-before-vendor-demand-increases-291805",
        permanent: true
      }
    ];
  },
  async headers() {
    return [
      {
        source: "/admin/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }]
      },
      {
        source: "/auth/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }]
      },
      {
        source: "/:path*",
        headers: [
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }
        ]
      }
    ];
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "32mb"
    }
  }
};

export default nextConfig;
