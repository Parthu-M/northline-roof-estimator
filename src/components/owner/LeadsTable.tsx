"use client";

import { useMemo, useState } from "react";
import type { Lead } from "@/types/admin";

export function LeadsTable({ leads, currency }: { leads: Lead[]; currency: string }) {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const value = query.trim().toLowerCase();
    if (!value) return leads;
    return leads.filter((lead) => [lead.name, lead.phone, lead.email, lead.external_id].some((field) => field.toLowerCase().includes(value)));
  }, [leads, query]);
  const money = useMemo(() => new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }), [currency]);

  return (
    <article className="panel-card leads-panel">
      <div className="panel-heading panel-heading--wrap">
        <div><p className="eyebrow">Lead management</p><h2>Captured homeowners</h2><p>{filtered.length} of {leads.length} leads</p></div>
        <div className="lead-tools"><label className="search-box"><span>⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search leads" aria-label="Search leads" /></label><a className="button button--outline" href="/api/admin/leads/export">Download CSV</a></div>
      </div>
      <div className="leads-list">
        {filtered.map((lead) => (
          <details className="lead-row" key={lead.external_id}>
            <summary>
              <span className="avatar">{lead.name.split(" ").map((word) => word[0]).slice(0, 2).join("")}</span>
              <span className="lead-person"><strong>{lead.name}</strong><small>{lead.email} · {lead.phone}</small></span>
              <span className="lead-date"><strong>{new Date(lead.captured_at).toLocaleDateString()}</strong><small>{new Date(lead.captured_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</small></span>
              <span className="lead-range"><strong>{money.format(lead.estimate_low)} – {money.format(lead.estimate_high)}</strong><small>Config v{lead.config_version}</small></span>
              <span className="expand-icon">⌄</span>
            </summary>
            <div className="lead-detail">
              <div className="answer-grid">
                {lead.answer_snapshot.map((answer) => <div key={`${lead.external_id}-${answer.key}`}><span>{answer.label}</span><strong>{answer.display_value}</strong></div>)}
              </div>
              <div className="lead-meta"><span>Lead ID: {lead.external_id}</span><span>Webhook: {lead.webhook_status.replaceAll("_", " ")}</span></div>
            </div>
          </details>
        ))}
        {!filtered.length && <p className="empty-state">No leads match this search.</p>}
      </div>
    </article>
  );
}
