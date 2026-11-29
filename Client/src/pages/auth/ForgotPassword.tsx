import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthLayout from '@/components/layout/AuthLayout';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { Mail, ArrowLeft, ArrowRight } from 'lucide-react';

const ForgotPassword: React.FC = () => {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  return (
    <AuthLayout
      title={sent ? 'Check your email' : 'Reset your password'}
      subtitle={
        sent
          ? `We sent a password reset link to ${email}`
          : "Enter your email and we'll send you a reset link."
      }
      footer={
        <Link
          to="/login"
          className="text-xs sm:text-body-sm text-accent hover:underline font-medium inline-flex items-center gap-1.5"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to sign in
        </Link>
      }
    >
      {sent ? (
        <div className="p-4 rounded-md bg-surface border border-border flex items-start gap-3">
          <div className="w-9 h-9 rounded-md bg-lime-accent/15 text-lime-accent inline-flex items-center justify-center shrink-0">
            <Mail className="h-4 w-4" />
          </div>
          <p className="text-sm text-text-secondary leading-relaxed">
            Open the link in your inbox to choose a new password and return to your workspace.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <Input
            label="Email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            leftIcon={<Mail className="h-4 w-4" />}
          />
          <Button
            variant="gradient"
            size="lg"
            className="w-full group"
            onClick={() => setSent(true)}
            disabled={!email}
            rightIcon={<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />}
          >
            Send Reset Link
          </Button>
        </div>
      )}
    </AuthLayout>
  );
};

export default ForgotPassword;
