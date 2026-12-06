import api from './axios';
import type {
  AuthResponse,
  DashboardSummary,
  Machine,
  Priority,
  WorkOrder,
  WorkOrderStatus,
} from '../types';

export const loginRequest = async (email: string, password: string): Promise<AuthResponse> => {
  const { data } = await api.post<AuthResponse>('/auth/login', { email, password });
  return data;
};

export const fetchDashboardSummary = async (): Promise<DashboardSummary> => {
  const { data } = await api.get<DashboardSummary>('/dashboard/summary');
  return data;
};

export const fetchMachines = async (): Promise<Machine[]> => {
  const { data } = await api.get<Machine[]>('/machines');
  return data;
};

export const fetchWorkOrders = async (
  status?: WorkOrderStatus | '',
  priority?: Priority | ''
): Promise<WorkOrder[]> => {
  const params: Record<string, string> = {};
  if (status) params.status = status;
  if (priority) params.priority = priority;

  const { data } = await api.get<WorkOrder[]>('/work-orders', { params });
  return data;
};