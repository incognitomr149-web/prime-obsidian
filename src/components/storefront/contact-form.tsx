"use client";

import * as React from "react";
import { toast } from "sonner";
import { Loader2, Send, Mail, Phone, MapPin, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

export function ContactForm() {
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [subject, setSubject] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [sent, setSent] = React.useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) return toast.error("Please enter your name");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return toast.error("Please enter a valid email");
    if (message.trim().length < 10) return toast.error("Please share a little more detail");
    setLoading(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, subject, message }),
      });
      const data = await res.json().catch(() => null);
      if (res.status === 429) {
        toast.error("Too many messages — please try again in a few minutes.");
        return;
      }
      if (!res.ok) {
        toast.error(data?.error || "Could not send message");
        return;
      }
      toast.success("Message received — our concierge will reply within 24h.");
      setSent(true);
      setName(""); setEmail(""); setSubject(""); setMessage("");
    } catch {
      toast.error("Network error — please try again");
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div className="rounded-3xl border border-border bg-white p-8 text-center">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-emerald-500/10 text-emerald-700">
          <Send className="h-5 w-5" />
        </div>
        <h3 className="mt-4 text-xl font-semibold tracking-tight">Message received</h3>
        <p className="mt-2 text-sm text-muted-foreground">
          Our concierge will reply within 24 hours. In the meantime, explore the collection.
        </p>
        <Button
          variant="outline"
          className="mt-5 rounded-full"
          onClick={() => setSent(false)}
        >
          Send another
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-3xl border border-border bg-white p-6 sm:p-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="name" className="text-xs">Name</Label>
          <Input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            className="mt-1.5"
            required
          />
        </div>
        <div>
          <Label htmlFor="email" className="text-xs">Email</Label>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="your@email.com"
            className="mt-1.5"
            required
          />
        </div>
      </div>
      <div>
        <Label htmlFor="subject" className="text-xs">Subject (optional)</Label>
        <Input
          id="subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="How can we help?"
          className="mt-1.5"
        />
      </div>
      <div>
        <Label htmlFor="message" className="text-xs">Message</Label>
        <Textarea
          id="message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={5}
          placeholder="Tell us a little more…"
          className="mt-1.5 resize-none"
          required
        />
      </div>
      <Button
        type="submit"
        disabled={loading}
        className="w-full rounded-full bg-gradient-to-r from-[var(--obs-blue)] via-[var(--obs-purple)] to-[var(--obs-pink)] text-white sm:w-auto"
      >
        {loading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Sending…
          </>
        ) : (
          <>
            <Send className="mr-2 h-4 w-4" /> Send to concierge
          </>
        )}
      </Button>
    </form>
  );
}

export function ContactInfo() {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-luxe text-[var(--obs-purple)]">
          Concierge
        </p>
        <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          Speak to a human.
        </h2>
        <p className="mt-3 max-w-md text-pretty text-sm leading-relaxed text-muted-foreground">
          For private viewings, custom commissions, press, or simply a question about a
          piece — our concierge is yours.
        </p>
      </div>

      <div className="space-y-4 rounded-3xl border border-border bg-white p-6">
        <InfoRow icon={<Mail className="h-4 w-4" />} label="Email" value="concierge@obsidian.example.com" />
        <InfoRow icon={<Phone className="h-4 w-4" />} label="Phone" value="+1 (212) 555-0140" />
        <InfoRow icon={<MapPin className="h-4 w-4" />} label="Atelier" value="14 Old Mill Lane, Suite 9, New York" />
        <InfoRow icon={<Clock className="h-4 w-4" />} label="Hours" value="Mon–Sat · 10:00–18:00 EST" />
      </div>
    </div>
  );
}

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--obs-purple)]/10 text-[var(--obs-purple)]">
        {icon}
      </span>
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wide-luxe text-muted-foreground">
          {label}
        </p>
        <p className="mt-0.5 text-sm font-medium text-foreground">{value}</p>
      </div>
    </div>
  );
}
