import React from 'react';
import { Link } from 'react-router-dom';
import AuthLayout from '@/components/layout/AuthLayout';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { Lock, ArrowLeft, ArrowRight } from 'lucide-react';

const ResetPassword: React.FC = () => (
  <AuthLayout
    title="Set new password"
    subtitle="Enter your new password below."
    footer={
      <Link
        to="/login"
        className="text-xs sm:text-body-sm text-accent hover:underline font-medium inline-flex items-center gap-1.5"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to sign in
      </Link>
    }
  >
    <div className="space-y-4">
      <Input
        label="New Password"
        type="password"
        placeholder="••••••••"
        leftIcon={<Lock className="h-4 w-4" />}
        hint="At least 8 characters"
      />
      <Input
        label="Confirm Password"
        type="password"
        placeholder="••••••••"
        leftIcon={<Lock className="h-4 w-4" />}
      />
      <Button
        variant="gradient"
        size="lg"
        className="w-full group"
        rightIcon={<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />}
      >
        Reset Password
      </Button>
    </div>
  </AuthLayout>
);

export default ResetPassword;
