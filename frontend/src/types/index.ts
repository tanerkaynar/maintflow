export type Role = 'OPERATOR' | 'TECHNICIAN' | 'MANAGER';
export type MachineStatus = 'ACTIVE' | 'DOWN';
export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type WorkOrderStatus = 'OPEN' | 'IN_PROGRESS' | 'PENDING_APPROVAL' | 'CLOSED';

export interface UserInfo {
  id: number;
  fullName: string;
  email: string;
  role: Role;
}

export interface AuthResponse {
  token: string;
  user: UserInfo;
}

export interface DashboardSummary {
  totalMachines: number;
  downMachines: number;
  openWorkOrders: number;
  pendingApprovalWorkOrders: number;
}

export interface Machine {
  id: number;
  code: string;
  name: string;
  department: string;
  status: MachineStatus;
  createdAt: string;
}

export interface WorkOrder {
  id: number;
  machineId: number;
  machineCode: string;
  machineName: string;
  machineStatus: MachineStatus;
  reportedById: number;
  reportedByName: string;
  assignedToId: number | null;
  assignedToName: string | null;
  title: string;
  description: string;
  priority: Priority;
  status: WorkOrderStatus;
  resolutionNote: string | null;
  createdAt: string;
  closedAt: string | null;
}

export interface WorkOrderLog {
  id: number;
  changedByName: string;
  changedByRole: string;
  fromStatus: WorkOrderStatus | null;
  toStatus: WorkOrderStatus;
  note: string | null;
  createdAt: string;
}

export interface ApiError {
  message?: string;
  error?: string;
  validationErrors?: Record<string, string>;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
}

export interface MachineStats {
  machineId: number;
  machineCode: string;
  machineName: string;
  department: string;
  machineStatus: MachineStatus;
  totalOrders: number;
  openOrders: number;
  criticalOrders: number;
  closedOrders: number;
  avgResolutionHours: number;
}
