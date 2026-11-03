import React, { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Lock, Loader2, AlertTriangle, ArrowLeft, CheckCircle2 } from "lucide-react";
import AuthLayout from "@/components/AuthLayout";
import PasswordInput from "@/components/auth/PasswordInput";

const ROSE_LOGO = "https://media.base44.com/images/public/6ace57880c58e68931f0779d/30ced1e02_logo.png";

function isTokenError(err) {
  const status = err?.status;
  const msg = (err?.message || "").toLowerCase();
  return (
    status === 400 ||
    status === 401 ||
    status === 403 ||
    msg.includes("token") ||
    msg.includes("expired") ||
    msg.includes("invalid")
  );
}

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const resetToken = searchParams.get("token");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [invalidToken, setInvalidToken] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    setLoading(true);
    try {
      await base44.auth.resetPassword({ resetToken, newPassword });
      setSuccess(true);
    } catch (err) {
      if (isTokenError(err)) {
        setInvalidToken(true);
      } else {
        setError(err.message || "Failed to reset password");
      }
    } finally {
      setLoading(false);
    }
  };

  // Missing, expired, or invalid reset link
  if (!resetToken || invalidToken) {
    return (
      <AuthLayout
        logo={ROSE_LOGO}
        icon={AlertTriangle}
        titleClass="text-2xl"
        title="Invalid or expired link"
        subtitle="This password reset link is no longer valid"
        footer={
          <Link to="/forgot-password" className="text-rose-600 font-medium hover:underline">
            Request a new link
          </Link>
        }
      >
        <div className="text-center space-y-6">
          <p className="text-sm text-foreground">
            Reset links are single-use and expire for security. Please request a new password reset email.
          </p>
          <Button asChild variant="outline" className="w-full h-12">
            <Link to="/forgot-password">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Request a new link
            </Link>
          </Button>
        </div>
      </AuthLayout>
    );
  }

  // Success
  if (success) {
    return (
      <AuthLayout
        logo={ROSE_LOGO}
        icon={CheckCircle2}
        titleClass="text-2xl"
        title="Password updated"
        subtitle="Your password has been reset successfully"
      >
        <div className="text-center space-y-6">
          <p className="text-sm text-foreground">
            Password updated successfully. You can now log in with your new password.
          </p>
          <Button asChild className="w-full h-12 font-medium bg-rose-600 hover:bg-rose-700">
            <Link to="/login">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Log in
            </Link>
          </Button>
        </div>
      </AuthLayout>
    );
  }

  // New password form
  return (
    <AuthLayout
      logo={ROSE_LOGO}
      icon={Lock}
      titleClass="text-2xl"
      title="New password"
      subtitle="Enter your new password below"
      footer={
        <Link to="/login" className="text-rose-600 font-medium hover:underline">
          <ArrowLeft className="w-3 h-3 inline mr-1" />
          Back to log in
        </Link>
      }
    >
      {error && (
        <div className="mb-4 p-3 rounded-lg bg-destructive/10 text-destructive text-sm" role="alert">
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <PasswordInput
          id="password"
          label="New Password"
          value={newPassword}
          onChange={setNewPassword}
          autoComplete="new-password"
          placeholder="At least 8 characters"
          required
          showStrength
        />
        <PasswordInput
          id="confirm"
          label="Confirm New Password"
          value={confirmPassword}
          onChange={setConfirmPassword}
          autoComplete="new-password"
          placeholder="Re-enter your password"
          required
          error={confirmPassword && confirmPassword !== newPassword ? "Passwords do not match" : ""}
        />
        <Button type="submit" className="w-full h-12 font-medium bg-rose-600 hover:bg-rose-700" disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Resetting...
            </>
          ) : (
            "Reset password"
          )}
        </Button>
      </form>
    </AuthLayout>
  );
}