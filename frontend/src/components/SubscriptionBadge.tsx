import { SubscriptionType } from '@/lib/types';

const badgeClasses: Record<SubscriptionType, string> = {
  'Free Trial': 'badge-free-trial',
  Monthly: 'badge-monthly',
  Annual: 'badge-annual',
  Custom: 'badge-custom',
};

export default function SubscriptionBadge({ type }: { type: SubscriptionType }) {
  return <span className={badgeClasses[type] || 'badge-custom'}>{type}</span>;
}
