'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { format, parseISO } from 'date-fns';
import toast from 'react-hot-toast';
import api from '@/lib/axios';
import { EmailTemplate } from '@/lib/types';
import ReminderBadge from '@/components/ReminderBadge';
import ConfirmDialog from '@/components/ConfirmDialog';

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [viewTemplate, setViewTemplate] = useState<EmailTemplate | null>(null);

  const fetchTemplates = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/templates');
      setTemplates(data.data);
    } catch {
      toast.error('Failed to load templates');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchTemplates(); }, []);

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await api.delete(`/templates/${deleteId}`);
      toast.success('Template deleted');
      setDeleteId(null);
      fetchTemplates();
    } catch {
      toast.error('Failed to delete template');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Email Templates</h1>
          <p className="text-gray-500 mt-1">Manage reminder email templates</p>
        </div>
        <Link href="/dashboard/templates/new" className="btn-primary">+ New Template</Link>
      </div>

      {/* Template list */}
      {loading ? (
        <div className="flex items-center justify-center h-48">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
        </div>
      ) : templates.length === 0 ? (
        <div className="card text-center py-12 text-gray-400">
          <p className="text-lg mb-2">No templates yet</p>
          <p className="text-sm">Create your first email template to get started.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {templates.map((tpl) => (
            <div key={tpl.id} className="card">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold text-gray-900">{tpl.name}</h3>
                    {tpl.reminderSlot && <ReminderBadge type={tpl.reminderSlot} />}
                    {tpl.isDefault && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-primary-100 text-primary-700">
                        Global Default
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-500 mt-1">
                    Subject: <span className="text-gray-700">{tpl.subject}</span>
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    Updated {format(parseISO(tpl.updatedAt), 'MMM d, yyyy')}
                  </p>
                  <div className="mt-2 bg-gray-50 rounded-lg p-3 text-xs text-gray-600 line-clamp-2 font-mono">
                    {tpl.body.slice(0, 200)}{tpl.body.length > 200 ? '...' : ''}
                  </div>
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  <button
                    onClick={() => setViewTemplate(tpl)}
                    className="btn-secondary text-sm py-1.5 px-3"
                  >
                    View
                  </button>
                  <Link
                    href={`/dashboard/templates/${tpl.id}`}
                    className="btn-secondary text-sm py-1.5 px-3"
                  >
                    Edit
                  </Link>
                  <button
                    onClick={() => setDeleteId(tpl.id)}
                    className="text-sm text-red-500 hover:text-red-700 font-medium px-3 py-1.5"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Placeholder info */}
      <div className="card bg-blue-50 border-blue-200">
        <h3 className="text-sm font-semibold text-blue-800 mb-2">📝 Available Placeholders</h3>
        <div className="flex flex-wrap gap-2">
          {['{{name}}', '{{date}}', '{{subscription}}'].map((p) => (
            <code key={p} className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs font-mono">{p}</code>
          ))}
        </div>
        <p className="text-xs text-blue-600 mt-2">
          These are replaced with the influencer's actual data when the email is sent.
        </p>
      </div>

      {/* View Modal */}
      {viewTemplate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50" onClick={() => setViewTemplate(null)} />
          <div className="relative bg-white rounded-xl shadow-xl max-w-2xl w-full z-10 flex flex-col max-h-[90vh]">
            {/* Modal header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 flex-shrink-0">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">{viewTemplate.name}</h2>
                <div className="flex items-center gap-2 mt-1">
                  {viewTemplate.reminderSlot && <ReminderBadge type={viewTemplate.reminderSlot} />}
                  {viewTemplate.isDefault && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-primary-100 text-primary-700">
                      Global Default
                    </span>
                  )}
                </div>
              </div>
              <button
                onClick={() => setViewTemplate(null)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-100"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Modal body */}
            <div className="overflow-y-auto px-6 py-5 space-y-4 flex-1">
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Subject</p>
                <div className="bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-800">
                  {viewTemplate.subject}
                </div>
              </div>
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Body</p>
                <div className="bg-gray-50 border border-gray-200 rounded-lg px-4 py-3 text-sm text-gray-800 font-mono whitespace-pre-wrap leading-relaxed">
                  {viewTemplate.body}
                </div>
              </div>
              <div className="flex gap-4 text-xs text-gray-400">
                <span>Created: {format(parseISO(viewTemplate.createdAt), 'MMM d, yyyy')}</span>
                <span>Updated: {format(parseISO(viewTemplate.updatedAt), 'MMM d, yyyy')}</span>
              </div>
            </div>

            {/* Modal footer */}
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-200 bg-gray-50 rounded-b-xl flex-shrink-0">
              <button onClick={() => setViewTemplate(null)} className="btn-secondary">Close</button>
              <Link
                href={`/dashboard/templates/${viewTemplate.id}`}
                onClick={() => setViewTemplate(null)}
                className="btn-primary"
              >
                Edit Template
              </Link>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={!!deleteId}
        title="Delete Template"
        message="This will permanently delete the template. Influencers using it as an override will fall back to the global default."
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
        danger
      />
    </div>
  );
}
