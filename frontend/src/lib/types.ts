export type SubscriptionType = 'Free Trial' | 'Monthly' | 'Annual' | 'Custom';
export type ReminderType = 'week3' | 'week2' | 'week1';

export interface Admin {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface TemplateOverrides {
  week3?: string | null;
  week2?: string | null;
  week1?: string | null;
}

export interface ReminderLog {
  _id: string;
  reminderType: ReminderType;
  sentAt: string;
  sentForDate: string;
  templateId?: string;
}

export interface Influencer {
  id: string;
  _id: string; // alias for id, returned by backend for compatibility
  fullName: string;
  email: string;
  subscriptionType: SubscriptionType;
  nextPaymentDate: string;
  templateOverrides: TemplateOverrides;
  reminderLogs: ReminderLog[];
  scheduledForDate: string;
  notes?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface EmailTemplate {
  id: string;
  _id?: string;
  name: string;
  subject: string;
  body: string;
  isDefault: boolean;
  reminderSlot: ReminderType | null;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationLog {
  id: string;
  _id?: string;
  influencerId: { id: string; fullName: string; email: string; subscriptionType: string } | string;
  influencerName: string;
  influencerEmail: string;
  reminderType: ReminderType;
  triggeredAt: string;
  notifiedEmails: string[];
  status: 'success' | 'failed';
  error?: string;
  createdAt: string;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  pagination?: PaginationMeta;
}

export interface Stats {
  total: number;
  bySubscription: { _id: string; count: number }[];
  upcomingPayments: number;
}
