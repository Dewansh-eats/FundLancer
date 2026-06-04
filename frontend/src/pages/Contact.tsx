import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Mail, MapPin, Clock } from "lucide-react";
import BrandLogo from "@/components/brand/BrandLogo";

export default function ContactPage() {
  return (
    <div className="relative min-h-screen bg-[url('/login_background.jpg')] bg-cover bg-center">
      <div className="absolute inset-0 bg-gradient-to-b from-black/40 to-black/20 pointer-events-none" />

      <header className="relative z-10">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 text-white">
          <BrandLogo to="/" />
          <nav className="flex items-center gap-4 text-sm">
            <Link to="/" className="hover:underline">Home</Link>
            <Link to="/about" className="hover:underline">About</Link>
            <Link to="/login" className="rounded-md border border-white/50 px-3 py-1.5">Login</Link>
            <Link to="/register" className="rounded-md bg-white/90 px-3 py-1.5 text-black">Sign up</Link>
          </nav>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-5xl px-4 py-12 space-y-8 text-white">
        <section>
          <h1 className="text-3xl md:text-5xl font-bold leading-tight">Get in touch</h1>
          <p className="mt-2 text-white/90">We help freelancers and small teams — and we’ll respond within 1–2 business days.</p>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="md:col-span-2 border-white/40 bg-white/70 backdrop-blur text-gray-900">
            <CardContent className="p-6">
              <form
                className="grid grid-cols-1 gap-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  const form = e.currentTarget as HTMLFormElement;
                  const data = new FormData(form);
                  const subject = encodeURIComponent("FundLancer contact");
                  const body = encodeURIComponent(
                    `Name: ${data.get("name")}\nEmail: ${data.get("email")}\n\n${data.get("message")}`
                  );
                  window.location.href = `mailto:hello@fundlancer.app?subject=${subject}&body=${body}`;
                }}
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm">Name</label>
                    <Input name="name" required placeholder="Your name" className="mt-1" />
                  </div>
                  <div>
                    <label className="text-sm">Email</label>
                    <Input type="email" name="email" required placeholder="you@example.com" className="mt-1" />
                  </div>
                </div>
                <div>
                  <label className="text-sm">Message</label>
                  <Textarea name="message" required placeholder="How can we help?" className="mt-1 min-h-[140px]" />
                </div>
                <div className="flex justify-end">
                  <Button type="submit">Send message</Button>
                </div>
              </form>
            </CardContent>
          </Card>
          <div className="space-y-4">
            <Card className="border-white/40 bg-white/70 backdrop-blur text-gray-900">
              <CardContent className="p-6 space-y-2 text-sm">
                <div className="flex items-center gap-2"><Mail className="h-4 w-4"/> hello@fundlancer.app</div>
                <div className="flex items-center gap-2"><MapPin className="h-4 w-4"/> Remote‑first, EU</div>
                <div className="flex items-center gap-2"><Clock className="h-4 w-4"/> Mon–Fri, 9:00–17:00 CET</div>
              </CardContent>
            </Card>
            <Card className="border-white/40 bg-white/70 backdrop-blur text-gray-900">
              <CardContent className="p-6">
                <div className="text-sm font-medium">We read every message</div>
                <p className="mt-2 text-sm text-gray-700">Send product ideas, bug reports, or questions. We appreciate concise details and links/screens where possible.</p>
              </CardContent>
            </Card>
          </div>
        </section>
      </main>

      <footer className="relative z-10 px-6 py-6 text-center text-xs text-white/80">
        © {new Date().getFullYear()} FundLancer. All rights reserved.
      </footer>
    </div>
  );
}
