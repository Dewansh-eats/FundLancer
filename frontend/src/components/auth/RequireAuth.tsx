// components/auth/RequireAuth.tsx
import { Navigate, useLocation } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";

function isExpired(token: string): boolean {
  try {
    const [, payload] = token.split(".");
    if (!payload) return true;
    const json = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
    const exp = typeof json.exp === 'number' ? json.exp * 1000 : 0;
    return Date.now() >= exp;
  } catch {
    return true;
  }
}

export default function RequireAuth({ children }: { children: JSX.Element }) {
  const location = useLocation();
  const [verifying, setVerifying] = useState(true);
  const [valid, setValid] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    if (!token || isExpired(token)) {
      localStorage.removeItem("access_token");
      setValid(false);
      setVerifying(false);
      return;
    }
    // Quick server validation to avoid flicker with revoked/invalid tokens
    (async () => {
      try {
        await api.get("/users/me");
        setValid(true);
      } catch {
        localStorage.removeItem("access_token");
        setValid(false);
      } finally {
        setVerifying(false);
      }
    })();
  }, [location.pathname]);

  if (verifying) {
    return <div style={{ padding: 24 }}>Loading…</div>;
  }

  if (!valid) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}
