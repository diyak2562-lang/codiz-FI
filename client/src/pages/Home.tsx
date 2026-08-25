/*
 * Codiz — Home Page
 * Codiz Design: Split-column hero, angular clip-path dividers,
 * cobalt and ice accents, Space Grotesk headings.
 */
import { useAuth } from "@/_core/hooks/useAuth";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import {
  Code2,
  Trophy,
  Timer,
  Users,
  Zap,
  ArrowRight,
  BookOpen,
  Brain,
  Target,
  Shield,
} from "lucide-react";

const heroBg = "/manus-storage/hero-bg_396cb689.png";
const arenaLogo = "/manus-storage/arena-logo_0d527f5c.png";

export default function Home() {
  // The useAuth hook provides authentication state.
  // To implement login/logout, call logout(), or start login from an event
  // handler: onClick={() => startLogin()} (imported from "@/const"). Never call
  // startLogin() during render (no href={startLogin()}) — it mints a one-time
  // nonce cookie and must run only at the moment of navigation.
  let { user, loading, error, isAuthenticated, logout } = useAuth();

  return (
    <div className="flex-1 command-page">
      {/* Hero Section */}
      <section className="relative min-h-[90vh] flex items-center overflow-hidden command-grid">
        {/* Background Image */}
        <div className="absolute inset-0">
          <img
            src={heroBg}
            alt=""
            className="w-full h-full object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-background via-background/80 to-background/40" />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-background/60" />
        </div>

        <div className="container relative z-10">
          <div className="grid lg:grid-cols-2 gap-12 items-center py-20">
            {/* Left Column */}
            <div className="space-y-8">
              <div className="command-kicker">
                <Zap className="w-4 h-4 text-cyan" />
                <span className="text-sm font-mono text-cyan font-medium">
                  CODIZ // COLLEGE CODING COMPETITION
                </span>
              </div>

              <h1 className="text-5xl lg:text-6xl font-heading font-extrabold leading-[1.05] tracking-tight">
                Solve.
                <br />
                Submit.
                <br />
                <span className="text-cyan">Dominate.</span>
              </h1>

              <p className="text-lg text-muted-foreground max-w-lg leading-relaxed">
                Codiz is your college's ultimate coding battleground. Two rounds.
                Twenty MCQs. Six coding challenges. One leaderboard. Prove you belong
                at the top.
              </p>

              <div className="flex flex-wrap gap-4">
                <Link href="/register">
                  <Button
                    size="lg"
                    className="command-button gap-2 bg-cyan text-background hover:bg-cyan-dim text-base font-semibold px-8 transition-all duration-150 active:scale-[0.97]"
                  >
                    Enter Codiz
                    <ArrowRight className="w-5 h-5" />
                  </Button>
                </Link>
                <Link href="/rules">
                  <Button
                    variant="outline"
                    size="lg"
                    className="command-button gap-2 border-border/50 hover:border-cyan/30 hover:text-cyan text-base px-8 transition-all duration-150"
                  >
                    View Rules
                  </Button>
                </Link>
              </div>
            </div>

            {/* Right Column — Stats Cards */}
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <StatCard
                  icon={<BookOpen className="w-6 h-6" />}
                  value="20"
                  label="MCQ Questions"
                  sublabel="Year-wise topics"
                />
                <StatCard
                  icon={<Code2 className="w-6 h-6" />}
                  value="6"
                  label="Coding Problems"
                  sublabel="Easy · Medium · Hard"
                />
                <StatCard
                  icon={<Timer className="w-6 h-6" />}
                  value="10"
                  label="Minutes"
                  sublabel="MCQ Timer"
                />
                <StatCard
                  icon={<Trophy className="w-6 h-6" />}
                  value="3"
                  label="Years"
                  sublabel="1st · 2nd · 3rd"
                />
              </div>

              {/* Qualification Card */}
              <div className="mt-4 command-panel command-frame p-5 rounded-lg bg-surface border border-border arena-glow">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-md bg-cyan/15 flex items-center justify-center">
                    <Target className="w-5 h-5 text-cyan" />
                  </div>
                  <div>
                    <h3 className="font-heading font-bold text-base">Qualification Threshold</h3>
                    <p className="text-sm text-muted-foreground">Score 15+ in MCQ to unlock the Coding Round</p>
                  </div>
                </div>
                <div className="w-full h-2 bg-surface-elevated rounded-full overflow-hidden">
                  <div className="h-full w-3/4 bg-gradient-to-r from-cyan to-cyan-dim rounded-full" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Angular Bottom Divider */}
        <div className="absolute bottom-0 left-0 right-0 h-24">
          <svg viewBox="0 0 1440 96" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
            <path d="M0 0L1440 64V96H0V0Z" fill="#0B1220" />
          </svg>
        </div>
      </section>

      {/* Round Details Section */}
      <section className="py-20 bg-transparent">
        <div className="container">
          <div className="text-center mb-14">
            <h2 className="text-3xl lg:text-4xl font-heading font-bold mb-3">
              Two Rounds. <span className="text-cyan">One Champion.</span>
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              From MCQ fundamentals to real coding challenges — each round tests a
              different dimension of your programming skills.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {/* Round 1 Card */}
            <div className="group relative command-panel command-frame p-8 rounded-lg bg-card border border-border arena-glow hover:arena-glow-strong transition-all duration-300">
              <div className="absolute top-4 right-4 font-mono text-sm text-cyan/60 font-bold">
                ROUND 1
              </div>
              <div className="w-14 h-14 rounded-lg bg-cyan/15 flex items-center justify-center mb-5">
                <Brain className="w-7 h-7 text-cyan" />
              </div>
              <h3 className="font-heading font-bold text-xl mb-3">MCQ Sprint</h3>
              <p className="text-muted-foreground mb-6 leading-relaxed">
                Twenty multiple-choice questions tailored to your year. Test your
                fundamentals in C, Python, Java, MySQL, and DSA.
              </p>
              <div className="space-y-2">
                <RoundDetail label="Questions" value="20 MCQs" />
                <RoundDetail label="Time Limit" value="10 Minutes" />
                <RoundDetail label="Pass Score" value="15+ to qualify" />
                <RoundDetail
                  label="Topics"
                  value="Year-wise (C, Python, Java, MySQL, DSA)"
                />
              </div>
            </div>

            {/* Round 2 Card */}
            <div className="group relative command-panel command-frame p-8 rounded-lg bg-card border border-border arena-glow hover:arena-glow-strong transition-all duration-300">
              <div className="absolute top-4 right-4 font-mono text-sm text-cobalt/80 font-bold">
                ROUND 2
              </div>
              <div className="w-14 h-14 rounded-lg bg-cobalt/15 flex items-center justify-center mb-5">
                <Code2 className="w-7 h-7 text-cobalt" />
              </div>
              <h3 className="font-heading font-bold text-xl mb-3">Codiz Arena</h3>
              <p className="text-muted-foreground mb-6 leading-relaxed">
                Six coding challenges with a live editor. Write, run, and submit
                your solutions in C, C++, Python, or Java.
              </p>
              <div className="space-y-2">
                <RoundDetail label="Problems" value="2 Easy + 2 Medium + 2 Hard" />
                <RoundDetail label="Time Limit" value="60 Minutes" />
                <RoundDetail label="Languages" value="C, C++, Python, Java" />
                <RoundDetail label="Features" value="Run & Submit buttons" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Topics by Year */}
      <section className="py-20 bg-surface/20">
        <div className="container">
          <div className="text-center mb-14">
            <h2 className="text-3xl lg:text-4xl font-heading font-bold mb-3">
              Topics by <span className="text-cyan">Year</span>
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Questions are tailored to your academic year for a fair and relevant
              competition.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <YearCard
              year="1st Year"
              topics={["C Programming", "Python"]}
              color="cyan"
            />
            <YearCard
              year="2nd Year"
              topics={["MySQL", "Python", "DSA"]}
              color="cobalt"
            />
            <YearCard
              year="3rd Year"
              topics={["Java", "Python", "MySQL"]}
              color="cyan"
            />
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-20 bg-transparent">
        <div className="container">
          <div className="grid md:grid-cols-3 gap-8">
            <FeatureCard
              icon={<Timer className="w-6 h-6" />}
              title="Live Timer"
              description="Track your time with precision. The clock starts the moment you begin."
            />
            <FeatureCard
              icon={<Trophy className="w-6 h-6" />}
              title="Live Leaderboard"
              description="Real-time rankings update after every round and submission."
            />
            <FeatureCard
              icon={<Shield className="w-6 h-6" />}
              title="Secure Admin Panel"
              description="Only the organizer can access the admin panel to manage questions and participants."
            />
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-surface/20">
        <div className="container text-center command-panel command-frame p-8 sm:p-12">
          <h2 className="text-3xl lg:text-4xl font-heading font-bold mb-4">
            Ready to Prove Your <span className="text-cyan">Skills</span>?
          </h2>
          <p className="text-muted-foreground max-w-lg mx-auto mb-8">
            Register now and step into the Codiz. The leaderboard awaits.
          </p>
          <Link href="/register">
            <Button
              size="lg"
              className="command-button gap-2 bg-cyan text-background hover:bg-cyan-dim text-lg font-semibold px-10 transition-all duration-150 active:scale-[0.97]"
            >
              Register Now
              <ArrowRight className="w-5 h-5" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t border-border bg-transparent">
        <div className="container text-center">
          <div className="flex items-center justify-center gap-2 mb-3">
            <div className="command-brandmark w-7 h-7 rounded-md bg-cyan flex items-center justify-center">
              <Code2 className="w-4 h-4 text-background" />
            </div>
            <span className="font-heading font-bold">
              COD<span className="text-cyan">IZ</span>
            </span>
          </div>
          <p className="text-sm text-muted-foreground">
            College Coding Competition Platform &middot; Built for students who love to code.
          </p>
        </div>
      </footer>
    </div>
  );
}

