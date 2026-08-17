import Link from "next/link";
import { Estimator } from "@/components/estimator/Estimator";

export default function HomePage() {
  return (
    <main className="site-shell">
      <header className="public-nav">
        <Link className="brand brand--light" href="/" aria-label="Estimator home">
          <span className="brand-mark" aria-hidden="true">N</span>
          <span>Northline</span>
        </Link>
        <Link className="nav-link" href="/admin">Owner sign in</Link>
      </header>
      <Estimator />
    </main>
  );
}
