"use client";

import { signOut } from "next-auth/react";

export default function SignOutButton() {
  return (
    <button
      onClick={() => signOut({ callbackUrl: "/login" })}
      className="font-mono text-[11px] tracking-wide uppercase text-muted hover:text-paper transition"
    >
      Sign out
    </button>
  );
}
