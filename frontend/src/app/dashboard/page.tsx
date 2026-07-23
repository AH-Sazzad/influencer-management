'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { format, parseISO } from 'date-fns';
import api from '@/lib/axios';
import { Influencer, Stats } from '@/lib/types';
import SubscriptionBadge from '@/components/SubscriptionBadge';

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [recentInfluencers, setRecentInfluencers] = useState<Influencer[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, influencersRes] = await Promise.all([
          api.get('/influencers/stats/summary'),
          api.get('/influencers?limit=5&sortBy=createdAt&sortOrder=desc'),
        ]);
        setStats(statsRes.data.data);
        setRecentInfluencers(influencersRes.data.data);
      } catch (err) {
        console.error('Dashboard fetch error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
      </div>
    );
  }

  const statCards = [
    {
      label: 'Total Influencers',
      value: stats?.total ?? 0,
      icon: '👥',
      color: 'bg-blue-50 border-blue-200',
      textColor: 'text-blue-700',
    },
    {
      label: 'Upcoming Payments (30d)',
      value: stats?.upcomingPayments ?? 0,
      icon: '📅',
      color: 'bg-orange-50 border-orange-200',
      textColor: 'text-orange-700',
    },
    {
      label: 'Free Trials',
      value: stats?.bySubscription?.find((s) => s._id === 'Free Trial')?.count ?? 0,
      icon: '🆓',
      color: 'bg-yellow-50 border-yellow-200',
      textColor: 'text-yellow-700',
    },
    {
      label: 'Annual Subscribers',
      value: stats?.bySubscription?.find((s) => s._id === 'Annual')?.count ?? 0,
      icon: '⭐',
      color: 'bg-green-50 border-green-200',
      textColor: 'text-green-700',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 mt-1">Overview of your influencer management system</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <div key={card.label} className={`rounded-xl border p-5 ${card.color}`}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-2xl">{card.icon}</span>
            </div>
            <p className={`text-3xl font-bold ${card.textColor}`}>{card.value}</p>
            <p className="text-sm text-gray-600 mt-1">{card.label}</p>
          </div>
        ))}
      </div>

      {/* Subscription breakdown */}
      {stats?.bySubscription && stats.bySubscription.length > 0 && (
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Subscription Breakdown</h2>
          <div className="space-y-3">
            {stats.bySubscription.map((sub) => (
              <div key={sub._id} className="flex items-center justify-between">
                <SubscriptionBadge type={sub._id as never} />
                <div className="flex items-center gap-3 flex-1 ml-4">
                  <div className="flex-1 bg-gray-100 rounded-full h-2">
                    <div
                      className="bg-primary-500 h-2 rounded-full"
                      style={{ width: `${Math.round((sub.count / (stats.total || 1)) * 100)}%` }}
                    />
                  </div>
                  <span className="text-sm font-medium text-gray-700 w-8 text-right">{sub.count}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent influencers */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Recently Added</h2>
          <Link href="/dashboard/influencers" className="text-sm text-primary-600 hover:underline">
            View all →
          </Link>
        </div>
        {recentInfluencers.length === 0 ? (
          <p className="text-gray-400 text-sm py-4 text-center">No influencers yet. Add your first one!</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left py-2 pr-4 font-medium text-gray-500">Name</th>
                  <th className="text-left py-2 pr-4 font-medium text-gray-500">Email</th>
                  <th className="text-left py-2 pr-4 font-medium text-gray-500">Subscription</th>
                  <th className="text-left py-2 font-medium text-gray-500">Next Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {recentInfluencers.map((inf) => (
                  <tr key={inf.id || inf._id} className="hover:bg-gray-50">
                    <td className="py-3 pr-4 font-medium text-gray-900">{inf.fullName}</td>
                    <td className="py-3 pr-4 text-gray-500">{inf.email}</td>
                    <td className="py-3 pr-4">
                      <SubscriptionBadge type={inf.subscriptionType} />
                    </td>
                    <td className="py-3 text-gray-500">
                      {format(parseISO(inf.nextPaymentDate), 'MMM d, yyyy')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
