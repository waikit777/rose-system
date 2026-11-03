import React, { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Mail, Lock, Loader2, Eye, EyeOff, LogIn } from "lucide-react";
import AuthLayout from "@/components/AuthLayout";
import GoogleIcon from "@/components/GoogleIcon";
import { safeReturnTo } from "@/lib/authReturnTo";

const ROSE_LOGO = "https://media.base44.com/images/public/6ace57880c58e68931f0779d/30ced1e02_logo.png";

function roleHome(role) {
  switch (role) {
    case "coordinator":
    case "admin":
      return "/";
    case "community_leader":
      return "/tasks";
    case "researcher":
      return "/aggregate";
    case "user":
      return "/events";
    default:
      return "/";
  }
}

function mapLoginError(err) {
  const status = err?.status;
  const reason = err?.data?.extra_data?.reason;
  const msg = (err?.message || "").toLowerCase();
  if (
    status === 403 ||
    reason === "user_not_registered" ||
    msg.includes("not registered") ||
    msg.includes("not invited") ||
    msg.includes("no access") ||
    msg.includes("forbidden")
  ) {
    return "You don't have access to this system. Please contact your system administrator.";
  }
  if (
    status === 401 ||
    msg.includes("invalid") ||
    msg.includes("incorrect") ||
    msg.includes("wrong") ||
    msg.includes("credentials") ||
    msg.includes("password")
  ) {
    return "Incorrect email or password.";
  }
  return "We couldn't sign you in. Please try again.";
}

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  // Post-login destination (e.g. the MCP OAuth consent page sends users here
  // with returnTo so the grant flow can resume). Same-origin paths only.
  const returnTo = safeReturnTo();
  const { isAuthenticated, authChecked, user } = useAuth();

  // Already signed in? Skip the login form and go to the role landing page.
  if (authChecked && isAuthenticated) {
    const home = returnTo && returnTo !== "/" ? returnTo : roleHome(user?.role);
    return <Navigate to={home} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await base44.auth.loginViaEmailPassword(email, password);
      const me = await base44.auth.me();
      const home = roleHome(me?.role);
      window.location.href = returnTo && returnTo !== "/" ? returnTo : home;
    } catch (err) {
      setError(mapLoginError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = () => {
    base44.auth.loginWithProvider("google", returnTo);
  };

  return (
    <AuthLayout
      icon={LogIn}
      logo={ROSE_LOGO}
      title="ROSE Outreach & Demand Planning System"
      subtitle="Sign in to continue"
      titleClass="text-2xl"
      footer={
        <span className="text-sm text-muted-foreground">
          Don't have an account?{" "}
          <Link to="/register" className="text-rose-600 font-medium hover:underline">
            Register
          </Link>
        </span>
      }
    >
      <Button
        variant="outline"
        className="w-full h-12 text-sm font-medium mb-6"
        onClick={handleGoogle}
      >
        <GoogleIcon className="w-5 h-5 mr-2" />
        Continue with Google
      </Button>

      <div className="relative mb-6">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-card px-3 text-muted-foreground">or</span>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-destructive/10 text-destructive text-sm" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
            <Input
              id="email"
              type="email"
              autoComplete="email"
              autoFocus
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="pl-10 h-12"
              required
            />
          </div>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link to="/forgot-password" className="text-xs text-rose-600 hover:underline">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
            <Input
              id="password"
              type={showPw ? "text" : "password"}
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="pl-10 pr-10 h-12"
              required
            />
            <button
              type="button"
              onClick={() => setShowPw((s) => !s)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              aria-label={showPw ? "Hide password" : "Show password"}
              tabIndex={-1}
            >
              {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>
        <Button type="submit" className="w-full h-12 font-medium bg-rose-600 hover:bg-rose-700" disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Signing in...
            </>
          ) : (
            "Log in"
          )}
        </Button>
      </form>
    </AuthLayout>
  );
}