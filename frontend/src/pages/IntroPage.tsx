import { Link, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Check, LineChart, Shield, Zap, Timer, Activity, Wallet, FolderKanban, FileText, Layers, Rocket, Lock, Sparkles } from "lucide-react";
import BrandLogo from "@/components/brand/BrandLogo";

/**
 * Public introduction (landing) page styled to match Login look & feel.
 * - Uses the same hero background image and glass card.
 * - Clean fintech vibe with gradient CTA and simple header.
 */
export default function IntroPage() {
  const navigate = useNavigate();
  const [active, setActive] = useState<string>("features");
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxSrc, setLightboxSrc] = useState<string>("");
  const [lightboxAlt, setLightboxAlt] = useState<string>("");
  const featuresRef = useRef<HTMLElement | null>(null);
  const pricingRef = useRef<HTMLElement | null>(null);

  // Optional: auto-redirect authenticated users to their profile
  // useEffect(() => {
  //   const token = localStorage.getItem("access_token");
  //   if (token) navigate("/profile", { replace: true });
  // }, [navigate]);

  return (
    <div className="relative min-h-screen overflow-hidden bg-[url('/login_background.jpg')] bg-cover bg-center">
      <div className="absolute inset-0 bg-gradient-to-b from-black/40 to-black/20 pointer-events-none" />
      {/* Subtle animated blobs */}
      <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-gradient-to-br from-fuchsia-400/30 via-indigo-400/20 to-blue-400/20 blur-3xl animate-pulse" />
      <div className="pointer-events-none absolute bottom-0 right-0 h-80 w-80 translate-x-1/4 translate-y-1/4 rounded-full bg-gradient-to-tr from-emerald-400/20 via-teal-400/20 to-cyan-400/20 blur-3xl animate-pulse" />

      {/* Top nav */}
      <header className="relative z-10">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 text-white">
          <BrandLogo to="/" />
          <nav className="flex items-center gap-4 text-sm">
            <Link to="/about" className="hover:underline">About</Link>
            <Link to="/contact" className="hover:underline">Contact</Link>
            <Link
              to="/login"
              className="rounded-md border border-white/50 px-3 py-1.5 transition-colors hover:bg-white hover:text-black"
            >
              Login
            </Link>
            <Link to="/register" className="rounded-md bg-white/90 px-3 py-1.5 text-black">Sign up</Link>
          </nav>
        </div>
      </header>

      {/* Section pills removed per request */}

      {/* Hero */}
      <section className="relative z-10 mx-auto max-w-6xl px-4 pt-16 pb-24 text-white">
        <Badge className="bg-white/80 text-black">New: Snapshot‑driven quotes</Badge>
        <h1 className="mt-4 text-4xl md:text-6xl font-extrabold leading-tight">
          Smarter pricing,
          <span className="block bg-gradient-to-r from-blue-400 via-indigo-300 to-fuchsia-300 bg-clip-text text-transparent">
            faster decisions.
          </span>
        </h1>
        <p className="mt-4 max-w-2xl text-white/90">
          Predict fair rates, generate quotes, and save snapshots — all in one calm, fast interface. Built for freelancers and small teams.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link to="/login">
            <Button size="lg" className="h-12 px-6 bg-white text-black hover:bg-white/90">Start now</Button>
          </Link>
        </div>
      </section>

      {/* Features */}
      <ActiveObserver setActive={setActive} refs={[
        { id: 'features', ref: featuresRef },
        { id: 'pricing', ref: pricingRef },
      ]} />
      <section id="features" ref={featuresRef as any} className="relative z-10 mx-auto max-w-6xl px-4 pb-16 scroll-mt-24">
        <h2 className="mb-6 text-3xl md:text-4xl font-extrabold tracking-tight">
          <span className="bg-gradient-to-r from-sky-300 via-blue-200 to-sky-400 bg-clip-text text-transparent">
            Features
          </span>
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { icon: <Zap className="h-5 w-5"/>, title: "Pricing calculator", slug: "pricing", fallback: "/anim-pricing.svg", desc: "Predict fair hourly rates with calibrated min‑med‑max quotes." },
            { icon: <Wallet className="h-5 w-5"/>, title: "Expenses & money", slug: "expenses", fallback: "/anim-expenses.svg", desc: "Track expenses and cashflow to stay on top of finances." },
            { icon: <FolderKanban className="h-5 w-5"/>, title: "Project management", slug: "projects", fallback: "/anim-projects.svg", desc: "Organize projects, notes, and links in one place." },
            { icon: <Timer className="h-5 w-5"/>, title: "Time tracking", slug: "time", fallback: "/anim-time.svg", desc: "Capture billable time with a simple, focused UI." },
            { icon: <Activity className="h-5 w-5"/>, title: "Activity log", slug: "activity", fallback: "/anim-activity.svg", desc: "See what changed and when with lightweight logging." },
            { icon: <FileText className="h-5 w-5"/>, title: "Invoice generator", slug: "invoice", fallback: "/anim-invoice.svg", desc: "Create clean invoices instantly from your data." },
          ].map((f: any, i) => (
            <Reveal key={f.title} delayMs={i * 60}>
              <Card className="group border-white/40 bg-white/70 backdrop-blur transition-transform duration-300 hover:-translate-y-1 hover:shadow-xl">
                <CardContent className="p-0">
                  <div className="p-4">
                    <div className="flex items-center gap-2 text-sm text-gray-700">
                      {f.icon}
                      <span className="font-medium">{f.title}</span>
                    </div>
                    <p className="mt-1 text-xs text-gray-600">{f.desc}</p>
                  </div>
                  <div className="overflow-hidden rounded-b-xl border-t">
                    <FeatureImage
                      slug={f.slug}
                      fallback={f.fallback}
                      alt={`${f.title} preview`}
                      onOpen={(src) => { setLightboxSrc(src); setLightboxAlt(`${f.title} screenshot`); setLightboxOpen(true); }}
                    />
                  </div>
                </CardContent>
              </Card>
            </Reveal>
          ))}
        </div>
        {/* How it works */}
        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { icon: <Sparkles className="h-4 w-4"/>, title: "1. Add context", text: "Tell us about your work: domain, experience, portfolio, assumptions." },
            { icon: <LineChart className="h-4 w-4"/>, title: "2. Get a range", text: "We calibrate model output with market bands and show min‑med‑max." },
            { icon: <FileText className="h-4 w-4"/>, title: "3. Save & share", text: "Snapshots keep a trail of decisions and feed invoices with one click." },
          ].map((s, i) => (
            <Reveal key={s.title} delayMs={i * 80}>
              <Card className="border-white/40 bg-white/60 backdrop-blur transition-transform duration-300 hover:-translate-y-0.5">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 text-xs text-gray-700">{s.icon}<span className="font-semibold">{s.title}</span></div>
                  <p className="mt-2 text-sm text-gray-700">{s.text}</p>
                </CardContent>
              </Card>
            </Reveal>
          ))}
        </div>
        {/* Why FundLancer */}
        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="border-white/40 bg-white/70 backdrop-blur">
            <CardContent className="p-6">
              <div className="flex items-center gap-2 text-sm text-gray-700"><Layers className="h-4 w-4"/> <span className="font-medium">Built for real workflows</span></div>
              <ul className="mt-3 space-y-2 text-sm text-gray-700">
                <li className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4"/> Save every scenario with snapshots; re‑run when scope changes.</li>
                <li className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4"/> Generate quotes that map directly to invoices.</li>
                <li className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4"/> Keep projects tidy with notes, links, and activity.</li>
              </ul>
            </CardContent>
          </Card>
          <Card className="border-white/40 bg-white/70 backdrop-blur">
            <CardContent className="p-6">
              <div className="flex items-center gap-2 text-sm text-gray-700"><Lock className="h-4 w-4"/> <span className="font-medium">Private by design</span></div>
              <ul className="mt-3 space-y-2 text-sm text-gray-700">
                <li className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4"/> Your data is scoped to your account via JWT auth.</li>
                <li className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4"/> No surprises: export snapshots or remove with one click.</li>
                <li className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4"/> We only store what’s needed to deliver features you use.</li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Lightbox */}
      <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <DialogContent className="max-w-5xl bg-transparent border-0 p-0 shadow-none outline-none">
          <div className="w-full">
            <img
              src={lightboxSrc || "/placeholder.svg"}
              alt={lightboxAlt}
              className="w-full h-auto rounded-xl shadow-2xl animate-in fade-in-0 zoom-in-95 duration-200"
              onClick={() => setLightboxOpen(false)}
            />
          </div>
        </DialogContent>
      </Dialog>


      {/* Pricing teaser */}
      <section id="pricing" ref={pricingRef as any} className="relative z-10 mx-auto max-w-6xl px-4 pb-20 scroll-mt-24">
        <h2 className="mb-6 text-3xl md:text-4xl font-extrabold tracking-tight">
          <span className="bg-gradient-to-r from-sky-300 via-blue-200 to-sky-400 bg-clip-text text-transparent">
            Pricing
          </span>
        </h2>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-gray-900">
          {[
            {
              name: "Starter",
              price: "₹100",
              desc: "Perfect for new freelancers getting started",
              features: [
                "Up to 5 active projects",
                "Basic time tracking",
                "Simple invoicing",
                "Expense tracking",
                "Email support",
                "Basic templates",
              ],
            },
            {
              name: "Professional",
              price: "₹500",
              desc: "For established freelancers scaling their business",
              features: [
                "Unlimited projects",
                "Smart pricing engine",
                "Advanced time tracking",
                "Professional invoicing",
                "Revenue & expense analytics",
                "Client & project templates",
                "Multi-currency support",
                "Priority support",
                "Business analytics",
              ],
            },
            {
              name: "Agency",
              price: "₹100",
              desc: "For teams and agencies managing multiple clients",
              features: [
                "Everything in Professional",
                "Team collaboration",
                "Client portal access",
                "Advanced reporting",
                "Custom integrations",
                "Dedicated account manager",
                "API access",
                "White-label options",
              ],
            },
          ].map((p, i) => (
            <Card key={p.name} className="border-white/40 bg-white/80 backdrop-blur">
              <CardContent className="p-6">
                <div className="flex items-end justify-between">
                  <div>
                    <div className="text-sm text-gray-600">{p.name}</div>
                    <div className="text-3xl font-bold">{p.price}<span className="text-sm font-normal text-gray-500">/month</span></div>
                    <div className="text-xs text-gray-600 mt-1">{p.desc}</div>
                  </div>
                  {p.name === 'Professional' && <Badge className="bg-black text-white">Popular</Badge>}
                </div>
                <ul className="mt-4 space-y-2 text-sm text-gray-700">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-center gap-2">
                      <Check className="h-4 w-4"/>
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-6 text-right"><Link to="/register"><Button size="sm">Choose {p.name}</Button></Link></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Testimonials section removed per request */}

      {/* CTA */}
      <section className="relative z-10 mx-auto max-w-6xl px-4 pb-16">
        <div className="rounded-2xl border border-white/40 bg-white/70 p-6 backdrop-blur">
          <div className="flex flex-col items-start gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="text-sm text-gray-700">Ready to try?</div>
              <div className="text-xl font-semibold text-gray-900">Create an account and start quoting today.</div>
            </div>
            <div className="flex gap-2">
              <Link to="/register"><Button>Sign up</Button></Link>
              <Link to="/login"><Button variant="secondary">Login</Button></Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 mx-auto w-full px-6 py-6 text-center text-xs text-white/80">
        © {new Date().getFullYear()} FundLancer. All rights reserved.
      </footer>
    </div>
  );
}

// Track active section by scroll position
// Kept near file for simplicity; could be moved to a hook.
function useActiveSections(
  setActive: (id: string) => void,
  refs: { id: string; ref: React.RefObject<HTMLElement | null> }[]
) {
  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]) {
          const id = (visible[0].target as HTMLElement).id;
          if (id) setActive(id);
        }
      },
      { rootMargin: "-40% 0px -55% 0px", threshold: [0, 0.25, 0.5, 0.75, 1] }
    );
    refs.forEach(({ ref }) => {
      if (ref.current) obs.observe(ref.current);
    });
    return () => obs.disconnect();
  }, [setActive, refs.map((r) => r.ref.current).join(",")]);
}

