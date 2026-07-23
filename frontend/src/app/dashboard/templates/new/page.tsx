'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import Link from 'next/link';
import api from '@/lib/axios';
import { ReminderType } from '@/lib/types';

interface TemplateForm {
  name: string;
  subject: string;
  body: string;
  isDefault: boolean;
  reminderSlot: ReminderType | '';
}

const PLACEHOLDER_EXAMPLES = [
  { tag: '{{name}}', description: "Influencer's full name" },
  { tag: '{{date}}', description: 'Next payment/trial end date' },
  { tag: '{{subscription}}', description: 'Subscription type' },
];

export default function NewTemplatePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<TemplateForm>({
    defaultValues: { isDefault: false, reminderSlot: '' },
  });

  const bodyValue = watch('body', '');

  const insertPlaceholder = (tag: string) => {
    setValue('body', bodyValue + tag);
  };

  const onSubmit = async (formData: TemplateForm) => {
    try {
      setLoading(true);
      await api.post('/templates', {
        ...formData,
        reminderSlot: formData.reminderSlot || null,
      });
      toast.success('Template created successfully');
      router.push('/dashboard/templates');
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Failed to create template';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/dashboard/templates" className="text-gray-400 hover:text-gray-600">
          ← Back
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">New Template</h1>
          <p className="text-gray-500 mt-1">Create a new email reminder template</p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="card space-y-5">
          <div>
            <label className="label">Template Name *</label>
            <input
              type="text"
              className="input-field"
              placeholder="e.g. 3-Week Reminder - Default"
              {...register('name', { required: 'Template name is required' })}
            />
            {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Reminder Slot (optional)</label>
              <select className="input-field" {...register('reminderSlot')}>
                <option value="">None</option>
                <option value="week3">3-Week Reminder</option>
                <option value="week2">2-Week Reminder</option>
                <option value="week1">1-Week Reminder</option>
              </select>
            </div>

            <div className="flex items-end pb-0.5">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  className="w-4 h-4 rounded border-gray-300 text-primary-600"
                  {...register('isDefault')}
                />
                <span className="text-sm font-medium text-gray-700">
                  Set as global default for this slot
                </span>
              </label>
            </div>
          </div>

          <div>
            <label className="label">Subject Line *</label>
            <input
              type="text"
              className="input-field"
              placeholder="Reminder: Your {{subscription}} plan expires on {{date}}"
              {...register('subject', { required: 'Subject is required' })}
            />
            {errors.subject && <p className="text-red-500 text-xs mt-1">{errors.subject.message}</p>}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="label mb-0">Body *</label>
              <div className="flex gap-1">
                {PLACEHOLDER_EXAMPLES.map((p) => (
                  <button
                    key={p.tag}
                    type="button"
                    title={p.description}
                    onClick={() => insertPlaceholder(p.tag)}
                    className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-600 px-2 py-0.5 rounded font-mono transition-colors"
                  >
                    {p.tag}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              className="input-field resize-none font-mono text-sm"
              rows={10}
              placeholder={`Hi {{name}},\n\nThis is a reminder that your {{subscription}} plan expires on {{date}}.\n\nBest regards,\nThe Team`}
              {...register('body', { required: 'Body is required' })}
            />
            {errors.body && <p className="text-red-500 text-xs mt-1">{errors.body.message}</p>}
            <p className="text-xs text-gray-400 mt-1">Click a placeholder above to insert it at the end of the body.</p>
          </div>
        </div>

        <div className="flex gap-3 justify-end">
          <Link href="/dashboard/templates" className="btn-secondary">
            Cancel
          </Link>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Creating...' : 'Create Template'}
          </button>
        </div>
      </form>
    </div>
  );
}
