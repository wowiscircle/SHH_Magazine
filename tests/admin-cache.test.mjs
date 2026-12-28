import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const source = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("the admin layout prevents static caching of the login page and protected pages", async () => {
  const layout = await source("app/admin/layout.tsx");
  assert.match(layout, /export const dynamic = "force-dynamic"/);
  assert.match(layout, /return children/);
});

test("every admin middleware response disables browser and CDN caching", async () => {
  const middleware = await source("middleware.ts");

  assert.match(middleware, /response\.headers\.set\("Cache-Control", "private, no-store, max-age=0, must-revalidate"\)/);
  assert.match(middleware, /response\.headers\.set\("CDN-Cache-Control", "no-store"\)/);
  assert.match(middleware, /response\.headers\.set\("Vercel-CDN-Cache-Control", "no-store"\)/);
  assert.match(middleware, /if \(!config\)\s*\{\s*return preventAdminCaching\(new NextResponse\([^\n]*status: 503/);
  assert.match(middleware, /if \(path === "\/admin\/login" \|\| path === "\/api\/admin\/session"\) return preventAdminCaching\(response\)/);
  assert.match(middleware, /if \(data\.user\?\.app_metadata\.role === "admin"\) return preventAdminCaching\(response\)/);
  assert.match(middleware, /return preventAdminCaching\(NextResponse\.json\([^\n]*status: 401/);
  assert.match(middleware, /return preventAdminCaching\(NextResponse\.redirect\(login\)\)/);
  assert.match(middleware, /matcher: \["\/admin\/:path\*", "\/api\/admin\/:path\*"\]/);
});

test("admin GET APIs remain dynamic through server-side cookie authentication", async () => {
  const auth = await source("lib/admin-auth.ts");
  const supabase = await source("lib/supabase/server.ts");
  assert.match(auth, /createUserSupabaseClient\(\)/);
  assert.match(supabase, /const cookieStore = cookies\(\)/);

  for (const path of [
    "analytics/route.ts",
    "catalog/route.ts",
    "issues/route.ts",
    "qr-routes/route.ts",
    "qr-routes/[qrId]/image/route.ts",
  ]) {
    const route = await source(`app/api/admin/${path}`);
    assert.match(route, /export async function GET/);
    assert.match(route, /await requireAdmin\(\)/);
  }
});
