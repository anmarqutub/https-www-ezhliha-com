import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { claimSession, verifySession, heartbeat } from "@/lib/session.functions";
import { toast } from "sonner";
import { sharingMessage } from "@/lib/device-policy";
import { AccountAccessMessage } from "@/components/AccountAccessMessage";

type Role = "admin" | "user";

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  roles: Role[];
  isAdmin: boolean;
  loading: boolean;
  accessError: string | null;
  clearAccessError: () => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const SID_KEY = "lov_device_sid";

function getOrCreateDeviceSid(): string {
  try {
    let sid = localStorage.getItem(SID_KEY);
    if (!sid) {
      sid = (crypto.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now());
      localStorage.setItem(SID_KEY, sid);
    }
    return sid;
  } catch {
    return Math.random().toString(36).slice(2) + Date.now();
  }
}


export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [accessError, setAccessError] = useState<string | null>(null);
  const claim = useServerFn(claimSession);
  const verify = useServerFn(verifySession);
  const beat = useServerFn(heartbeat);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const beatRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const kickedRef = useRef(false);
  // Self-claim is only allowed briefly after mount/sign-in, so an admin
  // "delete device" later is never silently undone by the poller.
  const claimGraceRef = useRef(Date.now() + 60000);

  useEffect(() => {
    let active = true;
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      // Keep the session hidden until its device has been checked. Never show
      // protected content briefly and then bounce a rejected device back.
      if (s?.user && (event === "SIGNED_IN" || event === "INITIAL_SESSION")) {
        setLoading(true);
        kickedRef.current = false;
        claimGraceRef.current = Date.now() + 60000;
        setTimeout(async () => {
          try {
            const res = await claim({ data: { sessionId: getOrCreateDeviceSid() } });
            if (!active) return;
            if (res.status === "pending") {
              kickedRef.current = true;
              stopPolling(); stopHeartbeat();
              const msg = sharingMessage(res);
              setAccessError(msg); setSession(null);
              toast.error(<AccountAccessMessage message={msg} />, { duration: 10000 });
              await supabase.auth.signOut({ scope: "local" });
              return;
            }
            setAccessError(null);
            await fetchRoles(s.user.id);
            if (!active || kickedRef.current) return;
            setSession(s); startHeartbeat();
          } catch {
            if (!active) return;
            setAccessError("تعذّر التحقق من أجهزة حسابك، حاولي تسجيل الدخول مرة ثانية.");
            setSession(null);
            await supabase.auth.signOut({ scope: "local" });
          } finally {
            if (active) setLoading(false);
          }
        }, 0);
      } else if (!s) {
        setSession(null); setRoles([]); setLoading(false);
        stopPolling(); stopHeartbeat();
      } else {
        setSession((current) => current ? s : null);
      }
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
      stopPolling();
      stopHeartbeat();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function fetchRoles(userId: string) {
    const { data } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId);
    const rs = (data ?? []).map((r) => r.role as Role);
    setRoles(rs);
    // Start single-session enforcement only for non-admin users
    if (!rs.includes("admin")) {
      startPolling();
    } else {
      stopPolling();
    }
  }

  function startPolling() {
    if (pollRef.current) return;
    const tick = async () => {
      if (kickedRef.current) return;
      try {
        const sid = getOrCreateDeviceSid();
        let res = await verify({ data: { sessionId: sid } });
        // "revoked" can simply mean the device row isn't there yet: the
        // claimSession call from SIGNED_IN may still be in flight, or the
        // session was hydrated without a SIGNED_IN event (cleared storage,
        // new browser profile). Claim once, then re-verify before kicking.
        if (
          !res.valid && !res.admin &&
          (res as { status?: string }).status === "revoked" &&
          Date.now() < claimGraceRef.current
        ) {
          try {
            const claimed = await claim({ data: { sessionId: sid } });
            if (claimed?.status === "approved" || claimed?.status === "admin") {
              res = await verify({ data: { sessionId: sid } });
            } else if (claimed?.status === "pending") {
              res = { valid: false, admin: false, ...claimed };
            }
          } catch {
            return; /* network blip — retry next tick */
          }
        }
        if (!res.valid && !res.admin) {
          kickedRef.current = true;
          stopPolling();
          const msg = res.status === "pending"
            ? sharingMessage(res)
            : "تم إلغاء الوصول من هذا الجهاز.";
          setAccessError(msg); setSession(null);
          stopHeartbeat();
          toast.error(<AccountAccessMessage message={msg} />);
          await supabase.auth.signOut({ scope: "local" });
        }
      } catch {
        /* network blip — ignore */
      }
    };

    // immediate check, then every 20s
    tick();
    pollRef.current = setInterval(tick, 20000);
  }

  function stopPolling() {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }

  function startHeartbeat() {
    if (beatRef.current) return;
    const tick = async () => {
      try {
        const res = await beat();
        if (res?.suspended && !kickedRef.current) {
          kickedRef.current = true;
          stopHeartbeat();
          stopPolling();
          toast.error("حسابك معلّق حالياً، تواصلي معنا عشان نساعدك.");
          await supabase.auth.signOut();
        }
      } catch {
        /* network blip — ignore */
      }
    };
    tick();
    beatRef.current = setInterval(tick, 60000);
  }

  function stopHeartbeat() {
    if (beatRef.current) {
      clearInterval(beatRef.current);
      beatRef.current = null;
    }
  }


  const value: AuthContextValue = {
    session,
    user: session?.user ?? null,
    roles,
    isAdmin: roles.includes("admin"),
    loading,
    accessError,
    clearAccessError: () => setAccessError(null),
    signOut: async () => {
      // Logging out must not turn this same browser into a new device.
      await supabase.auth.signOut();
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
