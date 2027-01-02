import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import { AuthProvider } from "@/lib/auth/provider";
import { PreviewHostBridge } from "@/components/preview-host-bridge";
import appCss from "../styles.css?url";

import { APP_NAME } from "@/game/brand";
import { TITLE_BOOT_SCRIPT } from "@/game/menu-boot";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: APP_NAME },
      { name: "theme-color", content: "#070b14" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-title", content: "Dribble" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { name: "format-detection", content: "telephone=no" },
      { name: "description", content: "College basketball dynasty sim. 365 teams, recruiting, schedules, the NCAA Tournament, NIT, and CBI." },
      { property: "og:url", content: "https://playdribble.app/" },
      { property: "og:title", content: APP_NAME },
      { property: "og:image", content: "https://playdribble.app/og.jpg" },
    ],
    links: [
      { rel: "canonical", href: "https://playdribble.app/" },
      { rel: "icon", href: "/favicon.ico", sizes: "16x16" },
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "stylesheet", href: appCss },
      { rel: "manifest", href: "/__grok/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/__grok/icon-180.png" },
    ],
  }),
  component: () => (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="vibegamer-verification" content="vg-4i9i-22e1be513057525051a0" />
        <meta name="postmygame-verification" content="postmygame-dc64e2959379a081e5f897d9eaf5211defc1" />
        <HeadContent />
      </head>
      <body>
        <script dangerouslySetInnerHTML={{ __html: TITLE_BOOT_SCRIPT + ";window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();window.__bip=e})" }} />
        <PreviewHostBridge />
        <AuthProvider>
          <Outlet />
        </AuthProvider>
        <Scripts />
        <script
          type="module"
          src="https://static.cloudflareinsights.com/beacon.min.js"
          data-cf-beacon='{"token": "5a5a3bc1aa394e609d8eab35a526121c"}'
        />
      </body>
    </html>
  ),
});
