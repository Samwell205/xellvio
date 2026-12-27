import {
  createFileRoute,
  Outlet,
  redirect,
  Link,
  useRouterState,
  useNavigate,
} from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import { CommandPalette, useCommandPalette } from "@/components/CommandPalette";
import { Bell, Search, Lock } from "lucide-react";
import { getCachedIsAdmin } from "@/lib/auth-cache";
import { provisionCurrentAccount } from "@/lib/provision-account.functions";
import { TosReAcceptModal } from "@/components/TosReAcceptModal";
import { useSession } from "@/hooks/useAccountId";
import { firstAllowedPath, isOwnerOnlyPath, requiredPermissionFor } from "@/lib/route-permissions";
import { PERMISSION_LABELS } from "@/lib/team-permissions";
import { RouteFallback, skeletonFor } from "@/components/RouteFallback";
import { AnnouncementBanner } from "@/components/lifecycle/AnnouncementBanner";
import { ContextualTip } from "@/components/lifecycle/ContextualTip";
import { CONTEXTUAL_TIPS } from "@/lib/lifecycle/taxonomy";
import { AccountBlocked } from "@/components/AccountBlocked";
import { NumberFeeBanner } from "@/components/NumberFeeBanner";

export const Route = createFileRoute("/_authenticated/app")({
  beforeLoad: async () => {
    // Admins use a dedicated admin console and don't have tenant SMS/campaign UI.
    // Cached for the session so this RPC isn't repeated on every navigation.
    if (await getCachedIsAdmin()) throw redirect({ to: "/admin" });
  },
  pendingComponent: RouteFallback,
  component: AppShell,
});

/**
 * Blocks teammates from opening areas the workspace owner did not grant them,
 * even by typing the URL directly. Owners are never restricted.
 */
function PermissionGuard({ children }: { children: React.ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const { data: session, isLoading } = useSession();

  const needed = requiredPermissionFor(pathname);
  const ownerOnly = isOwnerOnlyPath(pathname);
  const allowed =
    !session ||
    session.isOwner ||
    (!ownerOnly && (!needed || session.permissions[needed] === true));

  useEffect(() => {
    if (!session || allowed) return;
    const target = firstAllowedPath(session.permissions);
    if (target !== pathname) navigate({ to: target, replace: true });
  }, [session, allowed, pathname, navigate]);

  useEffect(() => {
    if (session?.isOwner && !(session as any).profileComplete && pathname !== "/app/onboarding") {
      navigate({ to: "/app/onboarding", replace: true });
    }
  }, [session, pathname, navigate]);

  // Don't render page content until permissions are known (avoids a flash of
  // restricted pages on refresh).
  if (isLoading || !session) {
    return skeletonFor(pathname);
  }

  // Owners must finish their business profile before reaching the dashboard.
  if (session.isOwner && !(session as any).profileComplete && pathname !== "/app/onboarding") {
    return skeletonFor(pathname);
  }
  if (allowed) return <>{children}</>;

  return (
    <div className="max-w-md mx-auto mt-16 rounded-lg border bg-background p-6 text-center">
      <Lock className="size-6 mx-auto text-muted-foreground" />
      <h1 className="mt-3 text-lg font-semibold">You don't have access to this area</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Your access to this business doesn't include{" "}
        {needed ? PERMISSION_LABELS[needed] : "this page"}. Ask the business owner to enable it.
      </p>
    </div>
  );
}

/** Shows the one-time hint for whichever product area the workspace is in. */
function AreaTip() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const area = pathname.replace(/^\/app\/?/, "").split("/")[0] ?? "";
  const key =
    area === "lists" || area === "audience" || area === "segments" ? "audiences" : area;
  if (!key || !(key in CONTEXTUAL_TIPS)) return null;
  return <ContextualTip tip={key} />;
}

function AppShell() {
  const { data: blockSession } = useSession();
  if (blockSession?.accountBlocked) return <AccountBlocked />;
  return <AppShellInner />;
}

function AppShellInner() {
  const shellPath = useRouterState({ select: (st) => st.location.pathname });
  // Guided, full-screen steps: no sidebar or top bar.
  const onboardingPath = shellPath === "/app/onboarding" || shellPath === "/app/sms-start";
  // Ensure this tenant has a carrier messaging profile provisioned.
  // Idempotent: no-op if already set. Covers new signups AND existing users.
  const provisioned = useRef(false);
  useEffect(() => {
    if (provisioned.current) return;
    provisioned.current = true;
    provisionCurrentAccount().catch(() => {
      /* non-fatal */
    });
  }, []);

  const { open: paletteOpen, setOpen: setPaletteOpen } = useCommandPalette();

  if (onboardingPath) {
    return (
      <PermissionGuard><Outlet /></PermissionGuard>
    );
  }
  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-muted/30">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-14 sticky top-0 z-30 bg-background/80 backdrop-blur border-b flex items-center gap-3 px-4">
            <SidebarTrigger />
            <div className="flex-1 flex justify-center px-2">
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="group flex h-9 w-full max-w-xl items-center gap-2 rounded-lg border bg-background px-3 text-left text-sm text-muted-foreground transition hover:border-primary/40 hover:bg-muted/40"
              >
                <Search className="size-4 shrink-0" />
                <span className="truncate">Search</span>
                <kbd className="ml-auto hidden shrink-0 rounded border bg-muted px-1.5 py-0.5 font-sans text-[10px] font-medium tracking-wide sm:inline-block">
                  ctrl+k
                </kbd>
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button
                className="size-9 grid place-items-center rounded-md hover:bg-accent"
                aria-label="Notifications"
              >
                <Bell className="size-4" />
              </button>
              <Link
                to="/app/settings"
                aria-label="Account settings"
                className="size-8 rounded-full bg-gradient-to-br from-primary to-primary/60 hover:ring-2 hover:ring-primary/40 transition"
              />
            </div>
          </header>
          <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
          <main className="flex-1 p-4 md:p-6 max-w-[1400px] w-full mx-auto space-y-4">
            <NumberFeeBanner />
            <AnnouncementBanner />
            <AreaTip />
            <PermissionGuard>
              <Outlet />
            </PermissionGuard>
          </main>
        </div>
        <TosReAcceptModal />
      </div>
    </SidebarProvider>
  );
}
