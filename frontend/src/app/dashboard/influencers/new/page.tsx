'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import Link from 'next/link';
import api from '@/lib/axios';
import { EmailTemplate, SubscriptionType } from '@/lib/types';

interface InfluencerForm {
  fullName: string;
  email: string;
  subscriptionType: SubscriptionType;
  nextPaymentDate: string;
  notes: string;
  templateOverrides: {
    week3: string;
    week2: string;
    week1: string;
  };
}

const SUBSCRIPTION_TYPES: SubscriptionType[] = ['Free Trial', 'Monthly', 'Annual', 'Custom'];

export default function NewInfluencerPage() {
  const router = useRouter();
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<InfluencerForm>({
    defaultValues: {
      subscriptionType: 'Free Trial',
      templateOverrides: { week3: '', week2: '', week1: '' },
    },
  });

  useEffect(() => {
    api.get('/templates').then(({ data }) => setTemplates(data.data));
  }, []);

  const onSubmit = async (formData: InfluencerForm) => {
    try {
      setLoading(true);
      const payload = {
        ...formData,
        templateOverrides: {
          week3: formData.templateOverrides.week3 || null,
          week2: formData.templateOverrides.week2 || null,
          week1: formData.templateOverrides.week1 || null,
        },
      };
      await api.post('/influencers', payload);
      toast.success('Influencer created successfully');
      router.push('/dashboard/influencers');
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Failed to create influencer';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/dashboard/influencers" className="text-gray-400 hover:text-gray-600">
          ← Back
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Add Influencer</h1>
          <p className="text-gray-500 mt-1">Create a new influencer record</p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Basic info */}
        <div className="card space-y-5">
          <h2 className="text-base font-semibold text-gray-900">Basic Information</h2>

          <div>
            <label className="label">Full Name *</label>
            <input
              type="text"
              className="input-field"
              placeholder="Jane Doe"
              {...register('fullName', { required: 'Full name is required' })}
            />
            {errors.fullName && <p className="text-red-500 text-xs mt-1">{errors.fullName.message}</p>}
          </div>

          <div>
            <label className="label">Email Address *</label>
            <input
              type="email"
              className="input-field"
              placeholder="jane@example.com"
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
                {...register('subscriptionType', { required: 'Subscription type is required' })}
              >
                {SUBSCRIPTION_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
              {errors.subscriptionType && (
                <p className="text-red-500 text-xs mt-1">{errors.subscriptionType.message}</p>
              )}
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

          <div>
            <label className="label">Notes</label>
            <textarea
              className="input-field resize-none"
              rows={3}
              placeholder="Optional notes..."
              {...register('notes')}
            />
          </div>
        </div>

        {/* Template overrides */}
        <div className="card space-y-5">
          <div>
            <h2 className="text-base font-semibold text-gray-900">Email Template Overrides</h2>
            <p className="text-sm text-gray-500 mt-1">
              Optionally assign specific templates for this influencer. Leave blank to use global defaults.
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
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Creating...' : 'Create Influencer'}
          </button>
        </div>
      </form>
    </div>
  );
}
