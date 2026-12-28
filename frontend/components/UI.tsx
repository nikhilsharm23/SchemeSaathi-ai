"use client";
import React, { createContext, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { strings, Key } from "../lib/i18n";
import { Scheme, Source, Doc, Result, Chat } from "../lib/types";
import { api } from "../lib/api";
import { profileId } from "../lib/session";
import { usePathname, useRouter } from "next/navigation";
import { fetchMe, logout, type AuthUser } from "../lib/auth";
import { Icon } from "./Icons";
import { localize, localizeError } from "../lib/localize";

type Lang = "en" | "hi";

const Context = createContext<{
  lang: Lang;
  setLang: (v: Lang) => void;
  t: (k: Key) => string;
}>({ lang: "en", setLang: () => {}, t: (k) => strings.en[k] });

export const useLanguage = () => useContext(Context);

export function Provider({ children }: { children: React.ReactNode }) {
  const [lang, setLanguage] = useState<Lang>("en");
  useEffect(() => {
    const saved = localStorage.getItem("language") === "hi" ? "hi" : "en";
    setLanguage(saved);
    document.documentElement.lang = saved;
  }, []);
  const setLang = (v: Lang) => {
    setLanguage(v);
    localStorage.setItem("language", v);
    document.documentElement.lang = v;
  };
  return (
    <Context.Provider
      value={{ lang, setLang, t: (k) => strings[lang][k] || k }}>
      {children}
    </Context.Provider>
  );
}

export function LanguageToggle() {
  const { lang, setLang } = useLanguage();
  return (
    <div className="toggle">
      <button onClick={() => setLang("en")} aria-pressed={lang === "en"}>
        English
      </button>
      <button onClick={() => setLang("hi")} aria-pressed={lang === "hi"}>
        हिन्दी
      </button>
    </div>
  );
}

export function Navbar() {
  const { t, lang } = useLanguage();
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    let active = true;
    fetchMe()
      .then((u) => {
        if (active) setUser(u);
      })
      .catch(() => {
        if (active) setUser(null);
      });
    return () => {
      active = false;
    };
  }, [pathname]);

  async function handleLogout() {
    try {
      await logout();
    } catch {}
    setUser(null);
    router.push("/");
    router.refresh();
  }

  return (
    <header className="site-header">
      <div className="nav wrap">
        <Link className="brand" href="/" aria-label="SchemeSaathi home">
          <span className="brand-mark">
            <img src="/schemesaathi-mark.svg" alt="" width="42" height="42" />
          </span>
          <span className="brand-name">
            SchemeSaathi{" "}
            <small>
              {lang === "hi" ? "नागरिक मार्गदर्शिका" : "Citizen guide"}
            </small>
          </span>
        </Link>

        <nav aria-label={lang === "hi" ? "मुख्य नेविगेशन" : "Main navigation"}>
          {(
            [
              ["/", "home"],
              ["/schemes", "schemes"],
              ["/opportunities", "opportunities"],
              ["/assistant", "assistant"],
              ["/dashboard", "dashboard"],
            ] as [string, Key][]
          ).map(([p, k]) => (
            <Link
              key={p}
              href={p}
              aria-current={
                pathname === p || (p !== "/" && pathname.startsWith(p + "/"))
                  ? "page"
                  : undefined
              }>
              {t(k)}
            </Link>
          ))}
          <Link
            href="/student-jobs"
            aria-current={pathname === "/student-jobs" ? "page" : undefined}>
            {lang === "hi" ? "विद्यार्थी नौकरियाँ" : "Student jobs"}
          </Link>
          <Link
            href="/ai-chat"
            aria-current={pathname === "/ai-chat" ? "page" : undefined}>
            {lang === "hi" ? "AI सहायक" : "AI chat"}
          </Link>
        </nav>

        <div className="nav-tools">
          <LanguageToggle />
          {user ? (
            <>
              <span className="profile-link">{user.name}</span>
              <button className="chip" onClick={handleLogout}>
                {lang === "hi" ? "लॉगआउट" : "Logout"}
              </button>
            </>
          ) : (
            <Link className="profile-link" href="/login">
              {lang === "hi" ? "लॉगिन" : "Login"}
            </Link>
          )}
          <Link
            className="profile-link"
            href="/profile"
            aria-current={pathname === "/profile" ? "page" : undefined}>
            <Icon name="user" size={18} />
            <span>{lang === "hi" ? "प्रोफ़ाइल" : "My profile"}</span>
          </Link>
        </div>
      </div>
    </header>
  );
}

