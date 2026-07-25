/*
 * Code Arena Header — Arena Circuit Design
 * Sticky navigation with angular cyan accent. Admin link hidden for non-admins.
 */
import { Link, useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { LogOut, Shield, Code2, Trophy, BookOpen, Home, ClipboardList, MonitorPlay } from "lucide-react";

const navLinks = [
  { path: "/", label: "Home", icon: Home },
  { path: "/rules", label: "Rules", icon: BookOpen },
  { path: "/register", label: "Register", icon: ClipboardList },
  { path: "/dashboard", label: "Dashboard", icon: MonitorPlay },
  { path: "/quiz", label: "MCQ Round", icon: Code2 },
  { path: "/coding", label: "Coding Round", icon: Code2 },
  { path: "/leaderboard", label: "Leaderboard", icon: Trophy },
];

export default function Header() {
  const [location] = useLocation();
  const { currentUser, isAdmin, logout } = useAuth();

  return (
    <header className="sticky top-0 z-50 bg-background/85 backdrop-blur-xl border-b border-border">
      <div className="container flex items-center justify-between h-16 gap-4">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <div className="w-9 h-9 rounded-md bg-cyan flex items-center justify-center">
            <Code2 className="w-5 h-5 text-background" />
          </div>
          <span className="font-heading font-bold text-lg tracking-tight">
            CODE<span className="text-cyan">ARENA</span>
          </span>
        </Link>

        {/* Nav Links */}
        <nav className="hidden lg:flex items-center gap-1">
          {navLinks.map((link) => {
            const isActive = location === link.path;
            return (
              <Link key={link.path} href={link.path}>
                <span
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium transition-all duration-150 ${
                    isActive
                      ? "bg-cyan/15 text-cyan"
                      : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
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
                className={`flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium transition-all duration-150 ${
                  location === "/admin"
                    ? "bg-amber/15 text-amber"
                    : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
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
          {currentUser ? (
            <>
              <span className="hidden sm:inline-flex items-center gap-2 text-sm font-mono px-3 py-1.5 rounded-full bg-cyan/10 text-cyan border border-cyan/20">
                <span className="w-2 h-2 rounded-full bg-cyan animate-pulse" />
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
              <Button size="sm" className="gap-1.5 bg-cyan text-background hover:bg-cyan-dim transition-colors duration-150">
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
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-all duration-150 ${
                    isActive
                      ? "bg-cyan/15 text-cyan"
                      : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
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
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-all duration-150 ${
                  location === "/admin"
                    ? "bg-amber/15 text-amber"
                    : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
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