function ActiveObserver({
  setActive,
  refs,
}: {
  setActive: (id: string) => void;
  refs: { id: string; ref: React.RefObject<HTMLElement | null> }[];
}) {
  // Wire section ids onto referenced nodes to ensure observer can read ids reliably
  useEffect(() => {
    refs.forEach(({ id, ref }) => {
      if (ref.current) ref.current.id = id;
    });
  }, [refs.map((r) => r.ref.current).join(",")]);
  useActiveSections(setActive, refs);
  return null;
}

// Simple reveal-on-scroll helper
function Reveal({ children, delayMs = 0 }: { children: React.ReactNode; delayMs?: number }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            setVisible(true);
            obs.disconnect();
          }
        });
      },
      { threshold: 0.15 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delayMs}ms` }}
      className={`transform-gpu transition-all duration-500 ease-out ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
      }`}
    >
      {children}
    </div>
  );
}

// FeatureImage tries to load a screenshot from /screens/<slug>.png, then .jpg, falls back to a provided asset
function FeatureImage({ slug, fallback, alt, onOpen }: { slug: string; fallback: string; alt: string; onOpen: (src: string) => void }) {
  const [src, setSrc] = useState<string>(`/screens/${slug}.png`);
  const tried = useRef<{ png: boolean; jpg: boolean; fallback: boolean }>({ png: true, jpg: false, fallback: false });

  return (
    <img
      src={src}
      alt={alt}
      className="h-40 w-full object-cover transition-transform duration-300 group-hover:scale-105 cursor-zoom-in"
      onError={() => {
        if (tried.current.png && !tried.current.jpg) {
          setSrc(`/screens/${slug}.jpg`);
          tried.current.jpg = true;
          return;
        }
        if (!tried.current.fallback) {
          setSrc(fallback || "/placeholder.svg");
          tried.current.fallback = true;
        }
      }}
      onClick={() => onOpen(src)}
      loading="lazy"
    />
  );
}
