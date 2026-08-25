/*
 * Codiz — Register / Login Page
 * Codiz Design: Split layout with auth forms and info panel.
 */
import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import {
  UserPlus,
  LogIn,
  Shield,
  Trophy,
  Timer,
  Code2,
  Zap,
  BookOpen,
} from "lucide-react";

export default function Register() {
  const { register, login, adminLogin, currentUser } = useAuth();
  const [, navigate] = useLocation();
  const [adminMode, setAdminMode] = useState(false);

  // Navigation is a side effect. A restored organizer session must not turn a
  // public/register entry link into an Admin-panel landing; admin access remains
  // available only through the explicit Admin navigation item or login action.
  useEffect(() => {
    if (!currentUser) return;
    navigate(currentUser.role === "admin" ? "/" : "/dashboard");
  }, [currentUser, navigate]);

  // Avoid flashing the login form while the redirect effect is scheduled.
  if (currentUser) {
    return null;
  }

  const handleRegister = async (data: {
    name: string;
    email: string;
    password: string;
    year: "1st" | "2nd" | "3rd";
  }) => {
    const result = await register(data.name, data.email, data.password, data.year);
    if (result.success) {
      toast.success(result.message);
      navigate("/dashboard");
    } else {
      toast.error(result.message);
    }
  };

  const handleLogin = (data: { email: string; password: string }) => {
    const result = login(data.email, data.password);
    if (result.success) {
      toast.success(result.message);
      navigate("/dashboard");
    } else {
      toast.error(result.message);
    }
  };

  const handleAdminLogin = async (data: { username: string; password: string }) => {
    const result = await adminLogin(data.username, data.password);
    if (result.success) {
      toast.success(result.message);
      navigate("/admin");
    } else {
      toast.error(result.message);
    }
  };

  return (
    <div className="flex-1 py-12 command-page">
      <div className="container max-w-5xl">
        <div className="mb-10 command-page-header">
          <h1 className="text-3xl lg:text-4xl font-heading font-bold mb-3">
            Enter the <span className="text-cyan">Codiz</span>
          </h1>
          <p className="text-muted-foreground">
            Register to compete or sign in to continue. Admin access is restricted.
          </p>
        </div>

        <div className="grid lg:grid-cols-[1fr,0.8fr] gap-8">
          {/* Auth Forms */}
          <div className="command-panel rounded-lg bg-card border border-border arena-glow p-6">
            {!adminMode ? (
              <Tabs defaultValue="register" className="w-full">
                <TabsList className="command-tabs grid grid-cols-2 mb-6">
                  <TabsTrigger value="register">Register</TabsTrigger>
                  <TabsTrigger value="login">Login</TabsTrigger>
                </TabsList>

                <TabsContent value="register">
                  <RegisterForm onSubmit={handleRegister} />
                </TabsContent>

                <TabsContent value="login">
                  <LoginForm onSubmit={handleLogin} />
                </TabsContent>
              </Tabs>
            ) : (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <h3 className="font-heading font-bold flex items-center gap-2">
                    <Shield className="w-5 h-5 text-cyan" />
                    Admin Access
                  </h3>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setAdminMode(false)}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    Back to Student Login
                  </Button>
                </div>
                <AdminLoginForm onSubmit={handleAdminLogin} />
              </div>
            )}

            {/* Admin Login Toggle */}
            {!adminMode && (
              <div className="mt-6 pt-6 border-t border-border/50">
                <button
                  onClick={() => setAdminMode(true)}
                  className="text-sm text-muted-foreground hover:text-cyan transition-colors flex items-center gap-2"
                >
                  <Shield className="w-4 h-4" />
                  Admin Login
                </button>
              </div>
            )}
          </div>

          {/* Info Panel */}
          <div className="space-y-4">
            <InfoCard
              icon={<Trophy className="w-5 h-5" />}
              title="Compete & Rank"
              description="Your name goes on the leaderboard. Climb the ranks with every correct answer and successful submission."
            />
            <InfoCard
              icon={<Timer className="w-5 h-5" />}
              title="Race Against Time"
              description="A 10-minute timer for the MCQ round. Speed matters when scores are tied."
            />
            <InfoCard
              icon={<Code2 className="w-5 h-5" />}
              title="Code in Your Language"
              description="Choose from C, C++, Python, or Java for the coding round. Your tools, your choice."
            />
            <InfoCard
              icon={<Zap className="w-5 h-5" />}
              title="Instant Results"
              description="See your score immediately after the MCQ round. Qualify for Round 2 with 15+ points."
            />
            <InfoCard
              icon={<BookOpen className="w-5 h-5" />}
              title="Year-Wise Topics"
              description="Questions match your academic year — 1st year gets C & Python, 2nd year gets MySQL, Python & DSA, 3rd year gets Java, Python & MySQL."
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function RegisterForm({
  onSubmit,
}: {
  onSubmit: (data: {
    name: string;
    email: string;
    password: string;
    year: "1st" | "2nd" | "3rd";
  }) => void | Promise<void>;
}) {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    year: "1st" as "1st" | "2nd" | "3rd",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.password.trim()) {
      toast.error("Please fill in all fields.");
      return;
    }
    void onSubmit(form);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="reg-name">Full Name</Label>
        <Input
          id="reg-name"
          placeholder="Enter your full name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="bg-surface border-border"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="reg-email">Email</Label>
        <Input
          id="reg-email"
          type="email"
          placeholder="your.college@email.com"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          className="bg-surface border-border"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="reg-password">Password</Label>
        <Input
          id="reg-password"
          type="password"
          placeholder="Create a password"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          className="bg-surface border-border"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="reg-year">Academic Year</Label>
        <Select
          value={form.year}
          onValueChange={(v) =>
            setForm({ ...form, year: v as "1st" | "2nd" | "3rd" })
          }
        >
          <SelectTrigger className="bg-surface border-border">
            <SelectValue placeholder="Select your year" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="1st">1st Year</SelectItem>
            <SelectItem value="2nd">2nd Year</SelectItem>
            <SelectItem value="3rd">3rd Year</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <Button
        type="submit"
        className="w-full gap-2 bg-cyan text-background hover:bg-cyan-dim transition-all duration-150 active:scale-[0.97]"
      >
        <UserPlus className="w-4 h-4" />
        Create Account
      </Button>
    </form>
  );
}

