import api from './axios';
import type {
  AuthResponse,
  DashboardSummary,
  Machine,
  MachineStats,
  PageResponse,
  Priority,
  WorkOrder,
  WorkOrderLog,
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

export const createMachine = async (payload: {
  code: string;
  name: string;
  department: string;
}): Promise<Machine> => {
  const { data } = await api.post<Machine>('/machines', payload);
  return data;
};

export const fetchMachineStats = async (): Promise<MachineStats[]> => {
  const { data } = await api.get<MachineStats[]>('/dashboard/machine-stats');
  return data;
};

export const fetchWorkOrders = async (
  status?: WorkOrderStatus | '',
  priority?: Priority | '',
  search?: string,
  page = 0,
  size = 20
): Promise<PageResponse<WorkOrder>> => {
  const params: Record<string, string | number> = { page, size };
  if (status) params.status = status;
  if (priority) params.priority = priority;
  if (search && search.trim()) params.search = search.trim();

  const { data } = await api.get<PageResponse<WorkOrder>>('/work-orders', { params });
  return data;
};


export const fetchWorkOrderLogs = async (id: number): Promise<WorkOrderLog[]> => {
  const { data } = await api.get<WorkOrderLog[]>(`/work-orders/${id}/logs`);
  return data;
};

export const createWorkOrder = async (payload: {
  machineId: number;
  title: string;
  description: string;
  priority: Priority;
}): Promise<WorkOrder> => {
  const { data } = await api.post<WorkOrder>('/work-orders', payload);
  return data;
};

export const assignWorkOrder = async (id: number): Promise<WorkOrder> => {
  const { data } = await api.patch<WorkOrder>(`/work-orders/${id}/assign`);
  return data;
};

export const submitWorkOrderApproval = async (
  id: number,
  resolutionNote: string
): Promise<WorkOrder> => {
  const { data } = await api.patch<WorkOrder>(`/work-orders/${id}/submit-approval`, {
    resolutionNote,
  });
  return data;
};

export const approveWorkOrder = async (id: number, note?: string): Promise<WorkOrder> => {
  const { data } = await api.patch<WorkOrder>(`/work-orders/${id}/approve`, {
    note: note || '',
  });
  return data;
};

export const rejectWorkOrder = async (id: number, note: string): Promise<WorkOrder> => {
  const { data } = await api.patch<WorkOrder>(`/work-orders/${id}/reject`, {
    note,
  });
  return data;
};
