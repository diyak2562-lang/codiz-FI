import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import Rules from "./pages/Rules";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import QuizRound from "./pages/QuizRound";
import CodingRound from "./pages/CodingRound";
import Leaderboard from "./pages/Leaderboard";
import Admin from "./pages/Admin";
import { AuthProvider } from "./contexts/AuthContext";
import Header from "./components/Header";
function Router() {
  // make sure to consider if you need authentication for certain routes
  return (
    <div className="min-h-screen flex flex-col command-canvas">
      <Header />
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/rules" component={Rules} />
        <Route path="/register" component={Register} />
        <Route path="/dashboard" component={Dashboard} />
        <Route path="/quiz" component={QuizRound} />
        <Route path="/coding" component={CodingRound} />
        <Route path="/leaderboard" component={Leaderboard} />
        <Route path="/admin" component={Admin} />
        <Route path="/404" component={NotFound} />
        <Route component={NotFound} />
      </Switch>
    </div>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark" switchable>
        <AuthProvider>
          <TooltipProvider>
            <Toaster />
            <Router />
          </TooltipProvider>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
