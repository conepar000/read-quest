import { NavLink, Outlet } from "react-router-dom";
import { BarChart3, Search, Compass, Info, Heart, Trophy, LogOut, ScanLine } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import bookQuestLogo from "@/assets/book-quest-logo.png";

const navItems = [
  { to: "/", icon: BarChart3, label: "Dashboard" },
  { to: "/explore", icon: Compass, label: "Explore" },
  { to: "/scan", icon: ScanLine, label: "Scan" },
  { to: "/search", icon: Search, label: "Search" },
  { to: "/wishlist", icon: Heart, label: "Wishlist" },
  { to: "/achievements", icon: Trophy, label: "Badges" },
  { to: "/about", icon: Info, label: "About" },
];

export default function AppLayout() {
  const { signOut, isGuest } = useAuth();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Top header */}
      <header className="sticky top-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-20 max-w-6xl items-center justify-between px-4 sm:h-28 sm:px-6">
          <div className="flex items-center gap-2">
            <img
              src={bookQuestLogo}
              alt="Book Quest"
              className="h-14 sm:h-20 md:h-24 rounded"
            />
          </div>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map(({ to, icon: Icon, label }) => (
              <NavLink
                key={to}
                to={to}
                end={to === "/"}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  )
                }
              >
                <Icon className="h-4 w-4" />
                <span className="hidden lg:inline">{label}</span>
              </NavLink>
            ))}
            <Button
              variant="ghost"
              size="icon"
              onClick={signOut}
              className="ml-2 text-muted-foreground hover:text-foreground"
              title={isGuest ? "Exit guest mode" : "Sign out"}
              aria-label={isGuest ? "Exit guest mode" : "Sign out"}
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </nav>

          {/* Mobile sign-out only */}
          <Button
            variant="ghost"
            size="icon"
            onClick={signOut}
            className="md:hidden text-muted-foreground hover:text-foreground"
            title={isGuest ? "Exit guest mode" : "Sign out"}
            aria-label={isGuest ? "Exit guest mode" : "Sign out"}
          >
            <LogOut className="h-5 w-5" />
          </Button>
        </div>
      </header>

      {isGuest && <div className="border-b border-border bg-secondary/50">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-2 flex items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">Guest mode · Progress saved on this device only</p>
          <Button asChild variant="link" size="sm"><NavLink to="/auth">Sign in</NavLink></Button>
        </div>
      </div>}

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-24 sm:px-6 sm:py-8 md:pb-8">
        <Outlet />
      </main>

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-50 border-t border-border/50 bg-background/95 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]">
        <div className="flex items-center justify-around px-1 py-1.5">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) =>
                cn(
                  "flex flex-1 flex-col items-center gap-0.5 rounded-lg px-1 py-1.5 text-[10px] font-medium transition-colors",
                  isActive
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className={cn("h-5 w-5", isActive && "scale-110")} />
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>

      <footer className="hidden md:block border-t border-border/30 py-6 text-center space-y-2">
        <p className="text-xs italic text-muted-foreground/80">
          "A reader lives a thousand lives before he dies. The man who never reads lives only one."
        </p>
        <p className="text-xs tracking-widest uppercase text-primary/60 font-bold">
          YOU CHOOSE WHAT YOU CONSUME
        </p>
      </footer>
    </div>
  );
}
