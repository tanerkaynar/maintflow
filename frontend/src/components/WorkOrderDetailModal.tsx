import { useCallback, useEffect, useState } from 'react';
import { AxiosError } from 'axios';
import {
  X,
  Wrench,
  Send,
  CheckCircle2,
  XCircle,
  History,
  ArrowRight,
  Clock,
  Loader2,
  User as UserIcon,
  Cpu,
} from 'lucide-react';
import {
  approveWorkOrder,
  assignWorkOrder,
  fetchWorkOrderLogs,
  rejectWorkOrder,
  submitWorkOrderApproval,
} from '../api/maintflowApi';
import type { ApiError, Role, WorkOrder, WorkOrderLog } from '../types';
import {
  MACHINE_STATUS_LABELS,
  PRIORITY_BADGES,
  PRIORITY_LABELS,
  ROLE_LABELS,
  STATUS_BADGES,
  STATUS_LABELS,
  formatDateTime,
} from '../utils/labels';


interface Props {
  workOrder: WorkOrder;
  userRole: Role;
  onClose: () => void;
  onUpdated: (updated: WorkOrder, message: string) => void;
}


export default function WorkOrderDetailModal({
  workOrder,
  userRole,
  onClose,
  onUpdated,
}: Props) {
  const [currentOrder, setCurrentOrder] = useState<WorkOrder>(workOrder);
  const [logs, setLogs] = useState<WorkOrderLog[]>([]);
  const [logsLoading, setLogsLoading] = useState(true);


  const [resolutionNote, setResolutionNote] = useState(workOrder.resolutionNote || '');
  const [decisionNote, setDecisionNote] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);


  const loadLogs = useCallback(async (id: number) => {
    setLogsLoading(true);
    try {
      const data = await fetchWorkOrderLogs(id);
      setLogs(data);
    } catch {
      setLogs([]);
    } finally {
      setLogsLoading(false);
    }
  }, []);


  useEffect(() => {
    setCurrentOrder(workOrder);
    setResolutionNote(workOrder.resolutionNote || '');
    loadLogs(workOrder.id);
  }, [workOrder, loadLogs]);


  const runAction = async (
    actionFn: () => Promise<WorkOrder>,
    successMsg: string
  ) => {
    setError(null);
    setActionLoading(true);
    try {
      const updated = await actionFn();
      setCurrentOrder(updated);
      setDecisionNote('');
      await loadLogs(updated.id);
      onUpdated(updated, successMsg);
    } catch (err) {
      const axiosErr = err as AxiosError<ApiError>;
      setError(axiosErr.response?.data?.message || 'İşlem sırasında bir hata oluştu.');
    } finally {
      setActionLoading(false);
    }
  };


  const handleAssign = () => {
    runAction(
      () => assignWorkOrder(currentOrder.id),
      `#${currentOrder.id} iş emrini üzerinize aldınız.`
    );
  };


  const handleSubmitApproval = () => {
    if (!resolutionNote.trim()) {
      setError('Onaya göndermek için yapılan işlemi (çözüm notunu) yazmalısınız.');
      return;
    }
    runAction(
      () => submitWorkOrderApproval(currentOrder.id, resolutionNote.trim()),
      `#${currentOrder.id} iş emri yönetici onayına gönderildi.`
    );
  };


  const handleApprove = () => {
    runAction(
      () => approveWorkOrder(currentOrder.id, decisionNote.trim()),
      `#${currentOrder.id} iş emri onaylandı ve kapatıldı.`
    );
  };


  const handleReject = () => {
    if (!decisionNote.trim()) {
      setError('Reddetme işlemi için teknisyene geri bildirim notu yazmalısınız.');
      return;
    }
    runAction(
      () => rejectWorkOrder(currentOrder.id, decisionNote.trim()),
      `#${currentOrder.id} iş emri reddedilerek teknisyene geri gönderildi.`
    );
  };


  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Üst Başlık */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm px-2 py-0.5 rounded bg-slate-800 text-slate-300">
              #{currentOrder.id}
            </span>
            <h3 className="font-semibold text-base truncate max-w-md">
              {currentOrder.title}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>


        {/* Kaydırılabilir İçerik */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Durum, Öncelik ve Makine Bilgisi */}
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`px-3 py-1 text-xs font-semibold rounded-full border ${STATUS_BADGES[currentOrder.status]}`}
            >
              Durum: {STATUS_LABELS[currentOrder.status]}
            </span>
            <span
              className={`px-3 py-1 text-xs rounded-full ${PRIORITY_BADGES[currentOrder.priority]}`}
            >
              Öncelik: {PRIORITY_LABELS[currentOrder.priority]}
            </span>
            <span
              className={`px-3 py-1 text-xs font-medium rounded-full flex items-center gap-1 ${
                currentOrder.machineStatus === 'DOWN'
                  ? 'bg-red-100 text-red-800'
                  : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" />
              {currentOrder.machineCode} — {MACHINE_STATUS_LABELS[currentOrder.machineStatus]}
            </span>
          </div>


          {/* Özet Meta Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200 text-sm">
            <div>
              <div className="text-xs text-slate-500">Makine</div>
              <div className="font-semibold text-slate-900">
                {currentOrder.machineCode} — {currentOrder.machineName}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Bildiren</div>
              <div className="font-medium text-slate-800 flex items-center gap-1.5">
                <UserIcon className="w-3.5 h-3.5 text-slate-400" />
                {currentOrder.reportedByName}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Atanan Teknisyen</div>
              <div className="font-medium text-slate-800">
                {currentOrder.assignedToName || (
                  <span className="text-slate-400 italic">Henüz atanmadı</span>
                )}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Açılış / Kapanış</div>
              <div className="text-xs text-slate-700 mt-0.5">
                {formatDateTime(currentOrder.createdAt)}
                {currentOrder.closedAt && (
                  <span className="text-emerald-700 font-medium">
                    {' '}→ {formatDateTime(currentOrder.closedAt)}
                  </span>
                )}
              </div>
            </div>
          </div>


          {/* Arıza Açıklaması */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Arıza Açıklaması
            </h4>
            <p className="text-sm text-slate-700 bg-white border border-slate-200 rounded-xl p-3.5 leading-relaxed">
              {currentOrder.description}
            </p>
          </div>


          {/* Çözüm Notu (Varsa) */}
          {currentOrder.resolutionNote && (
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Teknisyen Çözüm Notu
              </h4>
              <p className="text-sm text-emerald-950 bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 leading-relaxed">
                {currentOrder.resolutionNote}
              </p>
            </div>
          )}


          {/* ROL BAZLI AKSİYON PANELİ */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              İşlem / Aksiyon Paneli ({ROLE_LABELS[userRole]})
            </h4>


            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
                {error}
              </div>
            )}


            {/* 1. Teknisyen -> OPEN iş emrini üzerine al */}
            {userRole === 'TECHNICIAN' && currentOrder.status === 'OPEN' && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-sm text-slate-600">
                  Bu arıza henüz bir teknisyene atanmamış. Müdahaleye başlamak için üzerinize alabilirsiniz.
                </p>
                <button
                  onClick={handleAssign}
                  disabled={actionLoading}
                  className="px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-medium flex items-center justify-center gap-2 shrink-0 cursor-pointer"
                >
                  {actionLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Wrench className="w-4 h-4" />
                  )}
                  İş Emrini Üzerime Al
                </button>
              </div>
            )}


            {/* 2. Teknisyen -> IN_PROGRESS iş emrini çözüm notuyla onaya gönder */}
            {userRole === 'TECHNICIAN' && currentOrder.status === 'IN_PROGRESS' && (
              <div className="space-y-3">
                <label className="block text-sm font-medium text-slate-700">
                  Çözüm Notu (Zorunlu)
                </label>
                <textarea
                  rows={3}
                  value={resolutionNote}
                  onChange={(e) => setResolutionNote(e.target.value)}
                  placeholder="Değiştirilen parça, yapılan ayar ve test sonuçlarını yazın..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 resize-none"
                />
                <div className="flex justify-end">
                  <button
                    onClick={handleSubmitApproval}
                    disabled={actionLoading}
                    className="px-4 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white text-sm font-medium flex items-center gap-2 cursor-pointer"
                  >
                    {actionLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    Yönetici Onayına Gönder
                  </button>
                </div>
              </div>
            )}


            {/* 3. Yönetici -> PENDING_APPROVAL iş emrini Onayla veya Reddet */}
            {userRole === 'MANAGER' && currentOrder.status === 'PENDING_APPROVAL' && (
              <div className="space-y-3">
                <label className="block text-sm font-medium text-slate-700">
                  Yönetici Notu (Onayda isteğe bağlı, reddetmede zorunlu)
                </label>
                <textarea
                  rows={2}
                  value={decisionNote}
                  onChange={(e) => setDecisionNote(e.target.value)}
                  placeholder="Onay notunuzu veya reddediyorsanız eksik görülen noktaları yazın..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                />
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button
                    onClick={handleReject}
                    disabled={actionLoading}
                    className="px-4 py-2.5 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-sm font-medium flex items-center gap-2 cursor-pointer"
                  >
                    {actionLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <XCircle className="w-4 h-4" />
                    )}
                    Reddet &amp; Teknisyene Gönder
                  </button>
                  <button
                    onClick={handleApprove}
                    disabled={actionLoading}
                    className="px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-medium flex items-center gap-2 cursor-pointer"
                  >
                    {actionLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4" />
                    )}
                    Onayla ve Kapat
                  </button>
                </div>
              </div>
            )}


            {/* 4. Kapalı İş Emri Bilgisi */}
            {currentOrder.status === 'CLOSED' && (
              <div className="flex items-center gap-2 text-sm text-emerald-700 font-medium">
                <CheckCircle2 className="w-5 h-5" />
                Bu iş emri onaylanarak kapatılmıştır.
              </div>
            )}


            {/* 5. Mevcut rol için bu aşamada aksiyon yoksa bilgilendirme */}
            {currentOrder.status !== 'CLOSED' &&
              !(userRole === 'TECHNICIAN' && (currentOrder.status === 'OPEN' || currentOrder.status === 'IN_PROGRESS')) &&
              !(userRole === 'MANAGER' && currentOrder.status === 'PENDING_APPROVAL') && (
                <div className="flex items-center gap-2 text-sm text-slate-600">
                  <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>
                    {currentOrder.status === 'OPEN' &&
                      'Bu iş emrinin bir Bakım Teknisyeni tarafından üzerine alınması bekleniyor.'}
                    {currentOrder.status === 'IN_PROGRESS' &&
                      'Bakım Teknisyeni müdahalesi devam ediyor; çözüm notuyla onaya gönderilmesi bekleniyor.'}
                    {currentOrder.status === 'PENDING_APPROVAL' &&
                      'Bakım Müdürünün onay veya ret kararı bekleniyor.'}
                  </span>
                </div>
              )}
          </div>


          {/* KRONOLOJİK DENETİM İZİ (WORK_ORDER_LOGS) */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <History className="w-4 h-4 text-slate-500" />
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Denetim İzi / İşlem Geçmişi (Audit Log)
              </h4>
            </div>


            {logsLoading ? (
              <div className="text-sm text-slate-400 py-4 text-center">
                Geçmiş kayıtları yükleniyor...
              </div>
            ) : logs.length === 0 ? (
              <div className="text-sm text-slate-400 py-4 text-center">
                Henüz işlem geçmişi bulunmuyor.
              </div>
            ) : (
              <ol className="relative border-l-2 border-slate-200 ml-2.5 space-y-4">
                {logs.map((log) => (
                  <li key={log.id} className="pl-5 relative">
                    <span className="absolute -left-[9px] top-1.5 w-4 h-4 rounded-full bg-white border-2 border-blue-600" />
                    <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-xs font-semibold">
                          {log.fromStatus ? (
                            <>
                              <span
                                className={`px-2 py-0.5 rounded-full border ${STATUS_BADGES[log.fromStatus]}`}
                              >
                                {STATUS_LABELS[log.fromStatus]}
                              </span>
                              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                            </>
                          ) : (
                            <span className="text-slate-400 font-normal">Oluşturuldu →</span>
                          )}
                          <span
                            className={`px-2 py-0.5 rounded-full border ${STATUS_BADGES[log.toStatus]}`}
                          >
                            {STATUS_LABELS[log.toStatus]}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-400">
                          {formatDateTime(log.createdAt)}
                        </span>
                      </div>


                      {log.note && (
                        <p className="text-sm text-slate-700">{log.note}</p>
                      )}


                      <div className="text-xs text-slate-500">
                        İşlemi yapan:{' '}
                        <span className="font-medium text-slate-700">
                          {log.changedByName}
                        </span>{' '}
                        ({ROLE_LABELS[log.changedByRole as Role] || log.changedByRole})
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}