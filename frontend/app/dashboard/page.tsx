"use client";
import Link from "next/link";
import { useState } from "react";
import {
  useLanguage,
  useLoad,
  LoadState,
  DocumentChecklist,
  SourceBadge,
  Disclaimer,
} from "../../components/UI";
import AuthGuard from "../../components/AuthGuard";
import { api } from "../../lib/api";
import { Saved } from "../../lib/types";
import { Key } from "../../lib/i18n";
import { localize, localizeError } from "../../lib/localize";

function DashboardContent() {
  const { t, lang } = useLanguage();
  const [rev, setRev] = useState(0);
  const { data, error } = useLoad(() => api<Saved[]>("/saved-schemes"), [rev]);
  const [err, setErr] = useState("");

  async function remove(id: string) {
    try {
      await api("/saved-schemes/" + id, "DELETE");
      setRev((v) => v + 1);
    } catch (e) {
      setErr(localizeError(String(e), lang));
    }
  }

  return (
    <>
      <h1>{t("dashboard")}</h1>
      {error || data === null ? (
        <LoadState error={error} />
      ) : data.length ? (
        <div className="grid">
          {data.map((v) => (
            <article className="card" key={v.scheme.id}>
              <h2>{localize(v.scheme.scheme_name, lang)}</h2>
              <p>
                {v.eligibility
                  ? t(v.eligibility.status as Key)
                  : t("MORE_INFORMATION_REQUIRED")}
              </p>
              <Link href={"/schemes/" + v.scheme.id}>{t("view")}</Link>
              <h3>{t("documents")}</h3>
              <DocumentChecklist
                documents={v.checklist.documents}
                schemeId={v.scheme.id}
              />
              <SourceBadge source={v.checklist.source} />
              <button
                className="btn secondary"
                onClick={() => remove(v.scheme.id)}>
                {t("remove")}
              </button>
            </article>
          ))}
        </div>
      ) : (
        <p>
          {t("empty")} · <Link href="/schemes">{t("schemes")}</Link>
        </p>
      )}
      {err && <p role="alert">{err}</p>}
      <Disclaimer />
    </>
  );
}

export default function Dashboard() {
  return (
    <AuthGuard>
      <DashboardContent />
    </AuthGuard>
  );
}
