"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { login, signup } from "../lib/auth";
import { useLanguage } from "./UI";

export default function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const { lang } = useLanguage();
  const hi = lang === "hi";
  const isSignup = mode === "signup";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    if (isSignup && name.trim().length < 2) {
      setError(
        hi
          ? "नाम कम से कम 2 अक्षर का हो"
          : "Name must be at least 2 characters.",
      );
      return;
    }
    if (isSignup && password.length < 8) {
      setError(
        hi
          ? "पासवर्ड कम से कम 8 अक्षर का हो"
          : "Password must be at least 8 characters.",
      );
      return;
    }
    setBusy(true);
    try {
      if (isSignup) await signup(name.trim(), email, password);
      else await login(email, password);
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setBusy(false);
    }
  }

  return (
    <section className="card" style={{ maxWidth: 520, margin: "30px auto" }}>
      <span className="section-kicker">{hi ? "खाता" : "ACCOUNT"}</span>
      <h1>
        {isSignup
          ? hi
            ? "खाता बनाएँ"
            : "Create account"
          : hi
            ? "लॉगिन करें"
            : "Log in"}
      </h1>

      <form className="form" onSubmit={submit}>
        {isSignup && (
          <label>
            {hi ? "नाम" : "Name"}
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
              autoComplete="name"
              required
            />
          </label>
        )}
        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
        </label>
        <label>
          {hi ? "पासवर्ड" : "Password"}
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={isSignup ? "new-password" : "current-password"}
            maxLength={72}
            required
          />
        </label>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <button className="btn" disabled={busy}>
          {busy
            ? hi
              ? "रुकें…"
              : "Please wait…"
            : isSignup
              ? hi
                ? "खाता बनाएँ"
                : "Sign up"
              : hi
                ? "लॉगिन करें"
                : "Log in"}
        </button>
      </form>

      <p style={{ marginTop: 20 }}>
        {isSignup
          ? hi
            ? "पहले से खाता है?"
            : "Already have an account?"
          : hi
            ? "नया खाता चाहिए?"
            : "New here?"}{" "}
        <Link className="text-link" href={isSignup ? "/login" : "/signup"}>
          {isSignup
            ? hi
              ? "लॉगिन करें"
              : "Log in"
            : hi
              ? "साइनअप करें"
              : "Sign up"}
        </Link>
      </p>
    </section>
  );
}
