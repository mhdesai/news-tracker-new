"use client";

import { useState, Suspense } from "react";
import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";

function LoginForm() {
  const params = useSearchParams();
  const checkInbox = params.get("check") === "1";
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email) return;
    setLoading(true);
    await signIn("email", { email, redirect: false, callbackUrl: "/dashboard" });
    setLoading(false);
    setSent(true);
  }

  const showCheckInbox = sent || checkInbox;

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <p className="font-mono text-[11px] tracking-[0.15em] text-muted uppercase mb-2">
          Company News Tracker
        </p>
        <h1 className="font-display font-extrabold text-3xl text-paper mb-8">
          Sign in
        </h1>

        {showCheckInbox ? (
          <div className="border border-line rounded-md p-5 bg-panel">
            <p className="text-paper">Check your inbox.</p>
            <p className="text-muted text-sm mt-2">
              We sent a sign-in link to <span className="text-paper">{email || "your email"}</span>.
              It expires in 24 hours.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block font-mono text-[11px] tracking-wide text-muted uppercase mb-2">
                Email address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full bg-panel border border-line rounded-md px-3 py-2.5 text-paper placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-signal"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-signal text-ink font-semibold rounded-md py-2.5 hover:brightness-110 transition disabled:opacity-60"
            >
              {loading ? "Sending link…" : "Email me a sign-in link"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
