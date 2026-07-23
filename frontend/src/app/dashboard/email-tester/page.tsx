'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import api from '@/lib/axios';
import { EmailTemplate, Influencer } from '@/lib/types';

interface TestEmailForm {
  influencerId: string;
  customEmail: string;
  subject: string;
  body: string;
}

interface TestResult {
  success: boolean;
  message: string;
  duration?: string;
}

export default function EmailTesterPage() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TestResult | null>(null);
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [influencers, setInfluencers] = useState<Influencer[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState('');
  const [useInfluencer, setUseInfluencer] = useState(true);
  const [preview, setPreview] = useState(false);

  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<TestEmailForm>({
    defaultValues: {
      influencerId: '',
      customEmail: '',
      subject: 'Test Email — Influencer Management System',
      body: 'Hi {{name}},\n\nThis is a test email to verify your SMTP configuration is working correctly.\n\nSubscription: {{subscription}}\nExpiry Date: {{date}}\n\nIf you received this, your email setup is working!\n\nRegards,\nThe Influencer Management Team',
    },
  });

  const bodyValue = watch('body') || '';
  const subjectValue = watch('subject') || '';
  const selectedInfluencerId = watch('influencerId');

  // Selected influencer object
  const selectedInfluencer = influencers.find((i) => (i.id || i._id) === selectedInfluencerId);

  useEffect(() => {
    Promise.all([
      api.get('/templates'),
      api.get('/influencers?limit=100&sortBy=fullName&sortOrder=asc'),
    ]).then(([tplRes, infRes]) => {
      setTemplates(tplRes.data.data);
      setInfluencers(infRes.data.data);
    }).catch(() => {});
  }, []);

  const handleTemplateLoad = (templateId: string) => {
    setSelectedTemplate(templateId);
    if (!templateId) return;
    const tpl = templates.find((t) => t.id === templateId);
    if (tpl) {
      setValue('subject', tpl.subject);
      setValue('body', tpl.body);
    }
  };

  const onSubmit = async (formData: TestEmailForm) => {
    try {
      setLoading(true);
      setResult(null);

      const to = useInfluencer && formData.influencerId
        ? selectedInfluencer?.email || formData.customEmail
        : formData.customEmail;

      if (!to) {
        toast.error('Please select an influencer or enter an email address');
        return;
      }

      const { data } = await api.post('/notifications/test-email', {
        to,
        subject: formData.subject,
        body: formData.body,
        influencerId: useInfluencer && formData.influencerId ? formData.influencerId : undefined,
      });

      setResult({ success: true, message: data.message, duration: data.duration });
      toast.success('Test email sent!');
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Failed to send test email';
      setResult({ success: false, message });
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  // Simple placeholder preview rendering
  const renderPreview = (text: string) => {
    if (!selectedInfluencer) return text;
    const dateStr = selectedInfluencer.nextPaymentDate
      ? new Date(selectedInfluencer.nextPaymentDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
      : '—';
    return text
      .replace(/\{\{name\}\}/gi, selectedInfluencer.fullName)
      .replace(/\{\{date\}\}/gi, dateStr)
      .replace(/\{\{subscription\}\}/gi, selectedInfluencer.subscriptionType);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Email Tester</h1>
        <p className="text-gray-500 mt-1">Send a test email to verify your SMTP setup and preview template designs</p>
      </div>

      {/* SMTP info */}
      <div className="rounded-xl bg-blue-50 border border-blue-200 p-4 flex gap-3">
        <svg className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <div className="text-sm text-blue-700">
          <p className="font-medium">SMTP configured via backend <code className="bg-blue-100 px-1 rounded">.env</code></p>
          <p className="mt-0.5 text-blue-600">
            Mailtrap sandbox catches all emails — nothing reaches real inboxes during testing.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div className="card space-y-6">

          {/* ── Recipient ── */}
          <div>
            <p className="text-base font-semibold text-gray-900 mb-3">Recipient</p>

            {/* Toggle */}
            <div className="flex rounded-lg border border-gray-200 overflow-hidden mb-4 w-fit">
              <button
                type="button"
                onClick={() => setUseInfluencer(true)}
                className={`px-4 py-2 text-sm font-medium transition-colors ${
                  useInfluencer ? 'bg-primary-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'
                }`}
              >
                From Influencer List
              </button>
              <button
                type="button"
                onClick={() => setUseInfluencer(false)}
                className={`px-4 py-2 text-sm font-medium transition-colors ${
                  !useInfluencer ? 'bg-primary-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'
                }`}
              >
                Custom Email
              </button>
            </div>

            {useInfluencer ? (
              <div>
                <label className="label">Select Influencer</label>
                <select
                  className="input-field"
                  {...register('influencerId')}
                >
                  <option value="">— Choose an influencer —</option>
                  {influencers.map((inf) => (
                    <option key={inf.id || inf._id} value={inf.id || inf._id}>
                      {inf.fullName} ({inf.email}) · {inf.subscriptionType}
                    </option>
                  ))}
                </select>
                {selectedInfluencer && (
                  <div className="mt-2 flex items-center gap-2 text-xs text-gray-500 bg-gray-50 rounded-lg px-3 py-2">
                    <div className="w-6 h-6 rounded-full bg-primary-100 text-primary-600 flex items-center justify-center font-bold text-xs flex-shrink-0">
                      {selectedInfluencer.fullName.charAt(0).toUpperCase()}
                    </div>
                    <span>
                      Sending to <strong>{selectedInfluencer.email}</strong> · Placeholders will use real data
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <div>
                <label className="label">Email Address *</label>
                <input
                  type="email"
                  className="input-field"
                  placeholder="recipient@example.com"
                  {...register('customEmail', {
                    validate: (v) => !(!useInfluencer && !v) || 'Email is required',
                    pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Invalid email' },
                  })}
                />
                {errors.customEmail && (
                  <p className="text-red-500 text-xs mt-1">{errors.customEmail.message}</p>
                )}
              </div>
            )}
          </div>

          {/* ── Template loader ── */}
          <div>
            <label className="label">Load from Template (optional)</label>
            <select
              className="input-field"
              value={selectedTemplate}
              onChange={(e) => handleTemplateLoad(e.target.value)}
            >
              <option value="">— Write custom message —</option>
              {templates.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>

          {/* ── Subject ── */}
          <div>
            <label className="label">Subject *</label>
            <input
              type="text"
              className="input-field"
              {...register('subject', { required: 'Subject is required' })}
            />
            {errors.subject && <p className="text-red-500 text-xs mt-1">{errors.subject.message}</p>}
          </div>

          {/* ── Body + Preview tabs ── */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="label mb-0">Body *</label>
              <div className="flex rounded-lg border border-gray-200 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setPreview(false)}
                  className={`px-3 py-1 text-xs font-medium transition-colors ${
                    !preview ? 'bg-gray-800 text-white' : 'bg-white text-gray-500 hover:bg-gray-50'
                  }`}
                >
                  ✏️ Edit
                </button>
                <button
                  type="button"
                  onClick={() => setPreview(true)}
                  className={`px-3 py-1 text-xs font-medium transition-colors ${
                    preview ? 'bg-gray-800 text-white' : 'bg-white text-gray-500 hover:bg-gray-50'
                  }`}
                >
                  👁 Preview
                </button>
              </div>
            </div>

            {!preview ? (
              <>
                <textarea
                  className="input-field resize-none font-mono text-sm"
                  rows={12}
                  placeholder="Email body — use {{name}}, {{date}}, {{subscription}} for placeholders"
                  {...register('body', { required: 'Body is required' })}
                />
                {errors.body && <p className="text-red-500 text-xs mt-1">{errors.body.message}</p>}
                <div className="flex items-center justify-between mt-1">
                  <div className="flex gap-1">
                    {['{{name}}', '{{date}}', '{{subscription}}'].map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setValue('body', bodyValue + tag)}
                        className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-600 px-2 py-0.5 rounded font-mono transition-colors"
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-gray-400">{bodyValue.length} chars</p>
                </div>
              </>
            ) : (
              <div className="border border-gray-200 rounded-xl overflow-hidden">
                {/* Email preview header */}
                <div className="bg-gray-100 px-4 py-2 border-b border-gray-200 flex items-center gap-2">
                  <div className="flex gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-red-400" />
                    <span className="w-3 h-3 rounded-full bg-yellow-400" />
                    <span className="w-3 h-3 rounded-full bg-green-400" />
                  </div>
                  <span className="text-xs text-gray-500 ml-2 flex-1 truncate">
                    Subject: {renderPreview(subjectValue)}
                  </span>
                </div>
                {/* Rendered email design */}
                <div className="bg-gray-100 p-4">
                  <div
                    className="max-w-full rounded-xl overflow-hidden shadow-sm text-sm"
                    style={{ fontFamily: 'sans-serif' }}
                  >
                    {/* Header band */}
                    <div
                      style={{
                        background: 'linear-gradient(135deg, #0369a1 0%, #0ea5e9 100%)',
                        padding: '28px 32px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div
                          style={{
                            background: 'rgba(255,255,255,0.15)',
                            borderRadius: '10px',
                            padding: '10px 12px',
                            fontSize: '20px',
                          }}
                        >
                          📣
                        </div>
                        <div>
                          <p style={{ color: 'rgba(255,255,255,0.75)', fontSize: '11px', fontWeight: 600, letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '4px' }}>
                            Influencer Management
                          </p>
                          <p style={{ color: '#fff', fontSize: '18px', fontWeight: 700 }}>
                            {renderPreview(subjectValue)}
                          </p>
                        </div>
                      </div>
                    </div>
                    {/* Body */}
                    <div style={{ background: '#fff', padding: '28px 32px', color: '#374151', lineHeight: '1.7' }}>
                      {renderPreview(bodyValue).split('\n').map((line, i) => (
                        <p key={i} style={{ marginBottom: line === '' ? '12px' : '4px' }}>
                          {line || <>&nbsp;</>}
                        </p>
                      ))}
                    </div>
                    {/* CTA */}
                    <div style={{ background: '#f8fafc', padding: '20px 32px', borderTop: '1px solid #e5e7eb', textAlign: 'center' }}>
                      <span
                        style={{
                          display: 'inline-block',
                          background: '#0284c7',
                          color: '#fff',
                          fontWeight: 600,
                          fontSize: '13px',
                          padding: '10px 28px',
                          borderRadius: '8px',
                        }}
                      >
                        Manage My Subscription →
                      </span>
                    </div>
                    {/* Footer */}
                    <div style={{ background: '#1e293b', padding: '20px 32px', textAlign: 'center' }}>
                      <p style={{ color: '#94a3b8', fontSize: '11px', lineHeight: '1.6' }}>
                        © {new Date().getFullYear()} Influencer Management System · All rights reserved
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Result banner */}
        {result && (
          <div className={`rounded-xl p-4 flex gap-3 items-start border ${
            result.success ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'
          }`}>
            {result.success ? (
              <svg className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            ) : (
              <svg className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            )}
            <div>
              <p className={`text-sm font-medium ${result.success ? 'text-green-700' : 'text-red-700'}`}>
                {result.message}
              </p>
              {result.duration && (
                <p className="text-xs text-green-500 mt-0.5">Delivered in {result.duration}</p>
              )}
            </div>
          </div>
        )}

        <div className="flex gap-3 justify-end">
          <button type="button" onClick={() => setResult(null)} className="btn-secondary">
            Clear
          </button>
          <button type="submit" className="btn-primary flex items-center gap-2" disabled={loading}>
            {loading ? (
              <>
                <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Sending...
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
                Send Test Email
              </>
            )}
          </button>
        </div>
      </form>

      {/* Tips */}
      <div className="card bg-gray-50 border-gray-200">
        <h3 className="text-sm font-semibold text-gray-700 mb-3">💡 Tips</h3>
        <ul className="text-sm text-gray-500 space-y-1.5">
          <li>• Select an influencer to automatically fill <code className="bg-gray-100 px-1 rounded text-xs">{'{{name}}'}</code>, <code className="bg-gray-100 px-1 rounded text-xs">{'{{date}}'}</code>, <code className="bg-gray-100 px-1 rounded text-xs">{'{{subscription}}'}</code> with real data.</li>
          <li>• Use <strong>Preview</strong> tab to see exactly how the email will look in the recipient&apos;s inbox.</li>
          <li>• Mailtrap catches all emails — check your Mailtrap sandbox inbox after sending.</li>
          <li>• The email is automatically wrapped in a branded HTML design when sent.</li>
        </ul>
      </div>
    </div>
  );
}
