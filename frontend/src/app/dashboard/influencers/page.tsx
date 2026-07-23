'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { format, parseISO } from 'date-fns';
import toast from 'react-hot-toast';
import api from '@/lib/axios';
import { Influencer, PaginationMeta, SubscriptionType } from '@/lib/types';
import SubscriptionBadge from '@/components/SubscriptionBadge';
import ReminderBadge from '@/components/ReminderBadge';
import Pagination from '@/components/Pagination';
import ConfirmDialog from '@/components/ConfirmDialog';

const SUBSCRIPTION_TYPES: SubscriptionType[] = ['Free Trial', 'Monthly', 'Annual', 'Custom'];

export default function InfluencersPage() {
  const [influencers, setInfluencers] = useState<Influencer[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({ total: 0, page: 1, limit: 10, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [subscriptionFilter, setSubscriptionFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [viewInfluencer, setViewInfluencer] = useState<Influencer | null>(null);

  const fetchInfluencers = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (subscriptionFilter) params.set('subscriptionType', subscriptionFilter);
      if (dateFrom) params.set('dateFrom', dateFrom);
      if (dateTo) params.set('dateTo', dateTo);
      params.set('page', String(currentPage));
      params.set('limit', '10');

      const { data } = await api.get(`/influencers?${params}`);
      setInfluencers(data.data);
      setPagination(data.pagination);
    } catch {
      toast.error('Failed to load influencers');
    } finally {
      setLoading(false);
    }
  }, [search, subscriptionFilter, dateFrom, dateTo, currentPage]);

  useEffect(() => { fetchInfluencers(); }, [fetchInfluencers]);

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await api.delete(`/influencers/${deleteId}`);
      toast.success('Influencer deleted');
      setDeleteId(null);
      fetchInfluencers();
    } catch {
      toast.error('Failed to delete influencer');
    }
  };

  const getId = (inf: Influencer) => inf.id || inf._id;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentPage(1);
    fetchInfluencers();
  };

  const resetFilters = () => {
    setSearch('');
    setSubscriptionFilter('');
    setDateFrom('');
    setDateTo('');
    setCurrentPage(1);
  };

  const reminderSlots = ['week3', 'week2', 'week1'] as const;
  const reminderLabel: Record<string, string> = { week3: '3-Week', week2: '2-Week', week1: '1-Week' };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Influencers</h1>
          <p className="text-gray-500 mt-1">{pagination.total} total records</p>
        </div>
        <Link href="/dashboard/influencers/new" className="btn-primary">+ Add Influencer</Link>
      </div>

      {/* Filters */}
      <div className="card">
        <form onSubmit={handleSearch} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="label">Search</label>
            <input type="text" className="input-field" placeholder="Name or email..."
              value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div>
            <label className="label">Subscription Type</label>
            <select className="input-field" value={subscriptionFilter}
              onChange={(e) => setSubscriptionFilter(e.target.value)}>
              <option value="">All Types</option>
              {SUBSCRIPTION_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Date From</label>
            <input type="date" className="input-field" value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)} />
          </div>
          <div>
            <label className="label">Date To</label>
            <input type="date" className="input-field" value={dateTo}
              onChange={(e) => setDateTo(e.target.value)} />
          </div>
          <div className="sm:col-span-2 lg:col-span-4 flex gap-3 justify-end">
            <button type="button" onClick={resetFilters} className="btn-secondary">Reset</button>
            <button type="submit" className="btn-primary">Search</button>
          </div>
        </form>
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-48">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
          </div>
        ) : influencers.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <p className="text-lg mb-2">No influencers found</p>
            <p className="text-sm">Try adjusting your filters or add a new influencer.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-6 py-3 font-medium text-gray-500">Name</th>
                  <th className="text-left px-6 py-3 font-medium text-gray-500">Email</th>
                  <th className="text-left px-6 py-3 font-medium text-gray-500">Subscription</th>
                  <th className="text-left px-6 py-3 font-medium text-gray-500">Next Date</th>
                  <th className="text-left px-6 py-3 font-medium text-gray-500">Reminders</th>
                  <th className="text-left px-6 py-3 font-medium text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {influencers.map((inf) => (
                  <tr key={getId(inf)} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-primary-100 text-primary-600 flex items-center justify-center font-bold text-sm flex-shrink-0">
                          {inf.fullName.charAt(0).toUpperCase()}
                        </div>
                        <span className="font-medium text-gray-900">{inf.fullName}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-gray-500">{inf.email}</td>
                    <td className="px-6 py-4">
                      <SubscriptionBadge type={inf.subscriptionType} />
                    </td>
                    <td className="px-6 py-4 text-gray-700">
                      {format(parseISO(inf.nextPaymentDate), 'MMM d, yyyy')}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-1">
                        {reminderSlots.map((slot) => {
                          const sent = inf.reminderLogs.some((l) => l.reminderType === slot);
                          return (
                            <span
                              key={slot}
                              title={`${reminderLabel[slot]} reminder ${sent ? 'sent' : 'pending'}`}
                              className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${
                                sent ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-400'
                              }`}
                            >
                              {slot === 'week3' ? '3' : slot === 'week2' ? '2' : '1'}
                            </span>
                          );
                        })}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2">
                        <button
                          onClick={() => setViewInfluencer(inf)}
                          className="text-gray-500 hover:text-gray-700 font-medium"
                        >
                          View
                        </button>
                        <Link
                          href={`/dashboard/influencers/${getId(inf)}`}
                          className="text-primary-600 hover:text-primary-800 font-medium"
                        >
                          Edit
                        </Link>
                        <button
                          onClick={() => setDeleteId(getId(inf))}
                          className="text-red-500 hover:text-red-700 font-medium"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && influencers.length > 0 && (
          <div className="px-6 py-4 border-t border-gray-100">
            <Pagination pagination={pagination} onPageChange={setCurrentPage} />
          </div>
        )}
      </div>

      {/* ── View Influencer Modal ── */}
      {viewInfluencer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50" onClick={() => setViewInfluencer(null)} />
          <div className="relative bg-white rounded-xl shadow-xl max-w-lg w-full z-10 flex flex-col max-h-[90vh]">

            {/* Modal header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary-100 text-primary-600 flex items-center justify-center font-bold text-lg">
                  {viewInfluencer.fullName.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">{viewInfluencer.fullName}</h2>
                  <p className="text-sm text-gray-500">{viewInfluencer.email}</p>
                </div>
              </div>
              <button
                onClick={() => setViewInfluencer(null)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-100"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Modal body */}
            <div className="overflow-y-auto px-6 py-5 space-y-5">

              {/* Details grid */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-1">Subscription</p>
                  <SubscriptionBadge type={viewInfluencer.subscriptionType} />
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-1">Next Payment Date</p>
                  <p className="text-sm font-semibold text-gray-800">
                    {format(parseISO(viewInfluencer.nextPaymentDate), 'MMMM d, yyyy')}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-1">Status</p>
                  <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full ${
                    viewInfluencer.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-500'
                  }`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${viewInfluencer.isActive ? 'bg-green-500' : 'bg-gray-400'}`} />
                    {viewInfluencer.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-1">Added On</p>
                  <p className="text-sm font-semibold text-gray-800">
                    {format(parseISO(viewInfluencer.createdAt), 'MMM d, yyyy')}
                  </p>
                </div>
              </div>

              {/* Reminder status */}
              <div>
                <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-2">Reminder Status</p>
                <div className="grid grid-cols-3 gap-3">
                  {reminderSlots.map((slot) => {
                    const log = viewInfluencer.reminderLogs?.find((l) => l.reminderType === slot);
                    return (
                      <div key={slot} className={`rounded-lg p-3 text-center border ${
                        log ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-200'
                      }`}>
                        <ReminderBadge type={slot} />
                        {log ? (
                          <p className="text-xs text-green-600 mt-1">
                            {format(parseISO(log.sentAt), 'MMM d, yyyy')}
                          </p>
                        ) : (
                          <p className="text-xs text-gray-400 mt-1">Pending</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Notes */}
              {viewInfluencer.notes && (
                <div>
                  <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-1">Notes</p>
                  <p className="text-sm text-gray-600 bg-gray-50 rounded-lg p-3 whitespace-pre-wrap">
                    {viewInfluencer.notes}
                  </p>
                </div>
              )}
            </div>

            {/* Modal footer */}
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-200 bg-gray-50 rounded-b-xl">
              <button onClick={() => setViewInfluencer(null)} className="btn-secondary">Close</button>
              <Link
                href={`/dashboard/influencers/${getId(viewInfluencer)}`}
                onClick={() => setViewInfluencer(null)}
                className="btn-primary"
              >
                Edit Influencer
              </Link>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={!!deleteId}
        title="Delete Influencer"
        message="This will permanently delete the influencer and their reminder history. This cannot be undone."
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
        danger
      />
    </div>
  );
}
