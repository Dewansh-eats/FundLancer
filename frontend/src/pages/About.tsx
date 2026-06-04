import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Check } from "lucide-react";
import BrandLogo from "@/components/brand/BrandLogo";

export default function AboutPage() {
  return (
    <div className="relative min-h-screen bg-[url('/login_background.jpg')] bg-cover bg-center">
      <div className="absolute inset-0 bg-gradient-to-b from-black/40 to-black/20 pointer-events-none" />

      <header className="relative z-10">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 text-white">
          <BrandLogo to="/" />
          <nav className="flex items-center gap-4 text-sm">
            <Link to="/" className="hover:underline">Home</Link>
            <Link to="/contact" className="hover:underline">Contact</Link>
            <Link to="/login" className="rounded-md border border-white/50 px-3 py-1.5">Login</Link>
            <Link to="/register" className="rounded-md bg-white/90 px-3 py-1.5 text-black">Sign up</Link>
          </nav>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-4 py-12 space-y-12 text-white">
        <section className="space-y-3">
          <Badge className="bg-white/80 text-black">About us • Built for freelancers</Badge>
          <h1 className="text-3xl md:text-5xl font-bold leading-tight">We help teams set smarter prices.</h1>
          <p className="max-w-3xl text-white/90">
            FundLancer blends predictive pricing with opinionated UX so you can quote faster, explain decisions, and stay aligned with the market.
          </p>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { title: "Mission", body: "Make data‑driven pricing the default across creative and tech work." },
            { title: "Vision", body: "Transparent, fair pricing decisions for every project." },
            { title: "Values", body: "Clarity, usefulness, and respect for people’s time." },
          ].map((b) => (
            <Card key={b.title} className="border-white/40 bg-white/70 backdrop-blur text-gray-900">
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold">{b.title}</h3>
                <p className="mt-2 text-sm text-gray-700">{b.body}</p>
              </CardContent>
            </Card>
          ))}
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="border-white/40 bg-white/70 backdrop-blur text-gray-900">
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold">What we build</h3>
              <ul className="mt-3 space-y-2 text-sm text-gray-700">
                <li className="flex gap-2"><Check className="h-4 w-4"/> Pricing calculator with snapshot history (freelancer‑ready)</li>
                <li className="flex gap-2"><Check className="h-4 w-4"/> Projects with notes, links, and activity</li>
                <li className="flex gap-2"><Check className="h-4 w-4"/> Time tracking and invoice shortcuts for solo work</li>
              </ul>
            </CardContent>
          </Card>
          <Card className="border-white/40 bg-white/70 backdrop-blur text-gray-900">
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold">How we work</h3>
              <p className="mt-2 text-sm text-gray-700">
                We ship small improvements often. We choose sensible defaults, reduce friction, and earn trust by being reliable and transparent.
              </p>
            </CardContent>
          </Card>
        </section>
      </main>

      <footer className="relative z-10 px-6 py-6 text-center text-xs text-white/80">
        © {new Date().getFullYear()} FundLancer. All rights reserved.
      </footer>
    </div>
  );
}
