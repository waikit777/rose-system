import React, { useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Mail, ArrowLeft, Loader2 } from "lucide-react";
import AuthLayout from "@/components/AuthLayout";

const ROSE_LOGO = "https://media.base44.com/images/public/6ace57880c58e68931f0779d/30ced1e02_logo.png";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await base44.auth.resetPasswordRequest(email);
    } catch {
      // Privacy-safe: always show the same confirmation regardless of outcome
    } finally {
      setLoading(false);
      setSent(true);
    }
  };

  return (
    <AuthLayout
      logo={ROSE_LOGO}
      icon={Mail}
      title="Reset password"
      subtitle="We'll send you a link to reset it"
      titleClass="text-2xl"
      footer={
        <Link to="/login" className="text-rose-600 font-medium hover:underline">
          <ArrowLeft className="w-3 h-3 inline mr-1" />
          Back to log in
        </Link>
      }
    >
      {sent ? (
        <div className="text-center space-y-6">
          <p className="text-sm text-foreground">
            If an account exists for this email address, a password reset link has been sent.
          </p>
          <Button asChild variant="outline" className="w-full h-12">
            <Link to="/login">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to log in
            </Link>
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email address</Label>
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
          <Button type="submit" className="w-full h-12 font-medium bg-rose-600 hover:bg-rose-700" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Sending...
              </>
            ) : (
              "Send reset link"
            )}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}