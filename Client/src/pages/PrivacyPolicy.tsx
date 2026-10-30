import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, ArrowLeft, Lock, Database, Eye, FileText, CheckCircle2 } from 'lucide-react';
import artemLogo from '@/public/Artem_Cosmic_Archer_Logo.png';

const PrivacyPolicy: React.FC = () => {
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
            <Shield className="w-3.5 h-3.5" /> Privacy Policy
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-text-primary tracking-tight">
            Privacy Policy
          </h1>
          <p className="mt-3 text-text-secondary text-body-lg">
            Last updated: October 30, 2026. This policy describes how Artem AI collects, uses, and safeguards your information.
          </p>
        </div>

        <div className="space-y-10 text-body leading-relaxed text-text-secondary">
          {/* Section 1 */}
          <section className="p-6 rounded-xl border border-border bg-surface">
            <h2 className="text-xl font-semibold text-text-primary mb-4 flex items-center gap-2">
              <Database className="w-5 h-5 text-primary" /> 1. Information We Collect
            </h2>
            <p className="mb-4">
              We collect information to provide, maintain, and improve our interview preparation services. This includes:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>
                <strong className="text-text-primary">Account Information:</strong> When you register, we collect your name, email address, password hash, and profile details such as target roles and experience level.
              </li>
              <li>
                <strong className="text-text-primary">Resume and Career Data:</strong> If you upload a resume for analysis, we extract plain text to analyze keywords, experience, and role alignment.
              </li>
              <li>
                <strong className="text-text-primary">Practice and Coding Submissions:</strong> Code solutions, test case results, runtime metrics, and answers submitted in mock interviews.
              </li>
              <li>
                <strong className="text-text-primary">Audio and Voice Sessions:</strong> When you participate in live voice interviews, temporary streaming audio is converted to text for analysis. Audio streams are discarded after transcription.
              </li>
            </ul>
          </section>

          {/* Section 2 */}
          <section className="p-6 rounded-xl border border-border bg-surface">
            <h2 className="text-xl font-semibold text-text-primary mb-4 flex items-center gap-2">
              <Eye className="w-5 h-5 text-primary" /> 2. How We Use Your Information
            </h2>
            <p className="mb-4">
              Your data is used solely to deliver personalized preparation tools and actionable feedback. Specifically:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>To evaluate mock interview responses and generate contextual feedback.</li>
              <li>To compile code submissions and compute test suite correctness.</li>
              <li>To analyze resumes against industry job descriptions.</li>
              <li>To track preparation velocity, readiness scores, and skill progression over time.</li>
            </ul>
            <div className="mt-4 p-4 rounded-lg bg-surface-soft border border-border text-text-primary text-sm flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-success shrink-0 mt-0.5" />
              <span>
                <strong>Zero Public Training:</strong> We do not sell your personal data, and we do not use your private code submissions, resumes, or interview audio to train public generative AI models.
              </span>
            </div>
          </section>

          {/* Section 3 */}
          <section className="p-6 rounded-xl border border-border bg-surface">
            <h2 className="text-xl font-semibold text-text-primary mb-4 flex items-center gap-2">
              <Lock className="w-5 h-5 text-primary" /> 3. Data Protection and Security
            </h2>
            <p className="mb-4">
              Security is foundational to our platform architecture:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>
                <strong className="text-text-primary">Encryption in Transit:</strong> All web traffic and API calls are enforced over TLS 1.3 encryption.
              </li>
              <li>
                <strong className="text-text-primary">Encryption at Rest:</strong> Database assets, user profiles, and storage volumes are encrypted using industry-standard AES-256 protocols.
              </li>
              <li>
                <strong className="text-text-primary">Authentication Security:</strong> Authentication credentials and sessions are secured via HTTP-only, SameSite cookies to mitigate cross-site scripting risks.
              </li>
            </ul>
          </section>

          {/* Section 4 */}
          <section className="p-6 rounded-xl border border-border bg-surface">
            <h2 className="text-xl font-semibold text-text-primary mb-4 flex items-center gap-2">
              <FileText className="w-5 h-5 text-primary" /> 4. Your Rights and Data Deletion
            </h2>
            <p className="mb-4">
              You maintain full ownership and control over your data at all times. You have the right to:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Access, export, or download your complete preparation history, interview scores, and uploaded resumes.</li>
              <li>Request immediate deletion of your resume files and interview audio logs.</li>
              <li>Permanently delete your Artem account and all associated historical records directly from your account settings.</li>
            </ul>
          </section>

          {/* Section 5 */}
          <section className="p-6 rounded-xl border border-border bg-surface">
            <h2 className="text-xl font-semibold text-text-primary mb-3">5. Contact and Inquiries</h2>
            <p>
              For inquiries regarding this privacy policy or to exercise your data protection rights, please contact our privacy team at <span className="text-text-primary font-mono text-sm">privacy@artem.ai</span>.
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

export default PrivacyPolicy;

