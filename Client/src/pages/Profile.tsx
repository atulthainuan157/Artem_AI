import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { cn } from '@/lib/utils';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Input, { Textarea } from '@/components/ui/Input';
import { Dropdown } from '@/components/ui/Tabs';
import { Badge } from '@/components/ui/Badge';
import Modal from '@/components/ui/Modal';
import { useAuthStore } from '@/stores/authStore';
import { useToast } from '@/components/ui/Toast';
import {
  User, Mail, Briefcase, GraduationCap, Camera,
  Save, Lock, Bell, Settings, LogOut, Trash2, Shield,
  Eye, EyeOff, AlertTriangle, ChevronRight, Calendar,
  Download, KeyRound, CheckCircle2, XCircle, Smartphone,
  Laptop, Globe, RefreshCw, ShieldCheck, Check,
} from 'lucide-react';

const Profile: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const changePassword = useAuthStore((s) => s.changePassword);
  const deleteAccount = useAuthStore((s) => s.deleteAccount);
  const toast = useToast();
  const [activeSection, setActiveSection] = useState('profile');

  const isOnboarding = searchParams.get('onboarding') === 'true' || !user?.isProfileCompleted;

  // --- Profile state ---
  const [profile, setProfile] = useState({
    name: user?.name || '',
    email: user?.email || '',
    targetRole: user?.targetRole || '',
    experienceLevel: user?.experienceLevel || 'Intermediate',
    bio: user?.bio || '',
    preferredTechnologies: user?.preferredTechnologies || [],
  });
  const [newTechInput, setNewTechInput] = useState('');
  const [showAddTech, setShowAddTech] = useState(false);

  // --- Password state ---
  const [passwords, setPasswords] = useState({
    current: '',
    new: '',
    confirm: '',
  });
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });
  const [passwordErrors, setPasswordErrors] = useState<Record<string, string>>({});
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  // --- Delete account state ---
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  // --- Logout state ---
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  // --- Notifications state ---
  const [notifications, setNotifications] = useState([
    { id: 'interview-reports', label: 'Interview completion reports', description: 'Get notified after each interview', enabled: true },
    { id: 'weekly-summary', label: 'Weekly progress summary', description: 'Receive a weekly performance digest', enabled: true },
    { id: 'recommendations', label: 'New recommendations', description: 'AI-generated practice recommendations', enabled: false },
    { id: 'coding-results', label: 'Coding submission results', description: 'Notification when code is evaluated', enabled: true },
    { id: 'security-alerts', label: 'Security alerts', description: 'Login attempts and account changes', enabled: true },
    { id: 'product-updates', label: 'Product updates', description: 'New features and improvements', enabled: false },
  ]);

  // --- Profile update mutation ---
  const updateProfileMutation = useMutation({
    mutationFn: async (data: {
      name: string;
      targetRole: string;
      experienceLevel: string;
      bio?: string;
      preferredTechnologies?: string[];
    }) => {
      const res = await api.patch('/users/me', data);
      return res.data;
    },
    onSuccess: (data) => {
      if (data.data) {
        useAuthStore.getState().setUser(data.data);
      }
      toast.success('Profile saved', 'Your career profile has been updated.');
      if (isOnboarding || !user?.hasUploadedResume) {
        toast.info('Step 1 Completed', 'Navigating to Resume upload...');
        setTimeout(() => {
          navigate('/resume?onboarding=true');
        }, 500);
      }
    },
    onError: () => {
      toast.error('Update failed', 'Could not save your changes.');
    },
  });

  const handleSave = () => {
    updateProfileMutation.mutate({
      name: profile.name,
      targetRole: profile.targetRole,
      experienceLevel: profile.experienceLevel,
      bio: profile.bio,
      preferredTechnologies: profile.preferredTechnologies,
    });
  };

  // --- Password validation & criteria evaluation ---
  const COMMON_WEAK_PASSWORDS = new Set([
    'password', 'password1', 'password12', 'password123', 'password1234',
    '12345678', '123456789', 'qwerty123', 'admin123', 'welcome123',
    'letmein', 'letmein123', 'changeme', 'iloveyou', 'secret123',
  ]);

  const evaluatePasswordCriteria = (pass: string) => {
    const hasLength = pass.length >= 8;
    const hasUpper = /[A-Z]/.test(pass);
    const hasLower = /[a-z]/.test(pass);
    const hasDigit = /[0-9]/.test(pass);
    const hasSpecial = /[^A-Za-z0-9]/.test(pass);
    const isNotCommon = !COMMON_WEAK_PASSWORDS.has(pass.toLowerCase().trim());

    let score = 0;
    if (hasLength) score += 1;
    if (pass.length >= 12) score += 1;
    if (hasUpper && hasLower) score += 1;
    if (hasDigit && hasSpecial) score += 1;
    if (!isNotCommon) score = Math.min(score, 1);

    let strengthLabel = 'Too Weak';
    if (score >= 4 && hasLength && hasUpper && hasLower && hasDigit && hasSpecial && isNotCommon) {
      strengthLabel = 'Strong';
    } else if (score >= 3 && hasLength) {
      strengthLabel = 'Good';
    } else if (score >= 2 && hasLength) {
      strengthLabel = 'Fair';
    } else if (pass.length > 0) {
      strengthLabel = 'Weak';
    }

    return {
      hasLength,
      hasUpper,
      hasLower,
      hasDigit,
      hasSpecial,
      isNotCommon,
      score: Math.min(4, Math.max(0, score)),
      strengthLabel,
      isValid: hasLength && hasUpper && hasLower && hasDigit && hasSpecial && isNotCommon,
    };
  };

  const passwordCriteria = evaluatePasswordCriteria(passwords.new);

  // --- Sessions state & query ---
  const { data: sessionsData, refetch: refetchSessions } = useQuery({
    queryKey: ['user-sessions'],
    queryFn: async () => {
      const res = await api.get('/users/me/sessions');
      return res.data?.data;
    },
  });

  const [isRevokingSessions, setIsRevokingSessions] = useState(false);
  const handleRevokeAllSessions = async () => {
    setIsRevokingSessions(true);
    try {
      await api.post('/auth/logout-all');
      toast.success('Sessions Revoked', 'All active sessions on other devices have been signed out.');
      refetchSessions();
    } catch {
      toast.error('Failed', 'Could not revoke other sessions.');
    } finally {
      setIsRevokingSessions(false);
    }
  };

  // --- Data Export state ---
  const [isExportingData, setIsExportingData] = useState(false);
  const handleExportData = async () => {
    setIsExportingData(true);
    try {
      const res = await api.get('/users/me/export');
      const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(res.data?.data, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute('href', dataStr);
      downloadAnchor.setAttribute('download', `artem-data-export-${new Date().toISOString().slice(0, 10)}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      toast.success('Export Ready', 'Your full account data archive has been downloaded.');
    } catch {
      toast.error('Export Failed', 'Could not generate account data export.');
    } finally {
      setIsExportingData(false);
    }
  };

  // --- Password change ---
  const validatePasswords = () => {
    const errors: Record<string, string> = {};
    if (!passwords.current) errors.current = 'Current password is required';
    if (!passwords.new) {
      errors.new = 'New password is required';
    } else {
      if (!passwordCriteria.hasLength) {
        errors.new = 'Must be at least 8 characters long';
      } else if (!passwordCriteria.hasUpper || !passwordCriteria.hasLower) {
        errors.new = 'Must include both uppercase and lowercase letters';
      } else if (!passwordCriteria.hasDigit) {
        errors.new = 'Must include at least one number (0-9)';
      } else if (!passwordCriteria.hasSpecial) {
        errors.new = 'Must include at least one special character (!@#$%^&*)';
      } else if (!passwordCriteria.isNotCommon) {
        errors.new = 'This password is on the commonly compromised list. Choose a more unique password';
      }
    }
    if (!passwords.confirm) errors.confirm = 'Please confirm your new password';
    else if (passwords.new !== passwords.confirm) errors.confirm = 'Passwords do not match';
    if (passwords.current && passwords.new && passwords.current === passwords.new) {
      errors.new = 'New password must be different from current password';
    }
    setPasswordErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleChangePassword = async () => {
    if (!validatePasswords()) return;
    setIsChangingPassword(true);
    const result = await changePassword(passwords.current, passwords.new);
    setIsChangingPassword(false);

    if (result.success) {
      toast.success('Password changed', result.message);
      setPasswords({ current: '', new: '', confirm: '' });
      setPasswordErrors({});
    } else {
      toast.error('Failed', result.message);
      if (result.message.toLowerCase().includes('current password')) {
        setPasswordErrors({ current: result.message });
      } else if (result.message.toLowerCase().includes('security') || result.message.toLowerCase().includes('password')) {
        setPasswordErrors({ new: result.message });
      }
    }
  };

  // --- Logout ---
  const handleLogout = async () => {
    setShowLogoutModal(false);
    await logout();
    navigate('/', { replace: true });
  };

  // --- Delete account ---
  const handleDeleteAccount = async () => {
    if (!deletePassword) {
      setDeleteError('Password is required');
      return;
    }
    if (deleteConfirmText !== 'DELETE') {
      setDeleteError('Please type DELETE to confirm');
      return;
    }

    setIsDeleting(true);
    setDeleteError('');
    const result = await deleteAccount(deletePassword);
    setIsDeleting(false);

    if (result.success) {
      toast.success('Account deleted', 'Your account has been permanently deleted.');
      navigate('/', { replace: true });
    } else {
      setDeleteError(result.message);
    }
  };

  // --- Notification toggle ---
  const toggleNotification = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, enabled: !n.enabled } : n)),
    );
    toast.success('Preference saved', 'Notification preference updated.');
  };

  const sections = [
    { id: 'profile', label: 'Profile', icon: <User className="h-4 w-4" /> },
    { id: 'account', label: 'Account', icon: <Settings className="h-4 w-4" /> },
    { id: 'security', label: 'Security', icon: <Shield className="h-4 w-4" /> },
    { id: 'notifications', label: 'Notifications', icon: <Bell className="h-4 w-4" /> },
    { id: 'danger', label: 'Danger Zone', icon: <AlertTriangle className="h-4 w-4" /> },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {isOnboarding && (
        <div className="p-4 rounded-xl border border-primary/40 bg-primary/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-fade-in">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center text-primary font-bold shrink-0">
              1/2
            </div>
            <div>
              <h3 className="text-body font-semibold text-text-primary">Step 1 of 2: Complete Your Career Profile</h3>
              <p className="text-body-sm text-text-secondary">
                Provide your Target Role & Experience Level. Once saved, you'll be directed to upload your resume to unlock Artem's full suite.
              </p>
            </div>
          </div>
          <div className="text-caption font-semibold text-primary px-3 py-1 bg-primary/10 rounded-md border border-primary/30 shrink-0">
            Next: Resume Upload
          </div>
        </div>
      )}

      <div>
        <p className="landing-mono-label text-accent mb-2 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-cyan" />
          <span>ACCOUNT &amp; PREFERENCES</span>
        </p>
        <h1 className="font-display text-heading-1 text-text-primary">
          Profile &amp;{' '}
          <span className="font-editorial-serif text-gradient-cobalt-cyan font-normal text-[1.12em]">
            Settings.
          </span>
        </h1>
        <p className="text-body text-text-secondary mt-1">Manage your identity, security, and interview role targets</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Sidebar nav */}
        <div className="lg:w-56 shrink-0">
          <nav className="space-y-0.5">
            {sections.map((s) => (
              <button
                key={s.id}
                onClick={() => setActiveSection(s.id)}
                className={cn(
                  'w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-body-sm font-medium transition-colors',
                  activeSection === s.id
                    ? 'bg-primary/10 text-primary'
                    : 'text-text-secondary hover:text-text-primary hover:bg-surface-soft',
                  s.id === 'danger' && activeSection !== s.id && 'text-error/70 hover:text-error hover:bg-error/5',
                )}
              >
                {s.icon}
                {s.label}
                <ChevronRight className={cn(
                  'h-3.5 w-3.5 ml-auto transition-transform',
                  activeSection === s.id ? 'rotate-90' : '',
                )} />
              </button>
            ))}
          </nav>

          {/* Quick actions in sidebar */}
          <div className="mt-6 pt-6 border-t border-border space-y-2">
            <button
              onClick={() => setShowLogoutModal(true)}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-body-sm font-medium text-text-secondary hover:text-error hover:bg-error/5 transition-colors"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 space-y-5">
          {/* ===== PROFILE SECTION ===== */}
          {activeSection === 'profile' && (
            <>
              {/* Avatar Card */}
              <Card padding="lg">
                <div className="flex items-center gap-5">
                  <div className="relative">
                    <div className="w-20 h-20 rounded-md bg-gradient-to-br from-cobalt/20 via-surface-soft to-cyan/20 border border-cyan/35 flex items-center justify-center">
                      <span className="font-display text-display font-bold text-gradient-cobalt-cyan">{profile.name.charAt(0)}</span>
                    </div>
                    <button className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-cobalt text-white flex items-center justify-center shadow-soft" aria-label="Upload photo">
                      <Camera className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div>
                    <h2 className="text-heading-2 text-text-primary">{profile.name}</h2>
                    <p className="text-body-sm text-text-secondary">{profile.email}</p>
                    <div className="flex items-center gap-2 mt-2">
                      <Badge variant="info">{profile.targetRole}</Badge>
                      <Badge variant="outline">{profile.experienceLevel}</Badge>
                    </div>
                  </div>
                </div>
              </Card>

              {/* Edit Form */}
              <Card padding="lg">
                <CardHeader>
                  <CardTitle>Personal Information</CardTitle>
                </CardHeader>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <Input
                    label="Full Name"
                    value={profile.name}
                    onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                    leftIcon={<User className="h-4 w-4" />}
                  />
                  <Input
                    label="Email"
                    value={profile.email}
                    onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                    leftIcon={<Mail className="h-4 w-4" />}
                    disabled
                    hint="Email cannot be changed"
                  />
                  <Input
                    label="Target Role"
                    value={profile.targetRole}
                    onChange={(e) => setProfile({ ...profile, targetRole: e.target.value })}
                    leftIcon={<Briefcase className="h-4 w-4" />}
                  />
                  <Dropdown
                    label="Experience Level"
                    value={profile.experienceLevel}
                    onChange={(v) => setProfile({ ...profile, experienceLevel: v })}
                    options={[
                      { value: 'Beginner', label: 'Beginner' },
                      { value: 'Intermediate', label: 'Intermediate' },
                      { value: 'Advanced', label: 'Advanced' },
                    ]}
                  />
                </div>
                <div className="mt-5">
                  <Textarea
                    label="Bio"
                    value={profile.bio}
                    onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                    placeholder="Tell us about yourself..."
                  />
                </div>
                <div className="mt-5">
                  <p className="text-body-sm font-medium text-text-primary mb-2">Preferred Technologies</p>
                  <div className="flex flex-wrap items-center gap-2">
                    {profile.preferredTechnologies.map((tech) => (
                      <span
                        key={tech}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-caption font-medium bg-primary/10 text-primary border border-primary/20"
                      >
                        {tech}
                        <button
                          type="button"
                          onClick={() =>
                            setProfile({
                              ...profile,
                              preferredTechnologies: profile.preferredTechnologies.filter((t) => t !== tech),
                            })
                          }
                          className="hover:text-error transition-colors font-bold"
                          title="Remove"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                    {showAddTech ? (
                      <div className="inline-flex items-center gap-1">
                        <input
                          type="text"
                          value={newTechInput}
                          onChange={(e) => setNewTechInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              const val = newTechInput.trim();
                              if (val && !profile.preferredTechnologies.includes(val)) {
                                setProfile({
                                  ...profile,
                                  preferredTechnologies: [...profile.preferredTechnologies, val],
                                });
                              }
                              setNewTechInput('');
                              setShowAddTech(false);
                            } else if (e.key === 'Escape') {
                              setShowAddTech(false);
                              setNewTechInput('');
                            }
                          }}
                          placeholder="e.g. Docker"
                          className="px-2.5 py-1 text-caption rounded-md border border-primary bg-surface text-text-primary focus:outline-none"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const val = newTechInput.trim();
                            if (val && !profile.preferredTechnologies.includes(val)) {
                              setProfile({
                                ...profile,
                                preferredTechnologies: [...profile.preferredTechnologies, val],
                              });
                            }
                            setNewTechInput('');
                            setShowAddTech(false);
                          }}
                          className="text-caption font-semibold text-primary px-1.5 hover:underline"
                        >
                          Add
                        </button>
                        <button
                          type="button"
                          onClick={() => { setShowAddTech(false); setNewTechInput(''); }}
                          className="text-caption text-text-muted px-1"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setShowAddTech(true)}
                        className="px-2.5 py-1 text-caption font-medium text-text-muted border border-dashed border-border-strong rounded-md hover:border-primary hover:text-primary transition-colors"
                      >
                        + Add
                      </button>
                    )}
                  </div>
                </div>
                <div className="flex justify-end mt-6">
                  <Button
                    variant="primary"
                    onClick={handleSave}
                    isLoading={updateProfileMutation.isPending}
                    leftIcon={<Save className="h-4 w-4" />}
                  >
                    Save Changes
                  </Button>
                </div>
              </Card>
            </>
          )}

          {/* ===== ACCOUNT SECTION ===== */}
          {activeSection === 'account' && (
            <>
              {/* Account overview */}
              <Card padding="lg">
                <CardHeader>
                  <CardTitle>Account Overview</CardTitle>
                </CardHeader>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex items-center gap-3 p-4 rounded-xl bg-surface-soft/50 border border-border">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Mail className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-caption text-text-muted">Email Address</p>
                      <p className="text-body-sm font-medium text-text-primary">{user?.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-4 rounded-xl bg-surface-soft/50 border border-border">
                    <div className="w-10 h-10 rounded-lg bg-success/10 flex items-center justify-center">
                      <Shield className="h-5 w-5 text-success" />
                    </div>
                    <div>
                      <p className="text-caption text-text-muted">Account Status</p>
                      <p className="text-body-sm font-medium text-success">Active</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-4 rounded-xl bg-surface-soft/50 border border-border">
                    <div className="w-10 h-10 rounded-lg bg-warning/10 flex items-center justify-center">
                      <Briefcase className="h-5 w-5 text-warning" />
                    </div>
                    <div>
                      <p className="text-caption text-text-muted">Role</p>
                      <p className="text-body-sm font-medium text-text-primary">{user?.role || 'User'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-4 rounded-xl bg-surface-soft/50 border border-border">
                    <div className="w-10 h-10 rounded-lg bg-info/10 flex items-center justify-center">
                      <Calendar className="h-5 w-5 text-info" />
                    </div>
                    <div>
                      <p className="text-caption text-text-muted">Member Since</p>
                      <p className="text-body-sm font-medium text-text-primary">
                        {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                      </p>
                    </div>
                  </div>
                </div>
              </Card>

              {/* Session Management */}
              <Card padding="lg">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Session & Device Management</CardTitle>
                    <Badge variant="outline" className="text-primary border-primary/30">
                      {sessionsData?.activeSessionsCount || 1} Active Session{(sessionsData?.activeSessionsCount || 1) > 1 ? 's' : ''}
                    </Badge>
                  </div>
                </CardHeader>

                <div className="space-y-3">
                  <div className="flex items-center justify-between p-4 rounded-xl bg-surface-soft/50 border border-border">
                    <div className="flex items-center gap-3.5">
                      <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                        <Laptop className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-body-sm font-semibold text-text-primary">Current Session</p>
                          <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
                          <Badge variant="outline" size="sm" className="bg-success/10 text-success border-success/20">Active Now</Badge>
                        </div>
                        <p className="text-caption text-text-muted mt-0.5">
                          IP: {sessionsData?.currentDevice?.ip || '127.0.0.1'} · {sessionsData?.currentDevice?.userAgent || 'Current Web Browser'}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<LogOut className="h-3.5 w-3.5" />}
                      onClick={() => setShowLogoutModal(true)}
                    >
                      Sign Out
                    </Button>
                  </div>

                  {(sessionsData?.activeSessionsCount || 1) > 1 && (
                    <div className="flex items-center justify-between p-3.5 rounded-xl border border-warning/30 bg-warning/5">
                      <div className="flex items-center gap-2.5">
                        <Smartphone className="h-4 w-4 text-warning" />
                        <p className="text-caption text-text-secondary">
                          {(sessionsData?.activeSessionsCount || 1) - 1} other device session(s) active
                        </p>
                      </div>
                      <Button
                        variant="secondary"
                        size="sm"
                        isLoading={isRevokingSessions}
                        onClick={handleRevokeAllSessions}
                      >
                        Revoke Other Sessions
                      </Button>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between mt-4 pt-3 border-t border-border text-caption text-text-muted">
                  <span>Revoking sessions immediately invalidates all refresh tokens on other devices.</span>
                  {(sessionsData?.activeSessionsCount || 1) > 1 && (
                    <button
                      onClick={handleRevokeAllSessions}
                      disabled={isRevokingSessions}
                      className="text-error hover:underline font-medium text-caption ml-2"
                    >
                      Sign out everywhere else
                    </button>
                  )}
                </div>
              </Card>

              {/* Data Export & Privacy Controls */}
              <Card padding="lg">
                <CardHeader>
                  <CardTitle>Data & Privacy Controls</CardTitle>
                </CardHeader>
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-4 p-4 rounded-xl bg-surface-soft/50 border border-border">
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                        <Download className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="text-body-sm font-semibold text-text-primary">Export Your Account Data</p>
                        <p className="text-caption text-text-muted mt-0.5">
                          Download a complete, machine-readable JSON archive of your interview transcripts, evaluations, coding submissions, progress tracking, and learning roadmap.
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={handleExportData}
                      isLoading={isExportingData}
                      leftIcon={<Download className="h-3.5 w-3.5" />}
                    >
                      Export JSON
                    </Button>
                  </div>

                  <div className="p-4 rounded-xl bg-surface-soft/30 border border-border space-y-3">
                    <p className="text-body-sm font-semibold text-text-primary">Data Retention & Privacy Principles</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-caption text-text-secondary">
                      <div className="flex items-start gap-2">
                        <ShieldCheck className="h-4 w-4 text-success shrink-0 mt-0.5" />
                        <span>All resume and interview transcripts are strictly private and never shared with third parties.</span>
                      </div>
                      <div className="flex items-start gap-2">
                        <ShieldCheck className="h-4 w-4 text-success shrink-0 mt-0.5" />
                        <span>Account deletion completely purges your data across all Artem AI databases.</span>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            </>
          )}

          {/* ===== SECURITY SECTION ===== */}
          {activeSection === 'security' && (
            <>
              {/* Change Password */}
              <Card padding="lg">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Change Password</CardTitle>
                    <Badge variant="outline" className={cn(
                      passwordCriteria.strengthLabel === 'Strong' ? 'bg-success/10 text-success border-success/30' :
                      passwordCriteria.strengthLabel === 'Good' ? 'bg-info/10 text-info border-info/30' :
                      passwordCriteria.strengthLabel === 'Fair' ? 'bg-warning/10 text-warning border-warning/30' :
                      'bg-surface-soft text-text-muted'
                    )}>
                      Strength: {passwords.new ? passwordCriteria.strengthLabel : 'Enter Password'}
                    </Badge>
                  </div>
                </CardHeader>
                <div className="space-y-4 max-w-md">
                  <div className="relative">
                    <Input
                      label="Current Password"
                      type={showPasswords.current ? 'text' : 'password'}
                      value={passwords.current}
                      onChange={(e) => {
                        setPasswords({ ...passwords, current: e.target.value });
                        setPasswordErrors((prev) => ({ ...prev, current: '' }));
                      }}
                      leftIcon={<Lock className="h-4 w-4" />}
                      error={passwordErrors.current}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasswords({ ...showPasswords, current: !showPasswords.current })}
                      className="absolute right-3 top-[38px] text-text-muted hover:text-text-primary transition-colors"
                      aria-label={showPasswords.current ? 'Hide password' : 'Show password'}
                    >
                      {showPasswords.current ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>

                  <div className="relative">
                    <Input
                      label="New Password"
                      type={showPasswords.new ? 'text' : 'password'}
                      value={passwords.new}
                      onChange={(e) => {
                        setPasswords({ ...passwords, new: e.target.value });
                        setPasswordErrors((prev) => ({ ...prev, new: '' }));
                      }}
                      leftIcon={<KeyRound className="h-4 w-4" />}
                      error={passwordErrors.new}
                      hint="Must be at least 8 characters with mixed case, numbers, and symbols"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasswords({ ...showPasswords, new: !showPasswords.new })}
                      className="absolute right-3 top-[38px] text-text-muted hover:text-text-primary transition-colors"
                      aria-label={showPasswords.new ? 'Hide password' : 'Show password'}
                    >
                      {showPasswords.new ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>

                  {/* Password strength progress bar */}
                  {passwords.new && (
                    <div className="space-y-1.5 pt-1">
                      <div className="flex gap-1.5">
                        {[1, 2, 3, 4].map((i) => (
                          <div
                            key={i}
                            className={cn(
                              'h-1.5 flex-1 rounded-full transition-all duration-300',
                              i <= passwordCriteria.score
                                ? passwordCriteria.score <= 1
                                  ? 'bg-error'
                                  : passwordCriteria.score === 2
                                    ? 'bg-warning'
                                    : passwordCriteria.score === 3
                                      ? 'bg-info'
                                      : 'bg-success'
                                : 'bg-surface-soft border border-border/50',
                            )}
                          />
                        ))}
                      </div>
                      <div className="flex items-center justify-between text-caption">
                        <span className="text-text-muted">Password Strength</span>
                        <span className={cn(
                          'font-semibold',
                          passwordCriteria.strengthLabel === 'Strong' ? 'text-success' :
                          passwordCriteria.strengthLabel === 'Good' ? 'text-info' :
                          passwordCriteria.strengthLabel === 'Fair' ? 'text-warning' : 'text-error'
                        )}>
                          {passwordCriteria.strengthLabel}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Live requirements checklist */}
                  <div className="p-3.5 rounded-xl bg-surface-soft/60 border border-border space-y-2 text-caption">
                    <p className="font-semibold text-text-primary text-[0.75rem]">Password Security Requirements:</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      <div className="flex items-center gap-1.5">
                        {passwordCriteria.hasLength ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                        ) : (
                          <div className="w-3.5 h-3.5 rounded-full border border-border shrink-0" />
                        )}
                        <span className={passwordCriteria.hasLength ? 'text-text-primary font-medium' : 'text-text-muted'}>
                          8+ characters
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {passwordCriteria.hasUpper && passwordCriteria.hasLower ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                        ) : (
                          <div className="w-3.5 h-3.5 rounded-full border border-border shrink-0" />
                        )}
                        <span className={passwordCriteria.hasUpper && passwordCriteria.hasLower ? 'text-text-primary font-medium' : 'text-text-muted'}>
                          Uppercase & lowercase
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {passwordCriteria.hasDigit ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                        ) : (
                          <div className="w-3.5 h-3.5 rounded-full border border-border shrink-0" />
                        )}
                        <span className={passwordCriteria.hasDigit ? 'text-text-primary font-medium' : 'text-text-muted'}>
                          At least 1 number (0-9)
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {passwordCriteria.hasSpecial ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                        ) : (
                          <div className="w-3.5 h-3.5 rounded-full border border-border shrink-0" />
                        )}
                        <span className={passwordCriteria.hasSpecial ? 'text-text-primary font-medium' : 'text-text-muted'}>
                          Special symbol (!@#$%^&*)
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 sm:col-span-2">
                        {passwordCriteria.isNotCommon ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5 text-error" />
                        )}
                        <span className={passwordCriteria.isNotCommon ? 'text-text-primary font-medium' : 'text-error font-medium'}>
                          Not a commonly compromised password
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="relative">
                    <Input
                      label="Confirm New Password"
                      type={showPasswords.confirm ? 'text' : 'password'}
                      value={passwords.confirm}
                      onChange={(e) => {
                        setPasswords({ ...passwords, confirm: e.target.value });
                        setPasswordErrors((prev) => ({ ...prev, confirm: '' }));
                      }}
                      leftIcon={<Lock className="h-4 w-4" />}
                      error={passwordErrors.confirm}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasswords({ ...showPasswords, confirm: !showPasswords.confirm })}
                      className="absolute right-3 top-[38px] text-text-muted hover:text-text-primary transition-colors"
                      aria-label={showPasswords.confirm ? 'Hide password' : 'Show password'}
                    >
                      {showPasswords.confirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>

                  <Button
                    variant="primary"
                    onClick={handleChangePassword}
                    isLoading={isChangingPassword}
                    disabled={passwords.new.length > 0 && !passwordCriteria.isValid}
                    leftIcon={<Save className="h-4 w-4" />}
                  >
                    Update Password
                  </Button>
                </div>
              </Card>

              {/* Security Tips */}
              <Card padding="lg" className="border-border">
                <CardHeader>
                  <CardTitle>Security Tips</CardTitle>
                </CardHeader>
                <div className="space-y-3">
                  {[
                    { icon: <KeyRound className="h-4 w-4" />, text: 'Use a unique password that you don\'t use on other sites' },
                    { icon: <Shield className="h-4 w-4" />, text: 'Include a mix of letters, numbers, and special characters' },
                    { icon: <Lock className="h-4 w-4" />, text: 'Avoid using personal information in your password' },
                  ].map((tip, i) => (
                    <div key={i} className="flex items-start gap-3 p-3 rounded-lg bg-surface-soft/50">
                      <span className="text-primary mt-0.5">{tip.icon}</span>
                      <p className="text-body-sm text-text-secondary">{tip.text}</p>
                    </div>
                  ))}
                </div>
              </Card>
            </>
          )}

          {/* ===== NOTIFICATIONS SECTION ===== */}
          {activeSection === 'notifications' && (
            <Card padding="lg">
              <CardHeader>
                <CardTitle>Notification Preferences</CardTitle>
              </CardHeader>
              <div className="space-y-1">
                {notifications.map((pref) => (
                  <div key={pref.id} className="flex items-center justify-between py-3.5 px-3 rounded-lg hover:bg-surface-soft/50 transition-colors border-b border-border last:border-0">
                    <div>
                      <p className="text-body-sm font-medium text-text-primary">{pref.label}</p>
                      <p className="text-caption text-text-muted">{pref.description}</p>
                    </div>
                    <button
                      onClick={() => toggleNotification(pref.id)}
                      className={cn(
                        'w-11 h-6 rounded-full transition-colors duration-200 relative shrink-0 ml-4',
                        pref.enabled ? 'bg-primary' : 'bg-border-strong',
                      )}
                      role="switch"
                      aria-checked={pref.enabled}
                      aria-label={`Toggle ${pref.label}`}
                    >
                      <span className={cn(
                        'absolute top-0.5 w-5 h-5 bg-white rounded-full transition-transform duration-200 shadow-soft',
                        pref.enabled ? 'translate-x-[22px]' : 'translate-x-0.5',
                      )} />
                    </button>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* ===== DANGER ZONE ===== */}
          {activeSection === 'danger' && (
            <>
              <Card padding="lg" className="border-error/20">
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-error" />
                    <CardTitle className="text-error">Danger Zone</CardTitle>
                  </div>
                </CardHeader>
                <p className="text-body-sm text-text-secondary mb-5">
                  Actions in this section are irreversible. Please proceed with caution.
                </p>

                {/* Sign out */}
                <div className="flex items-center justify-between p-4 rounded-xl border border-border mb-3">
                  <div>
                    <p className="text-body-sm font-medium text-text-primary">Sign Out</p>
                    <p className="text-caption text-text-muted">End your current session on this device</p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={<LogOut className="h-3.5 w-3.5" />}
                    onClick={() => setShowLogoutModal(true)}
                  >
                    Sign Out
                  </Button>
                </div>

                {/* Delete account */}
                <div className="flex items-center justify-between p-4 rounded-xl border border-error/30 bg-error/5">
                  <div>
                    <p className="text-body-sm font-medium text-error">Delete Account</p>
                    <p className="text-caption text-text-muted">
                      Permanently delete your account and all associated data. This cannot be undone.
                    </p>
                  </div>
                  <Button
                    variant="danger"
                    size="sm"
                    leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                    onClick={() => {
                      setShowDeleteModal(true);
                      setDeletePassword('');
                      setDeleteConfirmText('');
                      setDeleteError('');
                    }}
                  >
                    Delete Account
                  </Button>
                </div>
              </Card>

              {/* What gets deleted */}
              <Card padding="lg">
                <CardHeader>
                  <CardTitle>What happens when you delete your account?</CardTitle>
                </CardHeader>
                <div className="space-y-3">
                  {[
                    'All your interview recordings and transcripts will be permanently deleted',
                    'Your coding submissions and evaluation history will be removed',
                    'Resume analysis data will be erased',
                    'Progress tracking and learning roadmap data will be lost',
                    'Your account cannot be recovered after deletion',
                  ].map((item, i) => (
                    <div key={i} className="flex items-start gap-2.5">
                      <div className="w-1.5 h-1.5 rounded-full bg-error mt-2 shrink-0" />
                      <p className="text-body-sm text-text-secondary">{item}</p>
                    </div>
                  ))}
                </div>
              </Card>
            </>
          )}
        </div>
      </div>

      {/* ===== LOGOUT MODAL ===== */}
      <Modal isOpen={showLogoutModal} onClose={() => setShowLogoutModal(false)} title="Sign Out" size="sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-warning/10 flex items-center justify-center">
            <LogOut className="h-5 w-5 text-warning" />
          </div>
          <div>
            <p className="text-body font-medium text-text-primary">Are you sure?</p>
            <p className="text-body-sm text-text-secondary">You'll need to sign in again to access your account.</p>
          </div>
        </div>
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setShowLogoutModal(false)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleLogout} leftIcon={<LogOut className="h-4 w-4" />}>
            Sign Out
          </Button>
        </div>
      </Modal>

      {/* ===== DELETE ACCOUNT MODAL ===== */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Delete Account"
        size="md"
      >
        <div className="space-y-5">
          <div className="flex items-start gap-3 p-4 rounded-xl bg-error/5 border border-error/20">
            <AlertTriangle className="h-5 w-5 text-error shrink-0 mt-0.5" />
            <div>
              <p className="text-body-sm font-medium text-error">This action is permanent</p>
              <p className="text-caption text-text-secondary mt-1">
                Deleting your account will permanently remove all your data, including interview history,
                coding submissions, resume analyses, and progress tracking. This cannot be undone.
              </p>
            </div>
          </div>

          <Input
            label="Enter your password to confirm"
            type="password"
            value={deletePassword}
            onChange={(e) => {
              setDeletePassword(e.target.value);
              setDeleteError('');
            }}
            leftIcon={<Lock className="h-4 w-4" />}
            error={deleteError && deleteError.toLowerCase().includes('password') ? deleteError : undefined}
            placeholder="Your current password"
          />

          <div>
            <label className="block text-body-sm font-medium text-text-primary mb-1.5">
              Type <span className="font-bold text-error">DELETE</span> to confirm
            </label>
            <input
              type="text"
              value={deleteConfirmText}
              onChange={(e) => {
                setDeleteConfirmText(e.target.value.toUpperCase());
                setDeleteError('');
              }}
              className={cn(
                'w-full h-10 px-3 bg-surface border rounded-lg text-body text-text-primary placeholder:text-text-muted transition-colors duration-200',
                'focus:outline-none focus:ring-1',
                deleteConfirmText === 'DELETE'
                  ? 'border-error focus:border-error focus:ring-error'
                  : 'border-border focus:border-primary focus:ring-primary',
              )}
              placeholder="DELETE"
            />
          </div>

          {deleteError && !deleteError.toLowerCase().includes('password') && (
            <p className="text-caption text-error">{deleteError}</p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setShowDeleteModal(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={handleDeleteAccount}
              isLoading={isDeleting}
              disabled={deleteConfirmText !== 'DELETE' || !deletePassword}
              leftIcon={<Trash2 className="h-4 w-4" />}
            >
              Permanently Delete Account
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Profile;
