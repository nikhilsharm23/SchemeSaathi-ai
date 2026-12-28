"use client";

import { useState, type FormEvent } from "react";
import { api } from "../lib/api";
import { useLanguage } from "./UI";

type Message = { role: "user" | "assistant"; content: string };

export default function AiChat() {
  const { lang } = useLanguage();
  const hi = lang === "hi";
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const text = input.trim();
    if (!text || busy) return;

    const next: Message[] = [...messages, { role: "user", content: text }];
    setMessages(next);
    setInput("");
    setBusy(true);
    setError("");
    try {
      const res = await api<{ answer: string }>("/ai-chat", "POST", {
        messages: next.slice(-20),
      });
      setMessages((v) => [...v, { role: "assistant", content: res.answer }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kuch gadbad ho gayi.");
    } finally {
      setBusy(false);
    }
  }

  function clear() {
    setMessages([]);
    setError("");
  }

  return (
    <section className="card" style={{ display: "grid", gap: 14 }}>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <strong>{hi ? "AI सहायक" : "AI assistant"}</strong>
        {messages.length > 0 && (
          <button className="chip" onClick={clear} disabled={busy}>
            {hi ? "नई बातचीत" : "New chat"}
          </button>
        )}
      </div>

      <div
        style={{ display: "grid", gap: 10, minHeight: 200 }}
        aria-live="polite">
        {messages.length === 0 && (
          <p>
            {hi
              ? "कोई भी सवाल पूछें या अपनी समस्या बताएँ। मैं समझकर हल बताने की कोशिश करूँगा।"
              : "Ask a question or describe your problem. I will try to understand it and suggest a solution."}
          </p>
        )}
        {messages.map((m, i) => (
          <div
            key={i}
            className="card"
            style={{
              justifySelf: m.role === "user" ? "end" : "start",
              maxWidth: "85%",
              background: m.role === "user" ? "#e9edf7" : "var(--white)",
              whiteSpace: "pre-wrap",
            }}>
            <small style={{ display: "block", fontWeight: 700 }}>
              {m.role === "user" ? (hi ? "आप" : "You") : "AI"}
            </small>
            {m.content}
          </div>
        ))}
        {busy && <p role="status">{hi ? "जवाब लिख रहा हूँ…" : "Thinking…"}</p>}
      </div>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <form className="row" onSubmit={send}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={hi ? "अपना सवाल लिखें…" : "Type your question…"}
          required
          disabled={busy}
        />
        <button className="btn" disabled={busy}>
          {hi ? "भेजें" : "Send"}
        </button>
      </form>
    </section>
  );
}
