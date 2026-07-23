'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { format, parseISO } from 'date-fns';
import toast from 'react-hot-toast';
import Link from 'next/link';
import api from '@/lib/axios';
import { Influencer, EmailTemplate, SubscriptionType } from '@/lib/types';
import SubscriptionBadge from '@/components/SubscriptionBadge';
import ReminderBadge from '@/components/ReminderBadge';

interface InfluencerForm {
  fullName: string;
  email: string;
  subscriptionType: SubscriptionType;
  nextPaymentDate: string;
  notes: string;
  isActive: boolean;
  templateOverrides: {
    week3: string;
    week2: string;
    week1: string;
  };
}

const SUBSCRIPTION_TYPES: SubscriptionType[] = ['Free Trial', 'Monthly', 'Annual', 'Custom'];

export default function EditInfluencerPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const [influencer, setInfluencer] = useState<Influencer | null>(null);
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<InfluencerForm>();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [infRes, tplRes] = await Promise.all([
          api.get(`/influencers/${id}`),
          api.get('/templates'),
        ]);
        const inf: Influencer = infRes.data.data;
        setInfluencer(inf);
        setTemplates(tplRes.data.data);

        reset({
          fullName: inf.fullName,
          email: inf.email,
          subscriptionType: inf.subscriptionType,
          nextPaymentDate: format(parseISO(inf.nextPaymentDate), 'yyyy-MM-dd'),
          notes: inf.notes || '',
          isActive: inf.isActive,
          templateOverrides: {
            week3: inf.templateOverrides?.week3 as string || '',
            week2: inf.templateOverrides?.week2 as string || '',
            week1: inf.templateOverrides?.week1 as string || '',
          },
        });
      } catch {
        toast.error('Failed to load influencer');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id, reset]);

  const onSubmit = async (formData: InfluencerForm) => {
    try {
      setSaving(true);
      const payload = {
        ...formData,
        templateOverrides: {
          week3: formData.templateOverrides.week3 || null,
          week2: formData.templateOverrides.week2 || null,
          week1: formData.templateOverrides.week1 || null,
        },
      };
      await api.put(`/influencers/${id}`, payload);
      toast.success('Influencer updated successfully');
      router.push('/dashboard/influencers');
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Failed to update influencer';
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
      </div>
    );
  }

  if (!influencer) {
    return (
      <div className="text-center py-16">
        <p className="text-gray-500">Influencer not found.</p>
        <Link href="/dashboard/influencers" className="text-primary-600 hover:underline mt-2 inline-block">
          ← Back to list
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/dashboard/influencers" className="text-gray-400 hover:text-gray-600">
          ← Back
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{influencer.fullName}</h1>
          <div className="flex items-center gap-2 mt-1">
            <SubscriptionBadge type={influencer.subscriptionType} />
            <span className="text-gray-400 text-sm">
              Added {format(parseISO(influencer.createdAt), 'MMM d, yyyy')}
            </span>
          </div>
        </div>
      </div>

      {/* Reminder status */}
      <div className="card">
        <h2 className="text-base font-semibold text-gray-900 mb-3">Reminder Status</h2>
        <div className="grid grid-cols-3 gap-4">
          {(['week3', 'week2', 'week1'] as const).map((slot) => {
            const log = influencer.reminderLogs.find((l) => l.reminderType === slot);
            return (
              <div
                key={slot}
                className={`rounded-lg p-3 text-center border ${
                  log ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-200'
                }`}
              >
                <ReminderBadge type={slot} />
                {log ? (
                  <p className="text-xs text-green-600 mt-1">
                    Sent {format(parseISO(log.sentAt), 'MMM d, yyyy')}
                  </p>
                ) : (
                  <p className="text-xs text-gray-400 mt-1">Not yet sent</p>
                )}
              </div>
            );
          })}
        </div>
        <p className="text-xs text-gray-400 mt-3">
          ⚡ Reminders reset automatically when the payment date is changed.
        </p>
      </div>

      {/* Edit form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="card space-y-5">
          <h2 className="text-base font-semibold text-gray-900">Basic Information</h2>

          <div>
            <label className="label">Full Name *</label>
            <input
              type="text"
              className="input-field"
              {...register('fullName', { required: 'Full name is required' })}
            />
            {errors.fullName && <p className="text-red-500 text-xs mt-1">{errors.fullName.message}</p>}
          </div>

          <div>
            <label className="label">Email Address *</label>
            <input
              type="email"
              className="input-field"
              {...register('email', {
                required: 'Email is required',
                pattern: { value: /^\S+@\S+\.\S+$/, message: 'Invalid email' },
              })}
            />
            {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Subscription Type *</label>
              <select
                className="input-field"
                {...register('subscriptionType', { required: true })}
              >
                {SUBSCRIPTION_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="label">Next Payment / Trial End Date *</label>
              <input
                type="date"
                className="input-field"
                {...register('nextPaymentDate', { required: 'Date is required' })}
              />
              {errors.nextPaymentDate && (
                <p className="text-red-500 text-xs mt-1">{errors.nextPaymentDate.message}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="isActive"
              className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              {...register('isActive')}
            />
            <label htmlFor="isActive" className="text-sm font-medium text-gray-700">
              Active (receives scheduled reminders)
            </label>
          </div>

          <div>
            <label className="label">Notes</label>
            <textarea
              className="input-field resize-none"
              rows={3}
              {...register('notes')}
            />
          </div>
        </div>

        {/* Template overrides */}
        <div className="card space-y-5">
          <div>
            <h2 className="text-base font-semibold text-gray-900">Email Template Overrides</h2>
            <p className="text-sm text-gray-500 mt-1">
              Override per-slot email templates for this influencer.
            </p>
          </div>

          {(['week3', 'week2', 'week1'] as const).map((slot) => (
            <div key={slot}>
              <label className="label">
                {slot === 'week3' ? '3-Week' : slot === 'week2' ? '2-Week' : '1-Week'} Reminder Template
              </label>
              <select className="input-field" {...register(`templateOverrides.${slot}`)}>
                <option value="">Use global default</option>
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
          ))}
        </div>

        <div className="flex gap-3 justify-end">
          <Link href="/dashboard/influencers" className="btn-secondary">
            Cancel
          </Link>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