function LoginForm({
  onSubmit,
}: {
  onSubmit: (data: { email: string; password: string }) => void;
}) {
  const [form, setForm] = useState({ email: "", password: "" });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.email.trim() || !form.password.trim()) {
      toast.error("Please fill in all fields.");
      return;
    }
    onSubmit(form);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="login-email">Email</Label>
        <Input
          id="login-email"
          type="email"
          placeholder="your.college@email.com"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          className="bg-surface border-border"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="login-password">Password</Label>
        <Input
          id="login-password"
          type="password"
          placeholder="Enter your password"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          className="bg-surface border-border"
        />
      </div>
      <Button
        type="submit"
        className="w-full gap-2 bg-cyan text-background hover:bg-cyan-dim transition-all duration-150 active:scale-[0.97]"
      >
        <LogIn className="w-4 h-4" />
        Sign In
      </Button>
    </form>
  );
}

function AdminLoginForm({
  onSubmit,
}: {
  onSubmit: (data: { username: string; password: string }) => void;
}) {
  const [form, setForm] = useState({ username: "", password: "" });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.username.trim() || !form.password.trim()) {
      toast.error("Please enter admin credentials.");
      return;
    }
    onSubmit(form);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label>Admin Username</Label>
        <Input
          placeholder="Enter admin username"
          value={form.username}
          onChange={(e) => setForm({ ...form, username: e.target.value })}
          className="bg-surface border-border"
        />
      </div>
      <div className="space-y-2">
        <Label>Admin Password</Label>
        <Input
          type="password"
          placeholder="Enter admin password"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          className="bg-surface border-border"
        />
      </div>
      <Button
        type="submit"
        className="w-full gap-2 bg-cyan text-background hover:bg-cyan-dim transition-all duration-150 active:scale-[0.97]"
      >
        <Shield className="w-4 h-4" />
        Access Admin Panel
      </Button>
      <p className="text-xs text-muted-foreground text-center">
        This panel is restricted to the event organizer only.
      </p>
    </form>
  );
}

function InfoCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="command-panel flex items-start gap-4 p-4 rounded-lg bg-card border border-border hover:arena-glow transition-all duration-300">
      <div className="w-10 h-10 rounded-md bg-cyan/10 flex items-center justify-center text-cyan shrink-0">
        {icon}
      </div>
      <div>
        <h3 className="font-heading font-bold text-sm mb-1">{title}</h3>
        <p className="text-xs text-muted-foreground leading-relaxed">{description}</p>
      </div>
    </div>
  );
}
