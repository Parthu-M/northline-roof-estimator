"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { AppConfig } from "@/types/config";
import type { ConfigHistoryItem, Lead } from "@/types/admin";
import { ConfigEditor } from "./ConfigEditor";
import { LeadsTable } from "./LeadsTable";

type Tab = "overview" | "configuration" | "leads" | "history";

class AuthenticationError extends Error {}

async function getJson<T>(url: string) {
  const response = await fetch(url, { cache: "no-store" });
  if (response.status === 401) {
    throw new AuthenticationError("Authentication required.");
  }
  const body = (await response.json()) as T & { error?: string };
  if (!response.ok) throw new Error(body.error ?? "Unable to load data.");
  return body;
}

export function OwnerPanel() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("overview");
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [history, setHistory] = useState<ConfigHistoryItem[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setError("");
    try {
      const [loadedConfig, loadedLeads, loadedHistory] = await Promise.all([
        getJson<AppConfig>("/api/admin/config"),
        getJson<Lead[]>("/api/admin/leads"),
        getJson<ConfigHistoryItem[]>("/api/admin/config/history"),
      ]);
      setConfig(loadedConfig);
      setLeads(loadedLeads);
      setHistory(loadedHistory);
    } catch (caught) {
      if (caught instanceof AuthenticationError) {
        router.replace("/admin/login");
        return;
      }
      setError(caught instanceof Error ? caught.message : "Unable to load the owner panel.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  }

  function saved(updated: AppConfig) {
    setConfig(updated);
    void load();
  }

  if (loading) return <main className="admin-loading"><span className="spinner" /><p>Loading owner workspace…</p></main>;

  const latestLead = leads[0];
  const activeQuestions = config?.questions.filter((question) => question.active).length ?? 0;

  return (
    <main className="admin-shell">
      <aside className="admin-sidebar">
        <Link className="brand brand--light" href="/"><span className="brand-mark">N</span><span>Northline</span></Link>
        <div className="admin-identity"><span>Owner workspace</span><strong>{config?.business.name ?? "Estimator admin"}</strong></div>
        <nav className="admin-nav" aria-label="Owner panel">
          {(["overview", "configuration", "leads", "history"] as Tab[]).map((item) => (
            <button className={tab === item ? "active" : ""} key={item} onClick={() => setTab(item)}>
              <span>{item === "overview" ? "⌂" : item === "configuration" ? "⚙" : item === "leads" ? "◎" : "↺"}</span>
              {item[0].toUpperCase() + item.slice(1)}
              {item === "leads" && <em>{leads.length}</em>}
            </button>
          ))}
        </nav>
        <button className="sidebar-logout" onClick={logout}>Sign out</button>
      </aside>

      <section className="admin-content">
        <header className="admin-header">
          <div><p className="eyebrow">Northline operations</p><h1>{tab[0].toUpperCase() + tab.slice(1)}</h1></div>
          <a className="button button--outline" href="/" target="_blank" rel="noreferrer">Open estimator ↗</a>
        </header>
        {error && <div className="alert alert--error">{error}<button onClick={() => void load()}>Retry</button></div>}

        {tab === "overview" && (
          <div className="overview-stack">
            <div className="metric-grid">
              <article className="metric-card"><span>Captured leads</span><strong>{leads.length}</strong><small>Including imported history</small></article>
              <article className="metric-card"><span>Active questions</span><strong>{activeQuestions}</strong><small>Live on the estimator</small></article>
              <article className="metric-card"><span>Config version</span><strong>v{config?.config_version}</strong><small>Immutable active snapshot</small></article>
            </div>
            <article className="panel-card">
              <div className="panel-heading"><div><p className="eyebrow">Latest activity</p><h2>Newest lead</h2></div><button className="text-button" onClick={() => setTab("leads")}>View all leads →</button></div>
              {latestLead ? (
                <div className="latest-lead"><span className="avatar">{latestLead.name.split(" ").map((word) => word[0]).slice(0, 2).join("")}</span><div><strong>{latestLead.name}</strong><span>{new Date(latestLead.captured_at).toLocaleString()}</span></div><div className="latest-estimate"><span>Estimate</span><strong>{new Intl.NumberFormat("en-US", { style: "currency", currency: config?.business.currency ?? "USD", maximumFractionDigits: 0 }).format(latestLead.estimate_low)} – {new Intl.NumberFormat("en-US", { style: "currency", currency: config?.business.currency ?? "USD", maximumFractionDigits: 0 }).format(latestLead.estimate_high)}</strong></div></div>
              ) : <p className="empty-state">No leads captured yet.</p>}
            </article>
            <article className="panel-card quick-actions"><div><p className="eyebrow">Quick actions</p><h2>Keep the estimator current</h2></div><div><button className="quick-action" onClick={() => setTab("configuration")}><span>Update rates</span><small>Review material and labor pricing</small></button><button className="quick-action" onClick={() => setTab("configuration")}><span>Edit questions</span><small>Change labels, options, or visibility</small></button><button className="quick-action" onClick={() => setTab("leads")}><span>Export leads</span><small>Download a spreadsheet-ready CSV</small></button></div></article>
          </div>
        )}

        {tab === "configuration" && config && <ConfigEditor config={config} onSaved={saved} />}
        {tab === "leads" && <LeadsTable leads={leads} currency={config?.business.currency ?? "USD"} />}
        {tab === "history" && (
          <article className="panel-card">
            <div className="panel-heading"><div><p className="eyebrow">Audit trail</p><h2>Configuration history</h2></div></div>
            <div className="history-list">{history.map((item) => <div className="history-item" key={item.config_version}><span className="history-dot" /><div><strong>Version {item.config_version} {item.active && <em>Active</em>}</strong><span>Saved by {item.changed_by} · {new Date(item.created_at).toLocaleString()}</span></div></div>)}</div>
          </article>
        )}
      </section>
    </main>
  );
}
