import { useCallback, useEffect, useState } from 'react';
import {
  Factory,
  AlertTriangle,
  ClipboardList,
  Clock,
  LogOut,
  RefreshCw,
  Filter,
  Cpu,
  Plus,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  Search,
  BarChart3,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  fetchDashboardSummary,
  fetchMachineStats,
  fetchMachines,
  fetchWorkOrders,
} from '../api/maintflowApi';
import type {
  DashboardSummary,
  Machine,
  MachineStats,
  Priority,
  WorkOrder,
  WorkOrderStatus,
} from '../types';
import {
  MACHINE_STATUS_LABELS,
  PRIORITY_BADGES,
  PRIORITY_LABELS,
  ROLE_BADGES,
  ROLE_LABELS,
  STATUS_BADGES,
  STATUS_LABELS,
  formatDateTime,
} from '../utils/labels';
import CreateWorkOrderModal from '../components/CreateWorkOrderModal';
import CreateMachineModal from '../components/CreateMachineModal';
import WorkOrderDetailModal from '../components/WorkOrderDetailModal';


export default function DashboardPage() {
  const { user, logout } = useAuth();


  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [machines, setMachines] = useState<Machine[]>([]);
  const [machineStats, setMachineStats] = useState<MachineStats[]>([]);
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);


  const [statusFilter, setStatusFilter] = useState<WorkOrderStatus | ''>('');
  const [priorityFilter, setPriorityFilter] = useState<Priority | ''>('');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');


  const [page, setPage] = useState(0);
  const [pageSize] = useState(20);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [hasPrevious, setHasPrevious] = useState(false);


  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);


  const [showCreateOrder, setShowCreateOrder] = useState(false);
  const [showCreateMachine, setShowCreateMachine] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<WorkOrder | null>(null);


  // Arama kutusu için 300ms debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(0);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);


  const showToastMessage = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };


  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [summaryData, machineData, statsData, orderPage] = await Promise.all([
        fetchDashboardSummary(),
        fetchMachines(),
        fetchMachineStats(),
        fetchWorkOrders(statusFilter, priorityFilter, debouncedSearch, page, pageSize),
      ]);
      setSummary(summaryData);
      setMachines(machineData);
      setMachineStats(statsData);
      setWorkOrders(orderPage.content);
      setTotalElements(orderPage.totalElements);
      setTotalPages(orderPage.totalPages);
      setHasNext(orderPage.hasNext);
      setHasPrevious(orderPage.hasPrevious);
    } catch {
      setError('Veriler yüklenirken bir hata oluştu.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, priorityFilter, debouncedSearch, page, pageSize]);


  useEffect(() => {
    loadData();
  }, [loadData]);


  const canCreateWorkOrder = user?.role === 'OPERATOR' || user?.role === 'MANAGER';
  const canCreateMachine = user?.role === 'MANAGER';


  return (
    <div className="min-h-screen bg-slate-50">
      {/* Üst Navigasyon Çubuğu */}
      <header className="bg-slate-900 text-white shadow-sm sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600 rounded-lg">
              <Factory className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-lg tracking-tight">MaintFlow</span>
              <span className="hidden sm:inline text-xs text-slate-400 ml-2">
                Fabrika Bakım Yönetimi
              </span>
            </div>
          </div>


          {user && (
            <div className="flex items-center gap-3">
              <div className="text-right hidden sm:block">
                <div className="text-sm font-medium">{user.fullName}</div>
                <div className="text-xs text-slate-400">{user.email}</div>
              </div>
              <span
                className={`px-2.5 py-1 text-xs font-semibold rounded-full border ${ROLE_BADGES[user.role]}`}
              >
                {ROLE_LABELS[user.role]}
              </span>
              <button
                onClick={logout}
                className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition cursor-pointer"
                title="Çıkış Yap"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>
      </header>


      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {toast && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium flex items-center gap-2 shadow-xs">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{toast}</span>
          </div>
        )}


        {error && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}


        {/* 4 Özet KPI Kartı */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            title="Toplam Makine"
            value={summary?.totalMachines ?? 0}
            icon={<Cpu className="w-5 h-5 text-slate-600" />}
            accent="bg-slate-100"
          />
          <KpiCard
            title="Duran Makine (DOWN)"
            value={summary?.downMachines ?? 0}
            icon={<AlertTriangle className="w-5 h-5 text-red-600" />}
            accent="bg-red-100"
            highlight={(summary?.downMachines ?? 0) > 0}
          />
          <KpiCard
            title="Açık Arıza"
            value={summary?.openWorkOrders ?? 0}
            icon={<ClipboardList className="w-5 h-5 text-blue-600" />}
            accent="bg-blue-100"
          />
          <KpiCard
            title="Onay Bekleyen"
            value={summary?.pendingApprovalWorkOrders ?? 0}
            icon={<Clock className="w-5 h-5 text-amber-600" />}
            accent="bg-amber-100"
          />
        </section>


        {/* Canlı Makine Durum Şeridi */}
        <section className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-700">
                Makine Parkuru Canlı Durumu ({machines.length} Makine)
              </h2>
              <p className="text-xs text-slate-500">
                DB Trigger + Partial Index ile kritik arıza açılış/kapanışında otomatik senkronize edilir.
              </p>
            </div>
            {canCreateMachine && (
              <button
                onClick={() => setShowCreateMachine(true)}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Makine Ekle
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {machines.map((m) => (
              <div
                key={m.id}
                className={`p-3 rounded-lg border flex items-center justify-between ${
                  m.status === 'DOWN'
                    ? 'bg-red-50 border-red-200'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div>
                  <div className="font-bold text-sm text-slate-900">{m.code}</div>
                  <div className="text-xs text-slate-600 truncate max-w-[160px]">
                    {m.name}
                  </div>
                  <div className="text-[11px] text-slate-400">{m.department}</div>
                </div>
                <span
                  className={`px-2 py-0.5 text-xs font-semibold rounded-full ${
                    m.status === 'DOWN'
                      ? 'bg-red-600 text-white'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {MACHINE_STATUS_LABELS[m.status]}
                </span>
              </div>
            ))}
          </div>
        </section>


        {/* Filtreler, Trigram Arama ve Sayfalanmış İş Emirleri Tablosu */}
        <section className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-500" />
              <h2 className="font-semibold text-slate-800">İş Emirleri</h2>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium">
                {totalElements.toLocaleString('tr-TR')} kayıt
              </span>
            </div>


            <div className="flex flex-wrap items-center gap-2">
              {/* Trigram GIN Index Destekli Arama Kutusu */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Arıza başlığında ara..."
                  className="pl-9 pr-3 py-1.5 text-sm rounded-lg border border-slate-300 bg-white w-52 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>


              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as WorkOrderStatus | '');
                  setPage(0);
                }}
                className="px-3 py-1.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Tüm Durumlar</option>
                <option value="OPEN">Açık</option>
                <option value="IN_PROGRESS">Müdahalede</option>
                <option value="PENDING_APPROVAL">Onay Bekliyor</option>
                <option value="CLOSED">Kapatıldı</option>
              </select>


              <select
                value={priorityFilter}
                onChange={(e) => {
                  setPriorityFilter(e.target.value as Priority | '');
                  setPage(0);
                }}
                className="px-3 py-1.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Tüm Öncelikler</option>
                <option value="CRITICAL">Kritik</option>
                <option value="HIGH">Yüksek</option>
                <option value="MEDIUM">Orta</option>
                <option value="LOW">Düşük</option>
              </select>


              <button
                onClick={loadData}
                disabled={loading}
                className="px-3 py-1.5 text-sm rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                Yenile
              </button>


              {canCreateWorkOrder && (
                <button
                  onClick={() => setShowCreateOrder(true)}
                  className="px-3.5 py-1.5 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Yeni Arıza Aç
                </button>
              )}
            </div>
          </div>


          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-3 px-4">#</th>
                  <th className="py-3 px-4">Makine</th>
                  <th className="py-3 px-4">Arıza Başlığı</th>
                  <th className="py-3 px-4">Öncelik</th>
                  <th className="py-3 px-4">Durum</th>
                  <th className="py-3 px-4">Atanan Teknisyen</th>
                  <th className="py-3 px-4">Açılış Tarihi</th>
                  <th className="py-3 px-4 text-right">Detay</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {loading && workOrders.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-400">
                      İş emirleri yükleniyor...
                    </td>
                  </tr>
                ) : workOrders.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-400">
                      Seçilen filtrelere uygun iş emri bulunamadı.
                    </td>
                  </tr>
                ) : (
                  workOrders.map((wo) => (
                    <tr
                      key={wo.id}
                      onClick={() => setSelectedOrder(wo)}
                      className="hover:bg-blue-50/50 transition cursor-pointer group"
                    >
                      <td className="py-3 px-4 font-mono text-xs text-slate-500">
                        #{wo.id}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">
                          {wo.machineCode}
                        </div>
                        <div className="text-xs text-slate-500">{wo.machineName}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900 group-hover:text-blue-700 transition">
                          {wo.title}
                        </div>
                        <div className="text-xs text-slate-500 truncate max-w-xs">
                          Bildiren: {wo.reportedByName}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2.5 py-0.5 text-xs rounded-full ${PRIORITY_BADGES[wo.priority]}`}
                        >
                          {PRIORITY_LABELS[wo.priority]}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2.5 py-0.5 text-xs font-medium rounded-full border ${STATUS_BADGES[wo.status]}`}
                        >
                          {STATUS_LABELS[wo.status]}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {wo.assignedToName || (
                          <span className="text-slate-400 italic">Atanmadı</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-500">
                        {formatDateTime(wo.createdAt)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span className="inline-flex items-center gap-0.5 text-xs font-medium text-blue-600 group-hover:translate-x-0.5 transition">
                          İncele
                          <ChevronRight className="w-4 h-4" />
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>


          {/* Server-Side Sayfalama Çubuğu */}
          <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-600">
            <div>
              Toplam <strong>{totalElements.toLocaleString('tr-TR')}</strong> kayıttan{' '}
              <strong>{workOrders.length}</strong> tanesi gösteriliyor — Sayfa{' '}
              <strong>{totalPages === 0 ? 0 : page + 1}</strong> /{' '}
              <strong>{totalPages.toLocaleString('tr-TR')}</strong>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={!hasPrevious || loading}
                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 flex items-center gap-1 font-medium cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                Önceki
              </button>
              <button
                onClick={() => setPage((p) => p + 1)}
                disabled={!hasNext || loading}
                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 flex items-center gap-1 font-medium cursor-pointer"
              >
                Sonraki
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>


        {/* PostgreSQL Stored Function (fn_machine_maintenance_stats) Analitik Paneli */}
        <section className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-indigo-600" />
              <h2 className="font-semibold text-slate-800">
                Makine Bazlı Bakım &amp; MTTR Analitiği
              </h2>
            </div>
            <span className="text-xs text-slate-500 font-mono">
              PostgreSQL Stored Function: fn_machine_maintenance_stats()
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2.5 px-4">Makine</th>
                  <th className="py-2.5 px-4">Bölüm</th>
                  <th className="py-2.5 px-4 text-right">Toplam Arıza</th>
                  <th className="py-2.5 px-4 text-right">Açık</th>
                  <th className="py-2.5 px-4 text-right">Kritik</th>
                  <th className="py-2.5 px-4 text-right">Kapanan</th>
                  <th className="py-2.5 px-4 text-right">Ort. Onarım (MTTR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {machineStats.map((st) => (
                  <tr key={st.machineId} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4">
                      <span className="font-semibold text-slate-900">{st.machineCode}</span>
                      <span className="text-xs text-slate-500 ml-2">{st.machineName}</span>
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-600">{st.department}</td>
                    <td className="py-2.5 px-4 text-right font-semibold text-slate-800">
                      {st.totalOrders.toLocaleString('tr-TR')}
                    </td>
                    <td className="py-2.5 px-4 text-right text-blue-700 font-medium">
                      {st.openOrders.toLocaleString('tr-TR')}
                    </td>
                    <td className="py-2.5 px-4 text-right text-red-600 font-medium">
                      {st.criticalOrders.toLocaleString('tr-TR')}
                    </td>
                    <td className="py-2.5 px-4 text-right text-emerald-700">
                      {st.closedOrders.toLocaleString('tr-TR')}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-xs font-semibold text-indigo-700">
                      {st.avgResolutionHours.toFixed(2)} saat
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>


      {/* Modallar */}
      {showCreateOrder && (
        <CreateWorkOrderModal
          machines={machines}
          onClose={() => setShowCreateOrder(false)}
          onSuccess={(msg) => {
            showToastMessage(msg);
            loadData();
          }}
        />
      )}


      {showCreateMachine && (
        <CreateMachineModal
          onClose={() => setShowCreateMachine(false)}
          onSuccess={(msg) => {
            showToastMessage(msg);
            loadData();
          }}
        />
      )}


      {selectedOrder && user && (
        <WorkOrderDetailModal
          workOrder={selectedOrder}
          userRole={user.role}
          onClose={() => setSelectedOrder(null)}
          onUpdated={(updated, msg) => {
            setSelectedOrder(updated);
            showToastMessage(msg);
            loadData();
          }}
        />
      )}
    </div>
  );
}


function KpiCard({
  title,
  value,
  icon,
  accent,
  highlight = false,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  accent: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`bg-white rounded-xl border p-4 shadow-xs flex items-center justify-between ${
        highlight ? 'border-red-300 ring-1 ring-red-100' : 'border-slate-200'
      }`}
    >
      <div>
        <div className="text-xs font-medium text-slate-500">{title}</div>
        <div
          className={`text-2xl font-bold mt-1 ${
            highlight ? 'text-red-600' : 'text-slate-900'
          }`}
        >
          {value.toLocaleString('tr-TR')}
        </div>
      </div>
      <div className={`p-3 rounded-xl ${accent}`}>{icon}</div>
    </div>
  );
}
