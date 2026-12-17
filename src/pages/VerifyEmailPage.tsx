import { useAuthActions } from "@convex-dev/auth/react";
import { Loader2, Shield } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { pathAfterAuth } from "@/lib/selectedPlan";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useNoIndex } from "@/seo/PageMeta";

export function VerifyEmailPage() {
  useNoIndex();
  const { signIn } = useAuthActions();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const email = params.get("email") || "";
  const code = params.get("code") || "";
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (!email || !code || started.current) return;
    started.current = true;
    setLoading(true);
    const formData = new FormData();
    formData.set("email", email);
    formData.set("code", code);
    formData.set("flow", "email-verification");
    signIn("password", formData)
      .then(() => navigate(pathAfterAuth()))
      .catch(() => {
        setError("That verification link is invalid or expired. Enter the code from the email.");
        setLoading(false);
      });
  }, [code, email, navigate, signIn]);

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4" style={{ background: "#0B1B2B" }}>
      <div className="w-full max-w-md rounded-2xl p-8" style={{ background: "#0F2A42" }}>
        <div className="text-center mb-6">
          <Shield className="size-8 mx-auto text-cyan-400 mb-3" />
          <h1 className="text-2xl font-bold text-white">Verify your email</h1>
          <p className="text-slate-400 text-sm mt-2">
            {email ? `Confirming ${email}` : "Open the link in your verification email."}
          </p>
        </div>
        {loading && (
          <p className="text-cyan-300 text-sm flex items-center justify-center gap-2">
            <Loader2 className="size-4 animate-spin" /> Checking your code
          </p>
        )}
        {error && <p className="text-sm text-red-300 mb-4">{error}</p>}
        <form
          className="space-y-4"
          onSubmit={async (event) => {
            event.preventDefault();
            setLoading(true);
            setError("");
            const formData = new FormData(event.currentTarget);
            formData.set("flow", "email-verification");
            try {
              await signIn("password", formData);
              navigate(pathAfterAuth());
            } catch {
              setError("Invalid or expired code.");
              setLoading(false);
            }
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" autoComplete="email" defaultValue={email} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="code">Code</Label>
            <Input id="code" name="code" autoComplete="one-time-code" defaultValue={code} required />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>Verify and continue</Button>
        </form>
        <p className="text-center text-sm text-slate-400 mt-4">
          <Link to="/signup" className="text-cyan-400">Back to sign up</Link>
        </p>
      </div>
    </div>
  );
}
