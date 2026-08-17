"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import type { PublicConfig, PublicQuestion } from "@/types/config";
import { QuestionField } from "./QuestionField";

type EstimateResult = { lead_id: string; estimate_low: number; estimate_high: number; currency: string };
type ApiError = { error?: string; fields?: Record<string, string> };

function validateQuestion(question: PublicQuestion, value: unknown) {
  if ((value === undefined || value === "") && question.required) return "This answer is required.";
  if (question.type === "number" && value !== "" && value !== undefined) {
    const number = Number(value);
    if (!Number.isFinite(number)) return "Enter a valid number.";
    if (question.min !== undefined && number < question.min) return `Enter at least ${question.min}.`;
    if (question.max !== undefined && number > question.max) return `Enter no more than ${question.max}.`;
  }
  return "";
}

async function readJson<T>(response: Response) {
  const body = (await response.json()) as T & ApiError;
  if (!response.ok) throw body;
  return body as T;
}

export function Estimator() {
  const [config, setConfig] = useState<PublicConfig | null>(null);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string | number>>({});
  const [contact, setContact] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loadingError, setLoadingError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<EstimateResult | null>(null);

  const loadConfig = async () => {
    setLoadingError("");
    setConfig(null);
    try {
      const response = await fetch("/api/config", { cache: "no-store" });
      setConfig(await readJson<PublicConfig>(response));
    } catch {
      setLoadingError("We could not load the estimator right now. Please try again.");
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/config", { cache: "no-store", signal: controller.signal })
      .then((response) => readJson<PublicConfig>(response))
      .then(setConfig)
      .catch((error: unknown) => {
        if ((error as { name?: string }).name !== "AbortError") {
          setLoadingError("We could not load the estimator right now. Please try again.");
        }
      });
    return () => controller.abort();
  }, []);

  const questionCount = config?.questions.length ?? 0;
  const contactStep = step === questionCount;
  const totalSteps = questionCount + 1;
  const progress = Math.min(((step + 1) / totalSteps) * 100, 100);
  const currentQuestion = config?.questions[step];

  const formattedResult = useMemo(() => {
    if (!result) return null;
    const formatter = new Intl.NumberFormat("en-US", { style: "currency", currency: result.currency, maximumFractionDigits: 0 });
    return `${formatter.format(result.estimate_low)} – ${formatter.format(result.estimate_high)}`;
  }, [result]);

  function nextStep() {
    if (!currentQuestion) return;
    const error = validateQuestion(currentQuestion, answers[currentQuestion.key]);
    if (error) {
      setErrors({ [currentQuestion.key]: error });
      return;
    }
    setErrors({});
    setStep((value) => value + 1);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!config?.flow_token) return;
    const contactErrors: Record<string, string> = {};
    for (const field of config.contact_fields) {
      const value = contact[field.key]?.trim() ?? "";
      if (field.required && !value) contactErrors[field.key] = "This field is required.";
      if (field.type === "email" && value && !/^\S+@\S+\.\S+$/.test(value)) contactErrors[field.key] = "Enter a valid email address.";
      if (field.type === "tel" && value && !/^[+()\-\s\d.]{7,30}$/.test(value)) contactErrors[field.key] = "Enter a valid phone number.";
    }
    if (Object.keys(contactErrors).length) {
      setErrors(contactErrors);
      return;
    }

    setSubmitting(true);
    setErrors({});
    try {
      const response = await fetch("/api/estimate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          config_version: config.config_version,
          flow_token: config.flow_token,
          name: contact.name,
          phone: contact.phone,
          email: contact.email,
          answers,
        }),
      });
      setResult(await readJson<EstimateResult>(response));
    } catch (error) {
      const apiError = error as ApiError;
      setErrors(apiError.fields ?? { form: apiError.error ?? "We could not calculate your estimate. Please try again." });
    } finally {
      setSubmitting(false);
    }
  }

  function reset() {
    setAnswers({});
    setContact({});
    setErrors({});
    setResult(null);
    setStep(0);
    void loadConfig();
  }

  if (!config) {
    return (
      <section className="estimator-layout estimator-layout--centered">
        <div className="loading-card" role="status">
          {loadingError ? (
            <><p>{loadingError}</p><button className="button button--primary" onClick={() => void loadConfig()}>Try again</button></>
          ) : (
            <><span className="spinner" aria-hidden="true" /><p>Preparing your estimate…</p></>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="estimator-layout">
      <aside className="estimator-intro">
        <p className="eyebrow">{config.estimator_copy.eyebrow}</p>
        <h1>{config.estimator_copy.headline}</h1>
        <p className="intro-copy">{config.estimator_copy.intro}</p>
        <div className="business-card">
          <span className="business-monogram" aria-hidden="true">N</span>
          <div><strong>{config.business.name}</strong><span>{config.business.region}</span><span>{config.business.phone}</span></div>
        </div>
      </aside>

      <div className="estimator-card">
        {result ? (
          <div className="result-panel" aria-live="polite">
            <span className="result-icon" aria-hidden="true">✓</span>
            <p className="eyebrow">{config.business.name}</p>
            <h2>{config.estimator_copy.result_heading}</h2>
            <p>{config.estimator_copy.result_intro}</p>
            <div className="estimate-range">{formattedResult}</div>
            <p className="disclaimer">{config.estimator_copy.disclaimer}</p>
            <button className="button button--primary button--wide" onClick={reset}>{config.estimator_copy.start_over_label}</button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <div className="progress-meta"><span>Step {step + 1} of {totalSteps}</span><span>{Math.round(progress)}%</span></div>
            <div className="progress-track"><span style={{ width: `${progress}%` }} /></div>

            <div className="question-stage" key={currentQuestion?.key ?? "contact"}>
              {currentQuestion && (
                <QuestionField
                  question={currentQuestion}
                  value={answers[currentQuestion.key]}
                  error={errors[currentQuestion.key]}
                  onChange={(value) => {
                    setAnswers((current) => ({ ...current, [currentQuestion.key]: value }));
                    setErrors({});
                  }}
                />
              )}

              {contactStep && (
                <div>
                  <h2>{config.estimator_copy.contact_heading}</h2>
                  <p className="stage-intro">{config.estimator_copy.contact_intro}</p>
                  <div className="contact-grid">
                    {config.contact_fields.map((field) => (
                      <div className="field-group field-group--compact" key={field.key}>
                        <label htmlFor={field.key}>{field.label}</label>
                        <input
                          id={field.key}
                          className={`text-input ${errors[field.key] ? "input-error" : ""}`}
                          type={field.type}
                          autoComplete={field.autocomplete}
                          value={contact[field.key] ?? ""}
                          onChange={(event) => { setContact((current) => ({ ...current, [field.key]: event.target.value })); setErrors({}); }}
                        />
                        {errors[field.key] && <p className="field-error">{errors[field.key]}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {errors.form && <div className="alert alert--error">{errors.form}</div>}
            </div>

            <div className="form-actions">
              <button className="button button--ghost" type="button" disabled={step === 0 || submitting} onClick={() => { setErrors({}); setStep((value) => value - 1); }}>
                {config.estimator_copy.back_label}
              </button>
              {contactStep ? (
                <button className="button button--primary" type="submit" disabled={submitting}>
                  {submitting ? "Calculating…" : config.estimator_copy.submit_label}
                </button>
              ) : (
                <button className="button button--primary" type="button" onClick={nextStep}>{config.estimator_copy.next_label}</button>
              )}
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