function StatCard({
  icon,
  value,
  label,
  sublabel,
}: {
  icon: React.ReactNode;
  value: string;
  label: string;
  sublabel: string;
}) {
  return (
    <div className="command-stat p-5 rounded-lg">
      <div className="text-cyan mb-2">{icon}</div>
      <div className="command-number">{value}</div>
      <div className="text-sm text-muted-foreground">{label}</div>
      <div className="text-xs text-muted-foreground/60">{sublabel}</div>
    </div>
  );
}

function RoundDetail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-1.5 border-b border-border/30 last:border-0">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-medium">{value}</span>
    </div>
  );
}

function YearCard({
  year,
  topics,
  color,
}: {
  year: string;
  topics: string[];
  color: "cyan" | "cobalt";
}) {
  const colorClasses =
    color === "cyan"
      ? "bg-cyan/15 text-cyan border-cyan/20"
      : "bg-cobalt/15 text-cobalt border-cobalt/20";
  const dotColor = color === "cyan" ? "bg-cyan" : "bg-cobalt";

  return (
    <div className="command-panel command-frame p-6 rounded-lg hover:arena-glow transition-all duration-300">
      <div
        className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-mono font-bold mb-4 ${colorClasses}`}
      >
        <span className={`w-2 h-2 rounded-full ${dotColor}`} />
        {year}
      </div>
      <h3 className="font-heading font-bold text-lg mb-4">{year} Subjects</h3>
      <div className="space-y-2">
        {topics.map((topic) => (
          <div
            key={topic}
            className="flex items-center gap-2 py-1.5 px-3 rounded-md bg-surface/50 border border-border/30"
          >
            <div className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
            <span className="text-sm">{topic}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="command-panel command-frame p-6 rounded-lg hover:arena-glow transition-all duration-300">
      <div className="w-12 h-12 rounded-lg bg-cyan/10 flex items-center justify-center mb-4 text-cyan">
        {icon}
      </div>
      <h3 className="font-heading font-bold text-lg mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
    </div>
  );
}
