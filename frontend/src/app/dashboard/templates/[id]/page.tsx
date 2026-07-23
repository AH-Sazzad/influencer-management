'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import Link from 'next/link';
import api from '@/lib/axios';
import { EmailTemplate, ReminderType } from '@/lib/types';

interface TemplateForm {
  name: string;
  subject: string;
  body: string;
  isDefault: boolean;
  reminderSlot: ReminderType | '';
}

export default function EditTemplatePage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<TemplateForm>();

  const bodyValue = watch('body', '');

  const insertPlaceholder = (tag: string) => {
    setValue('body', bodyValue + tag);
  };

  useEffect(() => {
    api.get(`/templates/${id}`).then(({ data }) => {
      const tpl: EmailTemplate = data.data;
      reset({
        name: tpl.name,
        subject: tpl.subject,
        body: tpl.body,
        isDefault: tpl.isDefault,
        reminderSlot: tpl.reminderSlot || '',
      });
    }).catch(() => {
      toast.error('Failed to load template');
    }).finally(() => setLoading(false));
  }, [id, reset]);

  const onSubmit = async (formData: TemplateForm) => {
    try {
      setSaving(true);
      await api.put(`/templates/${id}`, {
        ...formData,
        reminderSlot: formData.reminderSlot || null,
      });
      toast.success('Template updated successfully');
      router.push('/dashboard/templates');
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Failed to update template';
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

  const PLACEHOLDER_EXAMPLES = [
    { tag: '{{name}}' },
    { tag: '{{date}}' },
    { tag: '{{subscription}}' },
  ];

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/dashboard/templates" className="text-gray-400 hover:text-gray-600">
          ← Back
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Edit Template</h1>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="card space-y-5">
          <div>
            <label className="label">Template Name *</label>
            <input
              type="text"
              className="input-field"
              {...register('name', { required: 'Template name is required' })}
            />
            {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Reminder Slot</label>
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
                <span className="text-sm font-medium text-gray-700">Global default for this slot</span>
              </label>
            </div>
          </div>

          <div>
            <label className="label">Subject Line *</label>
            <input
              type="text"
              className="input-field"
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
              {...register('body', { required: 'Body is required' })}
            />
            {errors.body && <p className="text-red-500 text-xs mt-1">{errors.body.message}</p>}
          </div>
        </div>

        <div className="flex gap-3 justify-end">
          <Link href="/dashboard/templates" className="btn-secondary">Cancel</Link>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
