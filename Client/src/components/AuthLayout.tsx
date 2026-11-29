import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import Brand from './Brand';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return <main className="auth-shell">
    <aside className="auth-aside">
      <Link to="/" aria-label="Artem home"><Brand /></Link>
      <div><span className="work-label">Interview preparation</span>
        <h2>Your next interview,<em>rehearsed.</em></h2>
        <p>Practice for your target role and review your feedback in one workspace.</p></div>
      <nav aria-label="Legal"><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link></nav>
    </aside>
    <section className="auth-form-pane">{children}</section>
  </main>;
}
