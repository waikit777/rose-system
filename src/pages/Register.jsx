import React, { useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UserPlus, Mail, User, Loader2, CheckCircle2 } from "lucide-react";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import AuthLayout from "@/components/AuthLayout";
import GoogleIcon from "@/components/GoogleIcon";
import PasswordInput from "@/components/auth/PasswordInput";
import { toast } from "@/components/ui/use-toast";
import { safeReturnTo } from "@/lib/authReturnTo";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

export default function Register() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showOtp, setShowOtp] = useState(false);
  const [otpCode, setOtpCode] = useState("");

  const validate = () => {
    const e = {};
    if (!fullName.trim() || fullName.trim().length < 2) e.fullName = "Enter your full name.";
    if (!email.trim()) e.email = "Enter your email address.";
    else if (!EMAIL_RE.test(email.trim())) e.email = "Enter a valid email address.";
    if (!password) e.password = "Enter a password.";
    else if (password.length < 8) e.password = "Password must be at least 8 characters.";
    if (!confirmPassword) e.confirmPassword = "Confirm your password.";
    else if (confirmPassword !== password) e.confirmPassword = "Passwords do not match.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    setFormError("");
    if (!validate()) return;
    setLoading(true);
    try {
      await base44.auth.register({ email: email.trim(), password });
      toast({ title: "Account created", description: "Check your email for the verification code." });
      setShowOtp(true);
    } catch (err) {
      setFormError(
        "We couldn't complete your registration. Please contact your system administrator if you need access."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    setFormError("");
    setLoading(true);
    try {
      const result = await base44.auth.verifyOtp({ email: email.trim(), otpCode });
      if (result?.access_token) base44.auth.setToken(result.access_token);
      try {
        await base44.auth.updateMe({ display_name: fullName.trim() });
      } catch {
        /* best-effort: account is already created */
      }
      try {
        await base44.functions.invoke('userProfileSync', { display_name: fullName.trim(), overwrite: true });
      } catch {
        /* best-effort: profile sync can complete on next sign-in */
      }
      const me = await base44.auth.me();
      const home = roleHome(me?.role);
      const returnTo = safeReturnTo();
      toast({ title: "Email verified", description: "Welcome to ROSE." });
      window.location.href = returnTo && returnTo !== "/" ? returnTo : home;
    } catch (err) {
      setFormError("Invalid or expired verification code. Please try again or resend the code.");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setFormError("");
    try {
      await base44.auth.resendOtp(email.trim());
      toast({ title: "Code sent", description: "Check your email for the new code." });
    } catch (err) {
      setFormError("Could not resend the code. Please try again shortly.");
    }
  };

  const handleGoogle = () => base44.auth.loginWithProvider("google", safeReturnTo());

  if (showOtp) {
    return (
      <AuthLayout
        icon={CheckCircle2}
        accent="rose"
        title="Verify your email"
        subtitle={`We sent a 6-digit code to ${email.trim()}`}
      >
        {formError && (
          <div className="mb-4 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">{formError}</div>
        )}
        <div className="flex justify-center mb-6">
          <InputOTP
            maxLength={6}
            value={otpCode}
            onChange={setOtpCode}
            autoFocus
            autoComplete="one-time-code"
          >
            <InputOTPGroup>
              <InputOTPSlot index={0} />
              <InputOTPSlot index={1} />
              <InputOTPSlot index={2} />
              <InputOTPSlot index={3} />
              <InputOTPSlot index={4} />
              <InputOTPSlot index={5} />
            </InputOTPGroup>
          </InputOTP>
        </div>
        <Button
          className="w-full h-12 font-medium bg-rose-600 hover:bg-rose-700"
          onClick={handleVerify}
          disabled={loading || otpCode.length < 6}
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Verifying...
            </>
          ) : (
            "Verify"
          )}
        </Button>
        <p className="text-center text-sm text-muted-foreground mt-4">
          Didn't receive the code?{" "}
          <button onClick={handleResend} className="text-rose-600 font-medium hover:underline">
            Resend
          </button>
        </p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      icon={UserPlus}
      accent="rose"
      title="Create your ROSE account"
      subtitle="Set up your account to access the Outreach & Demand Planning System"
      footer={
        <>
          Already have an account?{" "}
          <Link
            to={"/login" + (safeReturnTo() !== "/" ? "?returnTo=" + encodeURIComponent(safeReturnTo()) : "")}
            className="text-rose-600 font-medium hover:underline"
          >
            Log in
          </Link>
        </>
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

      {formError && (
        <div className="mb-4 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">{formError}</div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="space-y-2">
          <Label htmlFor="fullName">Full Name</Label>
          <div className="relative">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
            <Input
              id="fullName"
              type="text"
              autoComplete="name"
              autoFocus
              placeholder="Your full name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={`pl-10 h-12 ${errors.fullName ? "border-destructive focus-visible:ring-destructive" : ""}`}
            />
          </div>
          {errors.fullName && <p className="text-xs text-destructive">{errors.fullName}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={`pl-10 h-12 ${errors.email ? "border-destructive focus-visible:ring-destructive" : ""}`}
            />
          </div>
          {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
        </div>
        <PasswordInput
          id="password"
          label="Password"
          value={password}
          onChange={setPassword}
          placeholder="At least 8 characters"
          autoComplete="new-password"
          showStrength
          error={errors.password}
          required
        />
        <PasswordInput
          id="confirm"
          label="Confirm Password"
          value={confirmPassword}
          onChange={setConfirmPassword}
          placeholder="Re-enter your password"
          autoComplete="new-password"
          error={errors.confirmPassword}
          required
        />
        <Button type="submit" className="w-full h-12 font-medium bg-rose-600 hover:bg-rose-700" disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Creating account...
            </>
          ) : (
            "Create your ROSE account"
          )}
        </Button>
      </form>
    </AuthLayout>
  );
}