export function Footer() {
  const { lang, t } = useLanguage();
  return (
    <footer>
      <div className="wrap footer-inner">
        <div>
          <strong>SchemeSaathi</strong>
          <p>
            {lang === "hi"
              ? "उत्तर प्रदेश के लिए योजना और नौकरी मार्गदर्शन।"
              : "Scheme and job guidance for Uttar Pradesh."}
          </p>
        </div>
        <div className="footer-links">
          <Link href="/schemes">{t("schemes")}</Link>
          <Link href="/opportunities">{t("opportunities")}</Link>
          <Link href="/assistant">{t("assistant")}</Link>
          <Link href="/dashboard">{t("dashboard")}</Link>
        </div>
        <p className="footer-disclaimer">{t("disclaimer")}</p>
      </div>
    </footer>
  );
}

export function Disclaimer() {
  const { t } = useLanguage();
  return <aside className="notice">{t("disclaimer")}</aside>;
}

export function VerificationBadge({ status }: { status: string }) {
  const { t } = useLanguage();
  return (
    <span className={"badge " + (status === "verified" ? "good" : "")}>
      {t(status === "verified" ? "verified" : "pending")}
    </span>
  );
}

export function SourceBadge({ source }: { source: Source }) {
  const { t, lang } = useLanguage();
  return (
    <div className="source">
      <strong>
        {t("source")} · {localize(source.name, lang)}
      </strong>
      <span>
        {t("department")}: {localize(source.department, lang)}
      </span>
      <span>
        {t("date")}: {source.last_verified_at || t("pending")}
      </span>
      {source.url.startsWith("https://") ? (
        <a href={source.url} target="_blank" rel="noopener noreferrer">
          {source.url} ↗
        </a>
      ) : (
        <span>{t("pending")}</span>
      )}
      <VerificationBadge status={source.verification_status} />
    </div>
  );
}

export function SchemeCard({ scheme: s }: { scheme: Scheme }) {
  const { t, lang } = useLanguage();
  return (
    <article className="card scheme-card">
      <div className="card-tags">
        <span className="scheme-level">
          {s.government_level === "central"
            ? lang === "hi"
              ? "केंद्रीय"
              : "Central"
            : lang === "hi"
              ? "राज्य"
              : "State"}
        </span>
        <VerificationBadge status={s.verification_status} />
      </div>
      <h3>
        {lang === "hi"
          ? s.scheme_name_hi || localize(s.scheme_name, lang)
          : s.scheme_name}
      </h3>
      <p className="scheme-department">{localize(s.department, lang)}</p>
      <p>
        {s.description === "TODO_VERIFY"
          ? t("pending")
          : lang === "hi"
            ? s.description_hi || localize(s.description, lang)
            : s.description}
      </p>
      {s.match_status && (
        <p className="match-note">{t(s.match_status as Key)}</p>
      )}
      <div className="card-actions">
        <Link className="btn secondary" href={"/schemes/" + s.id}>
          {t("view")} →
        </Link>
        <a
          className="portal-link"
          href={s.application_url || s.official_url}
          target="_blank"
          rel="noopener noreferrer">
          {t("portal")} ↗
        </a>
        {s.portal_home_url &&
          s.portal_home_url !== (s.application_url || s.official_url) && (
            <a
              className="portal-link"
              href={s.portal_home_url}
              target="_blank"
              rel="noopener noreferrer">
              {lang === "hi" ? "पोर्टल होम" : "Portal home"} ↗
            </a>
          )}
      </div>
    </article>
  );
}

const fieldLabels: Record<string, Key> = {
  application_stage: "stage",
  class12_percentile: "percentile",
  regular_degree: "regular",
  recognized_institution: "recognized",
  other_scholarship: "otherScholar",
  gap_after_class12: "gap",
  first_year: "first",
};

export function EligibilityCard({ result: r }: { result: Result }) {
  const { t, lang } = useLanguage();
  return (
    <article className="card">
      <h3>{localize(r.scheme_name || r.source.name, lang)}</h3>
      <span className="badge">{t(r.status as Key)}</span>
      {(["passed", "failed", "missing"] as const).map((k, i) => {
        const a = [r.passed_rules, r.failed_rules, r.missing_fields][i];
        return a.length ? (
          <section key={k}>
            <h4>{t(k)}</h4>
            <ul>
              {a.map((x) => (
                <li key={x}>
                  {x === "annual_income"
                    ? t("incomeNeeded")
                    : fieldLabels[x]
                      ? t(fieldLabels[x])
                      : localize(x, lang)}
                </li>
              ))}
            </ul>
          </section>
        ) : null;
      })}
      {r.status === "MORE_INFORMATION_REQUIRED" && (
        <p>
          {t("pending")} · <Link href="/profile">{t("profileLink")}</Link>
        </p>
      )}
      <Disclaimer />
      <SourceBadge source={r.source} />
    </article>
  );
}

