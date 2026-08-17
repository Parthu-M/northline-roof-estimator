"use client";

import { useState } from "react";
import type { AppConfig, ConfigOption, ConfigQuestion, EstimatorCopy } from "@/types/config";

type Props = { config: AppConfig; onSaved: (config: AppConfig) => void };
type Status = { kind: "idle" | "saving" | "success" | "error"; message?: string };

const copyFields: Array<{ key: keyof EstimatorCopy; label: string; multiline?: boolean }> = [
  { key: "eyebrow", label: "Intro eyebrow" },
  { key: "headline", label: "Main headline" },
  { key: "intro", label: "Introduction", multiline: true },
  { key: "contact_heading", label: "Contact step heading" },
  { key: "contact_intro", label: "Contact step explanation", multiline: true },
  { key: "result_heading", label: "Result heading" },
  { key: "result_intro", label: "Result explanation", multiline: true },
  { key: "disclaimer", label: "Estimate disclaimer", multiline: true },
  { key: "next_label", label: "Continue button" },
  { key: "back_label", label: "Back button" },
  { key: "submit_label", label: "Calculate button" },
  { key: "start_over_label", label: "Start-over button" },
];

function cleanConfig(config: AppConfig): AppConfig {
  return JSON.parse(JSON.stringify(config)) as AppConfig;
}

function optionalNumber(value: string) {
  return value === "" ? undefined : Number(value);
}

