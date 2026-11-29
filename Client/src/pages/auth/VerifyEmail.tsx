import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle, ArrowRight } from 'lucide-react';
import AuthLayout from '@/components/layout/AuthLayout';
import Button from '@/components/ui/Button';

const VerifyEmail: React.FC = () => (
  <AuthLayout
    title="Email verified"
    subtitle="Your email has been successfully verified."
  >
    <div className="space-y-5">
      <div className="p-4 rounded-md bg-surface border border-border flex items-start gap-3">
        <div className="w-9 h-9 rounded-md bg-lime-accent/15 text-lime-accent inline-flex items-center justify-center shrink-0">
          <CheckCircle className="h-4 w-4" />
        </div>
        <p className="text-sm text-text-secondary leading-relaxed">
          You can now access mock interviews, coding challenges, and resume analysis in your workspace.
        </p>
      </div>
      <Link to="/dashboard" className="block">
        <Button
          variant="gradient"
          size="lg"
          className="w-full group"
          rightIcon={<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />}
        >
          Go to Dashboard
        </Button>
      </Link>
    </div>
  </AuthLayout>
);

export default VerifyEmail;
