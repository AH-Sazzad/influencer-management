import { ReminderType } from '@/lib/types';

const labels: Record<ReminderType, { label: string; className: string }> = {
  week3: { label: '3-Week', className: 'bg-orange-100 text-orange-800' },
  week2: { label: '2-Week', className: 'bg-yellow-100 text-yellow-800' },
  week1: { label: '1-Week', className: 'bg-red-100 text-red-800' },
};

export default function ReminderBadge({ type }: { type: ReminderType }) {
  const config = labels[type];
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.className}`}>
      {config.label} Reminder
    </span>
  );
}
