'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import api from '@/lib/axios';

interface SettingsForm {
  adminNotificationEmailsRaw: string;
  schedulerEnabled: boolean;
  schedulerHour: string;
  schedulerMinute: string;
}

interface PasswordForm {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

interface RunResult {
  sent: number;
  failed: number;
  processed: number;
}

// Convert hour + minute to cron expression  e.g. "20", "00" → "0 20 * * *"
const toCron = (hour: string, minute: string) => `${parseInt(minute)} ${parseInt(hour)} * * *`;

// Parse cron to hour + minute  e.g. "0 20 * * *" → { hour: "20", minute: "00" }
const parseCron = (expr: string): { hour: string; minute: string } => {
  const parts = (expr || '0 20 * * *').split(' ');
  return {
    minute: (parts[0] || '0').padStart(2, '0'),
    hour: (parts[1] || '20').padStart(2, '0'),
  };
};

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES = ['00', '15', '30', '45'];

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [running, setRunning] = useState(false);
  const [runResult, setRunResult] = useState<RunResult | null>(null);
  const [currentCron, setCurrentCron] = useState('0 20 * * *');

  const { register, handleSubmit, reset, watch } = useForm<SettingsForm>();
  const {
    register: registerPwd,
    handleSubmit: handleSubmitPwd,
    reset: resetPwd,
    watch: watchPwd,
    formState: { errors: pwdErrors },
  } = useForm<PasswordForm>();

  const schedulerEnabled = watch('schedulerEnabled');

  useEffect(() => {
    api.get('/settings').then(({ data }) => {
      const s = data.data;
      const cron = s.schedulerCron || s.currentCronExpression || '0 20 * * *';
      const { hour, minute } = parseCron(cron);
      setCurrentCron(cron);
      reset({
        adminNotificationEmailsRaw: (s.adminNotificationEmails || []).join(', '),
        schedulerEnabled: s.schedulerEnabled !== false,
        schedulerHour: hour,
        schedulerMinute: minute,
      });
    }).catch(() => toast.error('Failed to load settings'))
      .finally(() => setLoading(false));
  }, [reset]);

