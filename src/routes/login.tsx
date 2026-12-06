import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { AuthShell } from "./signup";
import { AccountAccessMessage } from "@/components/AccountAccessMessage";

export const Route = createFileRoute("/login")({
  component: LoginPage,
  head: () => ({ meta: [
    { title: "تسجيل الدخول — إزهليها" },
    { name: "description", content: "سجّلي دخولك لحساب إزهليها." },
    { property: "og:title", content: "تسجيل الدخول — إزهليها" },
    { property: "og:description", content: "سجّلي دخولك لحساب إزهليها." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
});

function LoginPage() {
  const navigate = useNavigate();
  const { session, isAdmin, loading, accessError, clearAccessError } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && session) navigate({ to: isAdmin ? "/admin" : "/" });
  }, [session, isAdmin, loading, navigate]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    clearAccessError();
    setSubmitting(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setSubmitting(false);
    if (error) {
      setError(/invalid login credentials/i.test(error.message) ? "الإيميل أو كلمة المرور غلط، تأكدي منها وجربي مرة ثانية." : /email not confirmed/i.test(error.message) ? "الإيميل ما تأكد للحين." : error.message);
      return;
    }
  }

  return (
    <AuthShell title="تسجيل الدخول" sub="هلا بعودتك.. إزهليها بانتظارك 🤍">
      <form onSubmit={onSubmit} className="auth-form">
        <label className="auth-field">
          <span>البريد الإلكتروني</span>
          <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@email.com" />
        </label>
        <label className="auth-field">
          <span>كلمة المرور</span>
          <input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
        </label>
        {(accessError || error) && <div role="alert" className="auth-error"><AccountAccessMessage message={accessError || error || ""} /></div>}
        <button className="auth-btn" disabled={submitting}>{submitting ? "..." : "تسجيل الدخول"}</button>
        <div className="auth-switch" style={{ textAlign: "center" }}>
          <Link to="/forgot-password">نسيت كلمة المرور؟</Link>
        </div>
        <div className="auth-switch">
          ما عندك حساب؟ <Link to="/signup">سجّلي الآن</Link>
        </div>
      </form>
    </AuthShell>
  );
}
