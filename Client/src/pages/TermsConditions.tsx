import React from 'react';
import { Link } from 'react-router-dom';
import { FileCheck, ArrowLeft, ShieldAlert, Award, Scale } from 'lucide-react';
import artemLogo from '@/public/Artem_Cosmic_Archer_Logo.png';

const TermsConditions: React.FC = () => {
  return (
    <div className="min-h-screen bg-background text-text-primary">
      {/* Navigation */}
      <header className="border-b border-border bg-surface/80 backdrop-blur sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 group">
            <img src={artemLogo} alt="Artem" className="w-8 h-8 rounded-lg object-contain" />
            <span className="text-xl font-bold text-text-primary">Artem</span>
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-body-sm font-medium text-text-secondary hover:text-text-primary transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Home
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-6 py-12 lg:py-16">
        <div className="mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-primary/10 border border-primary/20 text-primary text-xs font-semibold mb-4">
            <FileCheck className="w-3.5 h-3.5" /> Legal Terms
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-text-primary tracking-tight">
            Terms and Conditions
          </h1>
          <p className="mt-3 text-text-secondary text-body-lg">
            Last updated: October 30, 2026. Please read these terms carefully before utilizing the Artem platform.
          </p>
        </div>

        <div className="space-y-10 text-body leading-relaxed text-text-secondary">
          {/* Section 1 */}
          <section className="p-6 rounded-xl border border-border bg-surface">
            <h2 className="text-xl font-semibold text-text-primary mb-4 flex items-center gap-2">
              <Scale className="w-5 h-5 text-primary" /> 1. Acceptance of Terms
            </h2>
            <p className="mb-4">
              By accessing or using Artem AI, you agree to be bound by these Terms and Conditions and our Privacy Policy. If you do not agree to these terms, do not access or use the services.
            </p>
            <p>
              Artem AI provides technical practice questions, code execution sandboxes, AI-driven mock interviews, and resume analysis tools intended for professional skill assessment and educational preparation.
            </p>
          </section>

          {/* Section 2 */}
          <section className="p-6 rounded-xl border border-border bg-surface">
            <h2 className="text-xl font-semibold text-text-primary mb-4 flex items-center gap-2">
              <Award className="w-5 h-5 text-primary" /> 2. User Accounts and Intellectual Property
            </h2>
            <p className="mb-4">
              You are responsible for safeguarding your login credentials and maintaining the accuracy of your profile information.
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>
                <strong className="text-text-primary">Your Content:</strong> You retain full ownership and intellectual property rights to any code solutions, resume documents, and written answers you submit to Artem AI.
              </li>
              <li>
                <strong className="text-text-primary">Platform Rights:</strong> All core platform software, curriculum structures, visual interfaces, documentation, and algorithms remain the exclusive property of Artem AI.
              </li>
            </ul>
          </section>

          {/* Section 3 */}
          <section className="p-6 rounded-xl border border-border bg-surface">
            <h2 className="text-xl font-semibold text-text-primary mb-4 flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-primary" /> 3. Acceptable Use and Restrictions
            </h2>
            <p className="mb-4">
              To preserve service integrity for all developers, you agree not to:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Execute malicious payloads, fork bombs, or network probes within the browser or server code sandbox.</li>
              <li>Scrape, reverse-engineer, or bulk-export proprietary question sets and benchmark evaluations.</li>
              <li>Circumvent account rate limits or automate automated abuse against the AI endpoints.</li>
              <li>Share account credentials with unauthorized third parties.</li>
            </ul>
          </section>

          {/* Section 4 */}
          <section className="p-6 rounded-xl border border-border bg-surface">
            <h2 className="text-xl font-semibold text-text-primary mb-4">4. Disclaimers and Advisory Nature</h2>
            <p className="mb-3">
              Artem AI is an educational and preparation tool. While our feedback models, scoring rubrics, and readiness analytics strive for high accuracy, they do not guarantee employment, job offers, or specific interview outcomes with third-party employers.
            </p>
            <p>
              Services are provided on an &quot;as is&quot; and &quot;as available&quot; basis without warranties of any kind, whether express or implied.
            </p>
          </section>

          {/* Section 5 */}
          <section className="p-6 rounded-xl border border-border bg-surface">
            <h2 className="text-xl font-semibold text-text-primary mb-4">5. Limitation of Liability</h2>
            <p>
              To the maximum extent permitted by applicable law, Artem AI and its affiliates shall not be liable for any indirect, incidental, special, consequential, or punitive damages resulting from your use or inability to use the service.
            </p>
          </section>

          {/* Section 6 */}
          <section className="p-6 rounded-xl border border-border bg-surface">
            <h2 className="text-xl font-semibold text-text-primary mb-3">6. Governing Law and Amendments</h2>
            <p>
              These terms are governed by applicable laws. We reserve the right to amend these terms periodically. Continued use of the platform following notification of modifications constitutes acceptance of the revised terms.
            </p>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border py-8 px-6 text-center text-caption text-text-muted">
        <p>&copy; {new Date().getFullYear()} Artem AI. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default TermsConditions;

