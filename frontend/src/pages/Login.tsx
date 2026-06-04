// src/pages/Login.tsx
import React from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import AppleIcon from "@/components/icons/AppleIcon";
import GoogleIcon from "@/components/icons/GoogleIcon";
import BrandLogo from "@/components/brand/BrandLogo";

export default function LoginPage() {
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const navigate = useNavigate();
  const location = useLocation();

  const apiBase = (import.meta as any).env?.VITE_API_URL ?? "http://localhost:8000";

  // If already logged in, return user to where they tried to go or to /app
  React.useEffect(() => {
    const token = window.localStorage.getItem("access_token");
    if (token) {
      const from = (location.state as any)?.from?.pathname;
      const redirectTo =
        typeof from === "string" && from.startsWith("/app") ? from : "/app";
      navigate(redirectTo, { replace: true });
    }
    // We intentionally omit deps to avoid redirect loops after setting token.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    // build the form body for OAuth2PasswordRequestForm
    const body = new URLSearchParams({
      username: email,
      password: password,
    });

    try {
      const res = await fetch(`${apiBase}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
      });

      // Debug logs
      console.log("← status:", res.status, res.statusText);

      if (!res.ok) {
        const msg = await res.text();
        throw new Error(msg || `HTTP ${res.status}`);
      }

      // The backend returns { access_token, token_type }
      const data = await res.json();
      if (!data?.access_token) {
        throw new Error("No access_token in response");
      }

      window.localStorage.setItem("access_token", data.access_token);
      console.log("🏷️  Token saved to localStorage");

      const from = (location.state as any)?.from?.pathname;
      const redirectTo =
        typeof from === "string" && from.startsWith("/app") ? from : "/app";
      navigate(redirectTo, { replace: true });
    } catch (err) {
      console.error("❌ Login error:", err);
      setError(err?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[url('/login_background.jpg')] bg-cover bg-center">
      <div className="absolute inset-0 bg-gradient-to-b from-black/40 to-black/20 pointer-events-none" />
      {/* Brand */}
      <div className="absolute top-4 left-4 z-30 text-white pointer-events-auto">
        <BrandLogo to="/" showWordmark={false} size={36} />
      </div>

      <div className="relative z-10 flex min-h-screen items-center justify-center px-6">
        <div className="w-full max-w-md">

          <div className="rounded-2xl border border-white/40 bg-white/70 p-6 shadow-xl backdrop-blur-md">
            <h2 className="mb-1 text-center text-2xl font-semibold">Welcome back</h2>
            <p className="mb-6 text-center text-xs text-gray-600">
              Built for freelancers and small teams
            </p>

            {error && (
              <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none ring-offset-2 transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/40"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 pr-10 outline-none ring-offset-2 transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/40"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute inset-y-0 right-2 my-auto inline-flex h-8 w-8 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    tabIndex={-1}
                  >
                    {showPassword ? (
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M3 3l18 18M10.584 10.587A2 2 0 0113.414 13.42M9.88 4.64A9.76 9.76 0 0112 4.5c5.523 0 10 4.5 10 7.5-.404 1.142-1.545 3.157-3.73 4.93M6.8 6.8C4.327 8.22 2.79 10.12 2 12c0 3 4.477 7.5 10 7.5 1.252 0 2.447-.207 3.553-.587" />
                      </svg>
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M2 12c0 3 4.477 7.5 10 7.5S22 15 22 12 17.523 4.5 12 4.5 2 9 2 12z" />
                        <circle cx="12" cy="12" r="3" strokeWidth="1.5" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-gradient-to-r from-blue-600 via-indigo-600 to-fuchsia-600 py-2.5 text-white shadow-lg shadow-indigo-200 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Signing in…" : "Sign in"}
              </button>
            </form>

            {/* OAuth providers (UI only for now) */}
            <div className="mt-6">
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-white/50" />
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="bg-white/70 px-2 text-gray-600">Or continue with</span>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  className="inline-flex items-center justify-center gap-3 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-800 shadow-sm transition hover:shadow focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  aria-label="Google"
                  title="Google"
                >
                  <GoogleIcon />
                  <span>Google</span>
                </button>
                <button
                  type="button"
                  className="inline-flex items-center justify-center gap-3 rounded-lg border border-black bg-black px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-black/90 focus:outline-none focus:ring-2 focus:ring-white/30"
                  aria-label="Apple"
                  title="Apple"
                >
                  <img src="/apple-logo.svg" alt="Apple" className="h-4 w-4" />
                  <span>Apple</span>
                </button>
              </div>
            </div>

            <div className="mt-4 text-center text-xs text-gray-400">
              Test with <span className="font-medium text-gray-500">test@example.com / 123456</span>
            </div>

            {/* Registration prompt */}
            <div className="mt-6 text-center">
              <p className="text-xs text-gray-500">
                Don't have an account?{" "}
                <Link
                  to="/register"
                  className="font-semibold bg-gradient-to-r from-blue-600 via-indigo-600 to-fuchsia-600 bg-clip-text text-transparent hover:brightness-125 transition"
                >
                  Register
                </Link>
              </p>
            </div>
          </div>

          {/* Footer links */}
          <div className="mt-6 text-center text-xs text-gray-500">
            By continuing you agree to our{" "}
            <a className="font-medium text-gray-700 underline underline-offset-4 hover:text-gray-900" href="#">
              Terms
            </a>{" "}
            &amp;{" "}
            <a className="font-medium text-gray-700 underline underline-offset-4 hover:text-gray-900" href="#">
              Privacy
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
