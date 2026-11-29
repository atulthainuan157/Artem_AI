import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import AuthLayout from '@/components/layout/AuthLayout';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { Mail, Lock, User, ArrowRight } from 'lucide-react';

const Register: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const register = useAuthStore((s) => s.register);
  const isLoading = useAuthStore((s) => s.isLoading);
  const error = useAuthStore((s) => s.error);
  const clearError = useAuthStore((s) => s.clearError);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      useAuthStore.setState({ error: 'Passwords do not match' });
      return;
    }
    if (password.length < 8) {
      useAuthStore.setState({ error: 'Password must be at least 8 characters' });
      return;
    }
    const success = await register({ name, email, password });
    if (success) {
      navigate('/profile?onboarding=true');
    }
  };

  return (
    <AuthLayout
      title={
        <>
          Create your{' '}
          <span className="font-editorial-serif text-gradient-lime-emerald font-normal text-[1.12em]">
            account.
          </span>
        </>
      }
      subtitle="Create a profile for your interview practice."
      footer={
        <p className="text-xs sm:text-body-sm text-text-secondary">
          Already have an account?{' '}
          <Link to="/login" className="text-cyan hover:underline font-medium transition-colors">
            Sign in
          </Link>
        </p>
      }
    >
      <form className="space-y-4" onSubmit={handleSubmit}>
        {error && (
          <div className="p-3 rounded-md bg-error/10 border border-error/25 text-error text-body-sm font-medium">
            {error}
          </div>
        )}

        <Input
          label="Full Name"
          placeholder="Alex Morgan"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            clearError();
          }}
          leftIcon={<User className="h-4 w-4" />}
          required
        />

        <Input
          label="Email"
          type="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            clearError();
          }}
          leftIcon={<Mail className="h-4 w-4" />}
          required
        />

        <Input
          label="Password"
          type="password"
          placeholder="••••••••"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            clearError();
          }}
          leftIcon={<Lock className="h-4 w-4" />}
          hint="At least 8 characters"
          required
        />

        <Input
          label="Confirm Password"
          type="password"
          placeholder="••••••••"
          value={confirmPassword}
          onChange={(e) => {
            setConfirmPassword(e.target.value);
            clearError();
          }}
          leftIcon={<Lock className="h-4 w-4" />}
          required
        />

        <div className="pt-1">
          <Button
            type="submit"
            variant="gradient"
            size="lg"
            className="w-full group"
            rightIcon={<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />}
            disabled={isLoading || !name || !email || !password || !confirmPassword}
          >
            {isLoading ? 'Creating account...' : 'Create Account'}
          </Button>
        </div>
      </form>
    </AuthLayout>
  );
};

export default Register;
