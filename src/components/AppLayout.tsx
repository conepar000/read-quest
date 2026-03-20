import { NavLink, Outlet } from "react-router-dom";
import { BarChart3, Search, Zap, Compass, Info, Heart, Trophy, MessageCircle, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";

const navItems = [
  { to: "/", icon: BarChart3, label: "Dashboard" },
  { to: "/explore", icon: Compass, label: "Explore" },
  { to: "/search", icon: Search, label: "Search" },
  { to: "/wishlist", icon: Heart, label: "Wishlist" },
  { to: "/achievements", icon: Trophy, label: "Badges" },
  { to: "/chat", icon: MessageCircle, label: "Chat" },
  { to: "/about", icon: Info, label: "About" },
];

export default function AppLayout() {
  const { signOut } = useAuth();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-primary" />
            <span className="text-lg font-bold tracking-tight text-foreground">
              Book Quest
            </span>
          </div>

          <nav className="flex items-center gap-1">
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
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">
        <Outlet />
      </main>

      <footer className="border-t border-border/30 py-6 text-center space-y-2">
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