export function ConfigEditor({ config: source, onSaved }: Props) {
  const [config, setConfig] = useState(() => cleanConfig(source));
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  function updateQuestion(index: number, patch: Partial<ConfigQuestion>) {
    setConfig((current) => ({ ...current, questions: current.questions.map((question, questionIndex) => questionIndex === index ? { ...question, ...patch } : question) }));
    setStatus({ kind: "idle" });
  }

  function updateOption(questionIndex: number, optionIndex: number, patch: Partial<ConfigOption>) {
    const question = config.questions[questionIndex];
    const options = question.options?.map((option, index) => index === optionIndex ? { ...option, ...patch } : option) ?? [];
    updateQuestion(questionIndex, { options });
  }

  function addQuestion() {
    const suffix = Math.random().toString(36).slice(2, 7);
    const question: ConfigQuestion = {
      key: `custom_${suffix}`,
      label: "New question",
      type: "select",
      required: false,
      active: true,
      order: Math.max(0, ...config.questions.map((item) => item.order)) + 1,
      pricing_role: "adjustment",
      options: [{ value: "option_1", label: "First option" }],
    };
    setConfig((current) => ({ ...current, questions: [...current.questions, question] }));
    setStatus({ kind: "idle" });
  }

  function removeQuestion(index: number) {
    setConfig((current) => ({ ...current, questions: current.questions.filter((_, itemIndex) => itemIndex !== index) }));
    setStatus({ kind: "idle" });
  }

  async function save() {
    setStatus({ kind: "saving" });
    try {
      const response = await fetch("/api/admin/config", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          base_version: config.config_version,
          business: config.business,
          estimator_copy: config.estimator_copy,
          contact_fields: config.contact_fields,
          questions: config.questions.map((question, index) => ({ ...question, order: index + 1 })),
          modifiers: config.modifiers,
        }),
      });
      const body = (await response.json()) as AppConfig & { error?: string; fields?: Record<string, string> };
      if (!response.ok) {
        const detail = body.fields ? Object.values(body.fields)[0] : undefined;
        throw new Error(detail ?? body.error ?? "Unable to save configuration.");
      }
      setConfig(cleanConfig(body));
      setStatus({ kind: "success", message: `Version ${body.config_version} is now live.` });
      onSaved(body);
    } catch (caught) {
      setStatus({ kind: "error", message: caught instanceof Error ? caught.message : "Unable to save configuration." });
    }
  }

  return (
    <div className="config-stack">
      <article className="panel-card config-intro">
        <div><p className="eyebrow">Live configuration · v{config.config_version}</p><h2>Estimator settings</h2><p>Saving creates a new version. Homeowners already in the estimator keep the version they started with.</p></div>
        <button className="button button--primary" onClick={save} disabled={status.kind === "saving"}>{status.kind === "saving" ? "Saving…" : "Save & publish"}</button>
      </article>
      {status.kind !== "idle" && status.kind !== "saving" && <div className={`alert ${status.kind === "success" ? "alert--success" : "alert--error"}`}>{status.message}</div>}

      <details className="editor-section" open>
        <summary><div><span className="section-index">01</span><div><strong>Business & integration</strong><small>Public identity and optional lead webhook</small></div></div><span>⌄</span></summary>
        <div className="editor-body form-grid">
          <label>Business name<input className="text-input" value={config.business.name} onChange={(event) => setConfig({ ...config, business: { ...config.business, name: event.target.value } })} /></label>
          <label>Service region<input className="text-input" value={config.business.region} onChange={(event) => setConfig({ ...config, business: { ...config.business, region: event.target.value } })} /></label>
          <label>Business phone<input className="text-input" value={config.business.phone} onChange={(event) => setConfig({ ...config, business: { ...config.business, phone: event.target.value } })} /></label>
          <label>Currency code<input className="text-input" maxLength={3} value={config.business.currency} onChange={(event) => setConfig({ ...config, business: { ...config.business, currency: event.target.value.toUpperCase() } })} /></label>
          <label className="span-2">New-lead webhook URL <span className="label-note">Optional</span><input className="text-input" type="url" placeholder="https://…" value={config.business.webhook_url ?? ""} onChange={(event) => setConfig({ ...config, business: { ...config.business, webhook_url: event.target.value } })} /><small>We send a JSON event after each saved lead. Private and local network addresses are blocked.</small></label>
        </div>
      </details>

      <details className="editor-section">
        <summary><div><span className="section-index">02</span><div><strong>Estimator copy</strong><small>Customer-facing headings, guidance, and buttons</small></div></div><span>⌄</span></summary>
        <div className="editor-body form-grid">
          {copyFields.map((field) => (
            <label className={field.multiline ? "span-2" : ""} key={field.key}>{field.label}
              {field.multiline ? <textarea className="text-input" rows={3} value={config.estimator_copy[field.key]} onChange={(event) => setConfig({ ...config, estimator_copy: { ...config.estimator_copy, [field.key]: event.target.value } })} /> : <input className="text-input" value={config.estimator_copy[field.key]} onChange={(event) => setConfig({ ...config, estimator_copy: { ...config.estimator_copy, [field.key]: event.target.value } })} />}
            </label>
          ))}
          {config.contact_fields.map((field, index) => <label key={field.key}>{field.key[0].toUpperCase() + field.key.slice(1)} field label<input className="text-input" value={field.label} onChange={(event) => setConfig({ ...config, contact_fields: config.contact_fields.map((item, itemIndex) => itemIndex === index ? { ...item, label: event.target.value } : item) })} /></label>)}
        </div>
      </details>

      <details className="editor-section" open>
        <summary><div><span className="section-index">03</span><div><strong>Questions & pricing</strong><small>Edit labels, visibility, options, rates, and multipliers</small></div></div><span>⌄</span></summary>
        <div className="editor-body question-editor-list">
          {config.questions.map((question, questionIndex) => (
            <details className="question-editor" key={`${question.key}-${questionIndex}`}>
              <summary>
                <div><span className={`status-dot ${question.active ? "status-dot--live" : ""}`} /><div><strong>{question.label}</strong><small>{question.type} · {question.key}</small></div></div>
                <div className="question-summary-actions"><span className={`pill ${question.active ? "pill--live" : ""}`}>{question.active ? "Live" : "Hidden"}</span><span>⌄</span></div>
              </summary>
              <div className="question-editor-body">
                <div className="form-grid">
                  <label className="span-2">Customer-facing label<input className="text-input" value={question.label} onChange={(event) => updateQuestion(questionIndex, { label: event.target.value })} /></label>
                  <label>Internal key<input className="text-input" value={question.key} disabled={question.locked} onChange={(event) => updateQuestion(questionIndex, { key: event.target.value.toLowerCase().replaceAll(/[^a-z0-9_]/g, "_") })} /></label>
                  <label>Field type<select className="text-input" value={question.type} disabled={question.locked} onChange={(event) => updateQuestion(questionIndex, event.target.value === "number" ? { type: "number", options: undefined, pricing_role: "none" } : { type: "select", options: [{ value: "option_1", label: "First option" }], pricing_role: "adjustment" })}><option value="number">Number</option><option value="select">Multiple choice</option></select></label>
                  {question.type === "number" && <><label>Unit<input className="text-input" value={question.unit ?? ""} onChange={(event) => updateQuestion(questionIndex, { unit: event.target.value })} /></label><label>Minimum<input className="text-input" type="number" value={question.min ?? ""} onChange={(event) => updateQuestion(questionIndex, { min: optionalNumber(event.target.value) })} /></label><label>Maximum<input className="text-input" type="number" value={question.max ?? ""} onChange={(event) => updateQuestion(questionIndex, { max: optionalNumber(event.target.value) })} /></label></>}
                </div>
                <div className="toggle-row">
                  <label className={`toggle ${question.locked ? "toggle--disabled" : ""}`}><input type="checkbox" checked={question.active} disabled={question.locked} onChange={(event) => updateQuestion(questionIndex, { active: event.target.checked })} /><span /><div><strong>Show on estimator</strong><small>{question.locked_reason ?? "Hidden questions stop appearing after the next save."}</small></div></label>
                  <label className="toggle"><input type="checkbox" checked={question.required} onChange={(event) => updateQuestion(questionIndex, { required: event.target.checked })} /><span /><div><strong>Required answer</strong><small>Customers must answer before continuing.</small></div></label>
                </div>

                {question.type === "select" && (
                  <div className="options-editor">
                    <div className="option-header"><div><strong>Choices & price effects</strong><small>Leave a price field blank when the choice should not affect that part of the formula.</small></div>{question.default_value !== undefined && <label>Fallback when hidden<select className="text-input" value={String(question.default_value)} onChange={(event) => updateQuestion(questionIndex, { default_value: event.target.value })}>{question.options?.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>}</div>
                    {question.options?.map((option, optionIndex) => (
                      <div className="option-editor" key={`${option.value}-${optionIndex}`}>
                        <div className="option-main"><label>Option label<input className="text-input" value={option.label} onChange={(event) => updateOption(questionIndex, optionIndex, { label: event.target.value })} /></label><label>Option value<input className="text-input" value={option.value} onChange={(event) => updateOption(questionIndex, optionIndex, { value: event.target.value.toLowerCase().replaceAll(/[^a-z0-9_-]/g, "_") })} /></label><button className="icon-button" type="button" aria-label="Remove option" onClick={() => updateQuestion(questionIndex, { options: question.options?.filter((_, index) => index !== optionIndex) })}>×</button></div>
                        <div className="price-grid"><label>$/sq ft<input className="text-input" type="number" step="0.01" value={option.rate_per_sqft ?? ""} onChange={(event) => updateOption(questionIndex, optionIndex, { rate_per_sqft: optionalNumber(event.target.value) })} /></label><label>Multiplier<input className="text-input" type="number" step="0.01" value={option.multiplier ?? ""} onChange={(event) => updateOption(questionIndex, optionIndex, { multiplier: optionalNumber(event.target.value) })} /></label><label>Tear-off $/sq ft<input className="text-input" type="number" step="0.01" value={option.tear_off_per_sqft ?? ""} onChange={(event) => updateOption(questionIndex, optionIndex, { tear_off_per_sqft: optionalNumber(event.target.value) })} /></label><label>Flat fee<input className="text-input" type="number" step="1" value={option.flat_fee ?? ""} onChange={(event) => updateOption(questionIndex, optionIndex, { flat_fee: optionalNumber(event.target.value) })} /></label></div>
                      </div>
                    ))}
                    <button className="button button--outline" type="button" onClick={() => updateQuestion(questionIndex, { options: [...(question.options ?? []), { value: `option_${(question.options?.length ?? 0) + 1}`, label: "New option" }] })}>+ Add option</button>
                  </div>
                )}
                {!question.locked && <button className="danger-link" type="button" onClick={() => removeQuestion(questionIndex)}>Remove this question</button>}
              </div>
            </details>
          ))}
          <button className="add-question" type="button" onClick={addQuestion}><span>+</span><div><strong>Add a new question</strong><small>Create a configurable number or multiple-choice field.</small></div></button>
        </div>
      </details>

      <details className="editor-section">
        <summary><div><span className="section-index">04</span><div><strong>Global pricing</strong><small>Waste, permits, and estimate range</small></div></div><span>⌄</span></summary>
        <div className="editor-body form-grid">
          <label>Waste factor <span className="label-note">decimal</span><input className="text-input" type="number" step="0.01" min="0" max="1" value={config.modifiers.waste_factor} onChange={(event) => setConfig({ ...config, modifiers: { ...config.modifiers, waste_factor: Number(event.target.value) } })} /><small>0.10 means 10% material waste.</small></label>
          <label>Permit flat fee<input className="text-input" type="number" min="0" value={config.modifiers.permit_flat_fee} onChange={(event) => setConfig({ ...config, modifiers: { ...config.modifiers, permit_flat_fee: Number(event.target.value) } })} /></label>
          <label>Range spread <span className="label-note">%</span><input className="text-input" type="number" min="0" max="100" value={config.modifiers.range_spread_pct} onChange={(event) => setConfig({ ...config, modifiers: { ...config.modifiers, range_spread_pct: Number(event.target.value) } })} /><small>12 creates a midpoint range of -12% to +12%.</small></label>
        </div>
      </details>

      <div className="sticky-save"><div>{status.kind === "success" ? status.message : `Editing version ${config.config_version}`}</div><button className="button button--primary" onClick={save} disabled={status.kind === "saving"}>{status.kind === "saving" ? "Saving…" : "Save & publish"}</button></div>
    </div>
  );
}