export function DocumentChecklist({
  documents,
  schemeId,
}: {
  documents: Doc[];
  schemeId: string;
}) {
  const { t, lang } = useLanguage();
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      setChecked(
        JSON.parse(localStorage.getItem("checklist:" + schemeId) || "{}"),
      );
    } catch {
      setChecked({});
    }
  }, [schemeId]);

  function toggle(name: string, value: boolean) {
    setChecked((old) => {
      const next = { ...old, [name]: value };
      localStorage.setItem("checklist:" + schemeId, JSON.stringify(next));
      return next;
    });
  }

  const count = documents.filter((d, i) => checked[i + ":" + d.name]).length;
  return (
    <>
      <div className="checklist-progress" role="status">
        <span>
          {lang === "hi" ? "तैयारी" : "Preparation"} · {count}/
          {documents.length}
        </span>
        <progress value={count} max={documents.length || 1} />
      </div>
      <ul className="checklist">
        {documents.map((d, i) => (
          <li key={i}>
            <label>
              <input
                type="checkbox"
                checked={!!checked[i + ":" + d.name]}
                onChange={(e) => toggle(i + ":" + d.name, e.target.checked)}
              />{" "}
              {d.name === "TODO_VERIFY" ? t("pending") : localize(d.name, lang)}
            </label>
            <small>
              {d.purpose === "TODO_VERIFY"
                ? t("pending")
                : localize(d.purpose, lang)}{" "}
              · {t(d.mandatory ? "mandatory" : "optional")}
            </small>
          </li>
        ))}
      </ul>
    </>
  );
}

export function ChatInterface() {
  const { t, lang } = useLanguage();
  const [chatLanguage, setChatLanguage] = useState<"auto" | "en" | "hi">(
    "auto",
  );
  const [msg, setMsg] = useState("");
  const [items, setItems] = useState<{ q: string; a: Chat }[]>([]);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function send(q: string) {
    if (!q.trim() || busy) return;
    setBusy(true);
    setErr("");
    try {
      const a = await api<Chat>("/assistant/chat", "POST", {
        message: q,
        profile_id: profileId(),
        language: chatLanguage === "auto" ? null : chatLanguage,
      });
      setItems((v) => [...v, { q, a }]);
      setMsg("");
    } catch (e) {
      setErr(localizeError(String(e), lang));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <label className="chat-language">
        {t("chatLanguage")}
        <select
          value={chatLanguage}
          onChange={(e) =>
            setChatLanguage(e.target.value as "auto" | "en" | "hi")
          }>
          <option value="auto">{t("autoLanguage")}</option>
          <option value="en">English</option>
          <option value="hi">हिन्दी</option>
        </select>
      </label>
      <button
        className="chip"
        disabled={busy}
        onClick={() => send(t("sample"))}>
        {t("sample")}
      </button>
      <div className="chat">
        {items.map((v, i) => (
          <article className="card" key={i}>
            <strong>{v.q}</strong>
            <p>{v.a.answer}</p>
            {v.a.citations.map((c) => (
              <SourceBadge key={c.name} source={c} />
            ))}
          </article>
        ))}
      </div>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          send(msg);
        }}>
        <input
          value={msg}
          onChange={(e) => setMsg(e.target.value)}
          placeholder={t("ask")}
          required
          maxLength={2000}
        />
        <button className="btn" disabled={busy}>
          {t("send")}
        </button>
      </form>
      {err && <p role="alert">{err}</p>}
      <Disclaimer />
    </>
  );
}

export function useLoad<T>(fn: () => Promise<T>, deps: React.DependencyList) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    setData(null);
    setError("");
    Promise.resolve()
      .then(fn)
      .then((v) => {
        if (active) setData(v);
      })
      .catch((e) => {
        if (active) setError(String(e));
      });
    return () => {
      active = false;
    };
  }, deps);
  return { data, error };
}

export function LoadState({ error }: { error: string }) {
  const { t, lang } = useLanguage();
  return error ? (
    <div className="notice" role="alert">
      <p>
        {t("error")} · {localizeError(error, lang)}
      </p>
      <button
        className="btn secondary"
        onClick={() => window.location.reload()}>
        {lang === "hi" ? "फिर कोशिश करें" : "Try again"}
      </button>
    </div>
  ) : (
    <p role="status">{t("loading")}</p>
  );
}
