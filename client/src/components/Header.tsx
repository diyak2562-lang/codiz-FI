/*
 * Code Arena Header — Arena Circuit Design
 * Sticky navigation with angular CA monogram, HUD-style nav, admin hidden for non-admins.
 */
import { Link, useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/contexts/ThemeContext";
import { LogOut, Shield, Code2, Trophy, BookOpen, Home, ClipboardList, MonitorPlay, Zap, Moon, Sun } from "lucide-react";

const navLinks = [
  { path: "/", label: "Home", icon: Home },
  { path: "/rules", label: "Rules", icon: BookOpen },
  { path: "/register", label: "Register", icon: ClipboardList },
  { path: "/dashboard", label: "Dashboard", icon: MonitorPlay },
  { path: "/quiz", label: "MCQ Round", icon: Code2 },
  { path: "/coding", label: "Coding Round", icon: Code2 },
  { path: "/leaderboard", label: "Leaderboard", icon: Trophy },
];

function ThemeToggleButton() {
  const { theme, toggleTheme } = useTheme();
  if (!toggleTheme) return null;
  return (
    <button
      onClick={toggleTheme}
      className="p-2 rounded-md border border-border hover:border-cyan/30 transition-all duration-150 hover:bg-surface"
      title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
    >
      {theme === "dark" ? <Sun className="w-4 h-4 text-amber" /> : <Moon className="w-4 h-4 text-cyan" />}
    </button>
  );
}

export default function Header() {
  const [location] = useLocation();
  const { currentUser, isAdmin, logout } = useAuth();

  return (
    <header className="sticky top-0 z-50 bg-background/90 backdrop-blur-xl border-b border-border">
      <div className="container flex items-center justify-between h-16 gap-4">
        {/* Brand — Angular CA Monogram */}
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <div className="relative w-10 h-10 flex items-center justify-center">
            <div className="absolute inset-0 bg-cyan/10 border border-cyan/40" style={{ clipPath: "polygon(15% 0%, 100% 0%, 85% 100%, 0% 100%)" }} />
            <Zap className="w-5 h-5 text-cyan relative z-10" />
          </div>
          <span className="font-heading font-extrabold text-lg tracking-tight">
            CODE<span className="text-cyan">ARENA</span>
          </span>
        </Link>

        {/* Nav Links */}
        <nav className="hidden lg:flex items-center gap-0.5">
          {navLinks.map((link) => {
            const isActive = location === link.path;
            return (
              <Link key={link.path} href={link.path}>
                <span
                  className={`relative flex items-center gap-1.5 px-3 py-2 text-sm font-medium transition-all duration-150 ${
                    isActive
                      ? "text-cyan"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {isActive && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-cyan" />
                  )}
                  {link.label}
                </span>
              </Link>
            );
          })}
          {isAdmin && (
            <Link href="/admin">
              <span
                className={`flex items-center gap-1.5 px-3 py-2 text-sm font-medium transition-all duration-150 ${
                  location === "/admin"
                    ? "text-amber"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                Admin
              </span>
            </Link>
          )}
        </nav>

        {/* Right Side */}
        <div className="flex items-center gap-3">
          <ThemeToggleButton />
          {currentUser ? (
            <>
              <span className="hidden sm:inline-flex items-center gap-2 text-sm font-mono px-3 py-1.5 border border-cyan/20 bg-cyan/5" style={{ clipPath: "polygon(0% 0%, 100% 0%, 95% 100%, 5% 100%)" }}>
                <span className="w-1.5 h-1.5 rounded-full bg-cyan animate-pulse" />
                {currentUser.role === "admin" ? "Admin" : currentUser.name}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={logout}
                className="gap-1.5 border-border/50 hover:border-destructive/50 hover:text-destructive"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </Button>
            </>
          ) : (
            <Link href="/register">
              <Button size="sm" className="gap-1.5 bg-cyan text-background hover:bg-cyan-dim transition-colors duration-150" style={{ clipPath: "polygon(0% 0%, 100% 0%, 92% 100%, 8% 100%)" }}>
                Enter Arena
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Mobile Nav */}
      <div className="lg:hidden border-t border-border/50 overflow-x-auto">
        <div className="flex items-center gap-1 px-3 py-2 min-w-max">
          {navLinks.map((link) => {
            const isActive = location === link.path;
            return (
              <Link key={link.path} href={link.path}>
                <span
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-all duration-150 ${
                    isActive
                      ? "text-cyan"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {link.label}
                </span>
              </Link>
            );
          })}
          {isAdmin && (
            <Link href="/admin">
              <span
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-all duration-150 ${
                  location === "/admin"
                    ? "text-amber"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Shield className="w-3 h-3" />
                Admin
              </span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
