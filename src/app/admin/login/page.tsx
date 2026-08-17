import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "@/components/owner/LoginForm";

export default function AdminLoginPage() {
  return (
    <main className="login-page">
      <section className="login-card">
        <Link className="brand" href="/">
          <span className="brand-mark" aria-hidden="true">N</span>
          <span>Northline</span>
        </Link>
        <p className="eyebrow">Owner workspace</p>
        <h1>Welcome back.</h1>
        <p className="login-intro">Sign in to update estimator pricing, manage questions, and review captured leads.</p>
        <Suspense fallback={<div className="login-form">Preparing sign in…</div>}>
          <LoginForm />
        </Suspense>
        <Link className="back-link" href="/">← Return to public estimator</Link>
      </section>
      <aside className="login-aside">
        <div><span className="aside-number">01</span><p>Update pricing without a code change or redeploy.</p></div>
        <div><span className="aside-number">02</span><p>Review each lead with the exact answers they submitted.</p></div>
        <div><span className="aside-number">03</span><p>Every save creates a recoverable configuration version.</p></div>
      </aside>
    </main>
  );
}
