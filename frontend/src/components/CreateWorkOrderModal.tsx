import { useState, type FormEvent } from 'react';
import { AxiosError } from 'axios';
import { X, AlertTriangle, Loader2 } from 'lucide-react';
import { createWorkOrder } from '../api/maintflowApi';
import type { ApiError, Machine, Priority } from '../types';


interface Props {
  machines: Machine[];
  onClose: () => void;
  onSuccess: (message: string) => void;
}


export default function CreateWorkOrderModal({ machines, onClose, onSuccess }: Props) {
  const [machineId, setMachineId] = useState<number>(machines[0]?.id ?? 0);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<Priority>('HIGH');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);


  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!machineId) {
      setError('Lütfen bir makine seçin.');
      return;
    }


    setError(null);
    setLoading(true);
    try {
      const created = await createWorkOrder({
        machineId,
        title,
        description,
        priority,
      });
      onSuccess(`#${created.id} numaralı arıza kaydı oluşturuldu.`);
      onClose();
    } catch (err) {
      const axiosErr = err as AxiosError<ApiError>;
      setError(axiosErr.response?.data?.message || 'Arıza kaydı oluşturulamadı.');
    } finally {
      setLoading(false);
    }
  };


  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <h3 className="font-semibold text-base">Yeni Arıza Kaydı Aç</h3>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>


        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
              {error}
            </div>
          )}


          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Makine
            </label>
            <select
              value={machineId}
              onChange={(e) => setMachineId(Number(e.target.value))}
              required
              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {machines.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.code} — {m.name} ({m.department}) {m.status === 'DOWN' ? '[DURUŞTA]' : ''}
                </option>
              ))}
            </select>
          </div>


          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Öncelik Seviyesi
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="LOW">Düşük</option>
              <option value="MEDIUM">Orta</option>
              <option value="HIGH">Yüksek</option>
              <option value="CRITICAL">Kritik (Acil Duruş)</option>
            </select>
          </div>


          {priority === 'CRITICAL' && (
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              <AlertTriangle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
              <span>
                <strong>Otomatik Kural:</strong> Kritik öncelikli arıza açıldığında seçili makinenin durumu otomatik olarak <strong>DURUŞTA (DOWN)</strong> konumuna geçecektir.
              </span>
            </div>
          )}


          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Arıza Başlığı
            </label>
            <input
              type="text"
              required
              maxLength={150}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Örn: Hidrolik pompa basınç düşüklüğü"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>


          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Arıza Detay / Gözlem
            </label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Alarm kodu, anormal ses veya gözlemlenen belirtileri yazın..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>


          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white flex items-center gap-2 cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              Arıza Kaydını Aç
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}