  const onSubmitSettings = async (formData: SettingsForm) => {
    try {
      setSaving(true);
      const emails = formData.adminNotificationEmailsRaw
        .split(',').map((e) => e.trim()).filter(Boolean);
      const cronExpr = toCron(formData.schedulerHour, formData.schedulerMinute);

      await api.put('/settings', {
        adminNotificationEmails: emails,
        schedulerEnabled: formData.schedulerEnabled,
        schedulerCron: cronExpr,
      });

      setCurrentCron(cronExpr);
      toast.success('Settings saved — scheduler updated live');
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to save';
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const onSubmitPassword = async (formData: PasswordForm) => {
    try {
      setSavingPassword(true);
      await api.put('/auth/change-password', {
        currentPassword: formData.currentPassword,
        newPassword: formData.newPassword,
      });
      toast.success('Password updated successfully');
      resetPwd();
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to update password';
      toast.error(message);
    } finally {
      setSavingPassword(false);
    }
  };

  const handleRunNow = async () => {
    try {
      setRunning(true);
      setRunResult(null);
      const { data } = await api.post('/notifications/trigger-scheduler');
      setRunResult(data.results);
      toast.success(data.message);
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Scheduler failed';
      toast.error(message);
    } finally {
      setRunning(false);
    }
  };

  const newPassword = watchPwd('newPassword');

  // Human-readable schedule description
  const scheduleDescription = (() => {
    const { hour, minute } = parseCron(currentCron);
    const h = parseInt(hour);
    const m = minute;
    const ampm = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `Every day at ${h12}:${m} ${ampm}`;
  })();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-500 mt-1">Configure system preferences and scheduler</p>
      </div>

      {/* Scheduler card */}
      <div className="card space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-gray-900">Email Scheduler</h2>
          <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full font-medium">
            ⏰ {scheduleDescription}
          </span>
        </div>

        <form onSubmit={handleSubmit(onSubmitSettings)} className="space-y-5">
          {/* Enable toggle */}
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <div>
              <p className="text-sm font-medium text-gray-700">Enable Scheduler</p>
              <p className="text-xs text-gray-400">Automatically send reminder emails daily</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                className="sr-only peer"
                {...register('schedulerEnabled')}
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
            </label>
          </div>

          {/* Time picker */}
          <div className={schedulerEnabled ? '' : 'opacity-50 pointer-events-none'}>
            <label className="label">Daily Send Time</label>
            <div className="flex items-center gap-3">
              <select className="input-field w-28" {...register('schedulerHour')}>
                {HOURS.map((h) => (
                  <option key={h} value={h}>
                    {parseInt(h) === 0 ? '12 AM' : parseInt(h) < 12 ? `${parseInt(h)} AM` : parseInt(h) === 12 ? '12 PM' : `${parseInt(h) - 12} PM`}
                  </option>
                ))}
              </select>
              <span className="text-gray-400 font-bold">:</span>
              <select className="input-field w-24" {...register('schedulerMinute')}>
                {MINUTES.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
              <span className="text-sm text-gray-400">(server time)</span>
            </div>
            <p className="text-xs text-gray-400 mt-1">
              Current active schedule: <code className="bg-gray-100 px-1 rounded">{currentCron}</code>
            </p>
          </div>

          {/* Admin emails */}
          <div>
            <label className="label">Admin Notification Emails</label>
            <input
              type="text"
              className="input-field"
              placeholder="admin@example.com, team@example.com"
              {...register('adminNotificationEmailsRaw')}
            />
            <p className="text-xs text-gray-400 mt-1">
              Comma-separated. These receive internal alerts when reminders are sent to influencers.
            </p>
          </div>

          <div className="flex gap-3 justify-end">
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>
      </div>

      {/* Run scheduler now */}
      <div className="card space-y-4">
        <div>
          <h2 className="text-base font-semibold text-gray-900">Run Scheduler Now</h2>
          <p className="text-sm text-gray-500 mt-1">
            Immediately check all influencers and send any pending reminder emails — without waiting for the scheduled time.
          </p>
        </div>

        {runResult && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <p className="text-sm font-semibold text-green-700 mb-2">✓ Scheduler completed</p>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="bg-white rounded-lg p-2 border border-green-100">
                <p className="text-xl font-bold text-gray-900">{runResult.processed}</p>
                <p className="text-xs text-gray-500">Processed</p>
              </div>
              <div className="bg-white rounded-lg p-2 border border-green-100">
                <p className="text-xl font-bold text-green-600">{runResult.sent}</p>
                <p className="text-xs text-gray-500">Sent</p>
              </div>
              <div className="bg-white rounded-lg p-2 border border-green-100">
                <p className="text-xl font-bold text-red-500">{runResult.failed}</p>
                <p className="text-xs text-gray-500">Failed</p>
              </div>
            </div>
          </div>
        )}

        <button
          onClick={handleRunNow}
          disabled={running}
          className="btn-primary flex items-center gap-2"
        >
          {running ? (
            <>
              <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Running scheduler...
            </>
          ) : (
            <>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              ⚡ Run Scheduler Now
            </>
          )}
        </button>
      </div>

      {/* Change password */}
      <form onSubmit={handleSubmitPwd(onSubmitPassword)} className="card space-y-5">
        <h2 className="text-base font-semibold text-gray-900">Change Password</h2>

        <div>
          <label className="label">Current Password</label>
          <input type="password" className="input-field"
            {...registerPwd('currentPassword', { required: 'Current password is required' })} />
          {pwdErrors.currentPassword && <p className="text-red-500 text-xs mt-1">{pwdErrors.currentPassword.message}</p>}
        </div>

        <div>
          <label className="label">New Password</label>
          <input type="password" className="input-field"
            {...registerPwd('newPassword', {
              required: 'New password is required',
              minLength: { value: 6, message: 'Minimum 6 characters' },
            })} />
          {pwdErrors.newPassword && <p className="text-red-500 text-xs mt-1">{pwdErrors.newPassword.message}</p>}
        </div>

        <div>
          <label className="label">Confirm New Password</label>
          <input type="password" className="input-field"
            {...registerPwd('confirmPassword', {
              required: 'Please confirm your password',
              validate: (v) => v === newPassword || 'Passwords do not match',
            })} />
          {pwdErrors.confirmPassword && <p className="text-red-500 text-xs mt-1">{pwdErrors.confirmPassword.message}</p>}
        </div>

        <div className="flex justify-end">
          <button type="submit" className="btn-primary" disabled={savingPassword}>
            {savingPassword ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>
    </div>
  );
}
