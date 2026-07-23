'use client';

import { useEffect, useState, useCallback } from 'react';
import { format, parseISO } from 'date-fns';
import toast from 'react-hot-toast';
import api from '@/lib/axios';
import { NotificationLog, PaginationMeta } from '@/lib/types';
import ReminderBadge from '@/components/ReminderBadge';
import Pagination from '@/components/Pagination';

export default function NotificationsPage() {
  const [logs, setLogs] = useState<NotificationLog[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    total: 0, page: 1, limit: 20, totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [triggering, setTriggering] = useState(false);
  const [reminderFilter, setReminderFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const fetchLogs = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (reminderFilter) params.set('reminderType', reminderFilter);
      if (statusFilter) params.set('status', statusFilter);
      params.set('page', String(currentPage));
      params.set('limit', '20');

      const { data } = await api.get(`/notifications?${params}`);
      setLogs(data.data);
      setPagination(data.pagination);
    } catch {
      toast.error('Failed to load notifications');
    } finally {
      setLoading(false);
    }
  }, [reminderFilter, statusFilter, currentPage]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const handleTriggerScheduler = async () => {
    try {
      setTriggering(true);
      await api.post('/notifications/trigger-scheduler');
      toast.success('Scheduler triggered! Check back in a moment for updates.');
      setTimeout(fetchLogs, 3000);
    } catch {
      toast.error('Failed to trigger scheduler');
    } finally {
      setTriggering(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Notifications</h1>
          <p className="text-gray-500 mt-1">Log of all reminder emails sent to influencers</p>
        </div>
        <button
          onClick={handleTriggerScheduler}
          disabled={triggering}
          className="btn-secondary flex items-center gap-2"
        >
          {triggering ? (
            <>
              <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Running...
            </>
          ) : (
            <>⚡ Run Scheduler Now</>
          )}
        </button>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="flex flex-wrap gap-4">
          <div>
            <label className="label">Reminder Type</label>
            <select
              className="input-field w-44"
              value={reminderFilter}
              onChange={(e) => { setReminderFilter(e.target.value); setCurrentPage(1); }}
            >
              <option value="">All Types</option>
              <option value="week3">3-Week</option>
              <option value="week2">2-Week</option>
              <option value="week1">1-Week</option>
            </select>
          </div>
          <div>
            <label className="label">Status</label>
            <select
              className="input-field w-36"
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
            >
              <option value="">All</option>
              <option value="success">Success</option>
              <option value="failed">Failed</option>
            </select>
          </div>
          {(reminderFilter || statusFilter) && (
            <div className="flex items-end">
              <button
                onClick={() => { setReminderFilter(''); setStatusFilter(''); setCurrentPage(1); }}
                className="btn-secondary text-sm"
              >
                Reset
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-48">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
          </div>
        ) : logs.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <p className="text-lg mb-2">No notifications yet</p>
            <p className="text-sm">Notifications appear here once the scheduler sends reminder emails.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-6 py-3 font-medium text-gray-500">Influencer</th>
                  <th className="text-left px-6 py-3 font-medium text-gray-500">Reminder</th>
                  <th className="text-left px-6 py-3 font-medium text-gray-500">Triggered At</th>
                  <th className="text-left px-6 py-3 font-medium text-gray-500">Notified Emails</th>
                  <th className="text-left px-6 py-3 font-medium text-gray-500">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <p className="font-medium text-gray-900">{log.influencerName}</p>
                      <p className="text-gray-400">{log.influencerEmail}</p>
                    </td>
                    <td className="px-6 py-4">
                      <ReminderBadge type={log.reminderType} />
                    </td>
                    <td className="px-6 py-4 text-gray-600">
                      {format(parseISO(log.triggeredAt), 'MMM d, yyyy HH:mm')}
                    </td>
                    <td className="px-6 py-4 text-gray-500 text-xs">
                      {log.notifiedEmails?.join(', ') || '—'}
                    </td>
                    <td className="px-6 py-4">
                      {log.status === 'success' ? (
                        <span className="inline-flex items-center gap-1 text-green-700 bg-green-50 px-2 py-0.5 rounded-full text-xs font-medium">
                          ✓ Success
                        </span>
                      ) : (
                        <span
                          title={log.error}
                          className="inline-flex items-center gap-1 text-red-700 bg-red-50 px-2 py-0.5 rounded-full text-xs font-medium cursor-help"
                        >
                          ✗ Failed
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && logs.length > 0 && (
          <div className="px-6 py-4 border-t border-gray-100">
            <Pagination pagination={pagination} onPageChange={setCurrentPage} />
          </div>
        )}
      </div>
    </div>
  );
}
