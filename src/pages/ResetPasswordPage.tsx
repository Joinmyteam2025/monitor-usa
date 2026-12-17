import { useAuthActions } from "@convex-dev/auth/react";
import { Loader2, Shield } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useNoIndex } from "@/seo/PageMeta";

export function ResetPasswordPage() {
  useNoIndex();
  const { signIn } = useAuthActions();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const initialEmail = params.get("email") || "";
  const initialCode = params.get("code") || "";
  const [step, setStep] = useState<"request" | "password">(
    initialEmail && initialCode ? "password" : "request",
  );
  const [email, setEmail] = useState(initialEmail);
  const [code] = useState(initialCode);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4" style={{ background: "#0B1B2B" }}>
      <div className="w-full max-w-md rounded-2xl p-8" style={{ background: "#0F2A42" }}>
        <div className="text-center mb-6">
          <Shield className="size-8 mx-auto text-cyan-400 mb-3" />
          <h1 className="text-2xl font-bold text-white">Reset password</h1>
          <p className="text-slate-400 text-sm mt-2">
            {step === "request"
              ? "We email you a code and a link to set a new password."
              : "Choose a new password. You will be signed in when it saves."}
          </p>
        </div>
        {error && <p className="text-sm text-red-300 mb-4">{error}</p>}
        {step === "request" ? (
          <form
            className="space-y-4"
            onSubmit={async (event) => {
              event.preventDefault();
              setLoading(true);
              setError("");
              const formData = new FormData(event.currentTarget);
              const nextEmail = String(formData.get("email") || "");
              formData.set("flow", "reset");
              try {
                await signIn("password", formData);
                setEmail(nextEmail);
                setStep("password");
              } catch {
                setError("Could not send the reset email. Check that email sending is configured, then try again.");
              } finally {
                setLoading(false);
              }
            }}
          >
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" autoComplete="email" defaultValue={email} required />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading && <Loader2 className="size-4 animate-spin" />}
              Email reset link
            </Button>
          </form>
        ) : (
          <form
            className="space-y-4"
            onSubmit={async (event) => {
              event.preventDefault();
              setLoading(true);
              setError("");
              const formData = new FormData(event.currentTarget);
              formData.set("email", email);
              formData.set("code", String(formData.get("code") || code));
              formData.set("flow", "reset-verification");
              try {
                await signIn("password", formData);
                navigate("/dashboard");
              } catch {
                setError("That code is invalid or expired. Request a new reset email.");
                setLoading(false);
              }
            }}
          >
            <div className="space-y-2">
              <Label htmlFor="code">Code from the email</Label>
              <Input id="code" name="code" autoComplete="one-time-code" defaultValue={code} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="newPassword">New password</Label>
              <Input id="newPassword" name="newPassword" type="password" autoComplete="new-password" minLength={6} required />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading && <Loader2 className="size-4 animate-spin" />}
              Save password and sign in
            </Button>
          </form>
        )}
        <p className="text-center text-sm text-slate-400 mt-4">
          <Link to="/login" className="text-cyan-400">Back to sign in</Link>
        </p>
      </div>
    </div>
  );
}
