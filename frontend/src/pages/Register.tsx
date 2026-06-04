// src/pages/Register.tsx
import React from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import BrandLogo from "@/components/brand/BrandLogo";
import AppleIcon from "@/components/icons/AppleIcon";
import GoogleIcon from "@/components/icons/GoogleIcon";

export default function RegisterPage() {
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");

  const [showPassword, setShowPassword] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const navigate = useNavigate();
  const location = useLocation();

  const apiBase = (import.meta as any).env?.VITE_API_URL || "http://localhost:8000";

  // Optionally, could check /auth/me to redirect if already logged in

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim()) return setError("Please enter your name.");
    if (!email.trim()) return setError("Please enter your email.");
    if (password.length < 6) return setError("Password must be at least 6 characters.");
    if (password !== confirm) return setError("Passwords do not match.");

    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/users/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          email: email,
          password: password,
        }),
      });

      console.log("← register status:", res.status, res.statusText);

      if (!res.ok) {
        const msg = await res.text();
        // Часто бек вернёт 400/409 — показываем текст
        throw new Error(msg || `HTTP ${res.status}`);
      }

      // If registration is successful, log in the user automatically
      const formData = new URLSearchParams();
      formData.append("username", email);
      formData.append("password", password);
      const loginRes = await fetch(`${apiBase}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: formData,
      });
      if (!loginRes.ok) {
        const msg = await loginRes.text();
        throw new Error(`Registration succeeded but login failed: ${msg || `HTTP ${loginRes.status}`}`);
      }
      const loginData = await loginRes.json();
      // Store tokens in localStorage
      if (loginData.access_token) {
        localStorage.setItem("access_token", loginData.access_token);
      }
      if (loginData.refresh_token) {
        localStorage.setItem("refresh_token", loginData.refresh_token);
      }
      navigate("/app", { replace: true });
    } catch (err: any) {
      console.error("❌ Register error:", err);
      setError(err?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[url('/login_background.jpg')] bg-cover bg-center">
      <div className="absolute inset-0 bg-gradient-to-b from-black/40 to-black/20 pointer-events-none" />
      <div className="absolute top-4 left-4 z-30 text-white pointer-events-auto">
        <BrandLogo to="/" showWordmark={false} size={36} />
      </div>

      <div className="relative z-10 flex min-h-screen items-center justify-center px-4">
        <div className="w-full max-w-md">
          <div className="rounded-2xl border border-white/40 bg-white/70 p-6 shadow-xl backdrop-blur-md">
            <h2 className="mb-1 text-center text-2xl font-semibold">Create your account</h2>
            <p className="mb-6 text-center text-xs text-gray-600">
              Built for freelancers and small teams
            </p>

            {error && (
              <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Full name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your name"
                  autoComplete="name"
                  required
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none ring-offset-2 transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/40"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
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
                    placeholder="Minimum 6 characters"
                    autoComplete="new-password"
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

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Confirm password</label>
                <input
                  type={showPassword ? "text" : "password"}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  autoComplete="new-password"
                  required
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none ring-offset-2 transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/40"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-gradient-to-r from-blue-600 via-indigo-600 to-fuchsia-600 py-2.5 text-white shadow-lg shadow-indigo-200 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Creating account…" : "Create account"}
              </button>
            </form>



            <div className="mt-4 text-center text-sm text-gray-600">
              Already have an account?{" "}
              <Link to="/login" className="font-semibold text-indigo-700 underline underline-offset-4 hover:text-indigo-900">
                Sign in
              </Link>
            </div>
          </div>

          <div className="mt-6 text-center text-xs text-gray-500">
            By creating an account you agree to our{" "}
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
