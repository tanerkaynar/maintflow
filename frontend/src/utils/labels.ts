import type { MachineStatus, Priority, Role, WorkOrderStatus } from '../types';

export const ROLE_LABELS: Record<Role, string> = {
  OPERATOR: 'Operatör',
  TECHNICIAN: 'Bakım Teknisyeni',
  MANAGER: 'Bakım Müdürü',
};

export const ROLE_BADGES: Record<Role, string> = {
  OPERATOR: 'bg-sky-100 text-sky-800 border-sky-200',
  TECHNICIAN: 'bg-amber-100 text-amber-800 border-amber-200',
  MANAGER: 'bg-indigo-100 text-indigo-800 border-indigo-200',
};

export const STATUS_LABELS: Record<WorkOrderStatus, string> = {
  OPEN: 'Açık',
  IN_PROGRESS: 'Müdahalede',
  PENDING_APPROVAL: 'Onay Bekliyor',
  CLOSED: 'Kapatıldı',
};

export const STATUS_BADGES: Record<WorkOrderStatus, string> = {
  OPEN: 'bg-red-100 text-red-800 border-red-200',
  IN_PROGRESS: 'bg-blue-100 text-blue-800 border-blue-200',
  PENDING_APPROVAL: 'bg-amber-100 text-amber-800 border-amber-200',
  CLOSED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
};

export const PRIORITY_LABELS: Record<Priority, string> = {
  LOW: 'Düşük',
  MEDIUM: 'Orta',
  HIGH: 'Yüksek',
  CRITICAL: 'Kritik',
};

export const PRIORITY_BADGES: Record<Priority, string> = {
  LOW: 'bg-slate-100 text-slate-700',
  MEDIUM: 'bg-sky-100 text-sky-800',
  HIGH: 'bg-orange-100 text-orange-800',
  CRITICAL: 'bg-red-600 text-white font-semibold',
};

export const MACHINE_STATUS_LABELS: Record<MachineStatus, string> = {
  ACTIVE: 'Çalışıyor',
  DOWN: 'Duruşta',
};

export const formatDateTime = (iso?: string | null): string => {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};