import { useState, useEffect } from 'react';
import {
  AlertTriangle, CheckCircle, XCircle, Clock, Package,
  Filter, Search, FileText, X as XIcon, RefreshCw,
  ChevronDown, ChevronUp, ChevronRight
} from 'lucide-react';
import { inventoryService } from '../../services/api';

const AdminStockReports = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedReport, setSelectedReport] = useState(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewData, setReviewData] = useState({ status: 'LEIDO', admin_notes: '' });
  const [toast, setToast] = useState(null);
  const [expandedReport, setExpandedReport] = useState(null);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => { loadData(); }, [filterStatus, filterPriority]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [reportsData, statsData] = await Promise.all([
        inventoryService.getStockReports({
          page: 1, limit: 100,
          status: filterStatus !== 'all' ? filterStatus : undefined,
          priority: filterPriority !== 'all' ? filterPriority : undefined
        }),
        inventoryService.getStockReportsStats()
      ]);
      setReports(reportsData.reports || []);
      setStats(statsData);
    } catch (error) {
      showToast('Error al cargar reportes', 'error');
    } finally {
      setLoading(false);
    }
  };

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleReview = async () => {
    try {
      await inventoryService.updateStockReportStatus(
        selectedReport.id, reviewData.status, reviewData.admin_notes
      );
      showToast('Reporte actualizado exitosamente', 'success');
      setShowReviewModal(false);
      setSelectedReport(null);
      loadData();
    } catch {
      showToast('Error al actualizar reporte', 'error');
    }
  };

  const getPriorityConfig = (priority) => ({
    ALTA:  { bg: 'bg-red-100',    text: 'text-red-700',    dot: 'bg-red-500',    label: 'Alta'  },
    MEDIA: { bg: 'bg-yellow-100', text: 'text-yellow-700', dot: 'bg-yellow-500', label: 'Media' },
    BAJA:  { bg: 'bg-green-100',  text: 'text-green-700',  dot: 'bg-green-500',  label: 'Baja'  },
  }[priority] || { bg: 'bg-yellow-100', text: 'text-yellow-700', dot: 'bg-yellow-500', label: 'Media' });

  const getStatusConfig = (status) => ({
    PENDIENTE: { bg: 'bg-yellow-100', text: 'text-yellow-700', icon: Clock,         label: 'Pendiente' },
    LEIDO:     { bg: 'bg-blue-100',   text: 'text-blue-700',   icon: CheckCircle,   label: 'Leído'     },
    RESUELTO:  { bg: 'bg-green-100',  text: 'text-green-700',  icon: CheckCircle,   label: 'Resuelto'  },
    RECHAZADO: { bg: 'bg-red-100',    text: 'text-red-700',    icon: XCircle,       label: 'Rechazado' },
  }[status] || { bg: 'bg-yellow-100', text: 'text-yellow-700', icon: Clock, label: 'Pendiente' });

  const filteredReports = reports.filter(r =>
    r.product_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.product_sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.reporter_email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const activeFilters = (filterStatus !== 'all' ? 1 : 0) + (filterPriority !== 'all' ? 1 : 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-orange-500 border-t-transparent mx-auto mb-3" />
          <p className="text-gray-500 text-sm">Cargando reportes...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">

      {/* ── TOAST ── */}
      {toast && (
        <div className={`fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:w-auto z-50 ${
          toast.type === 'success' ? 'bg-green-600' : 'bg-red-600'
        } text-white px-4 py-3 rounded-xl shadow-2xl flex items-center space-x-3`}>
          {toast.type === 'success' ? <CheckCircle size={20} /> : <AlertTriangle size={20} />}
          <span className="text-sm font-medium flex-1">{toast.message}</span>
          <button onClick={() => setToast(null)}><XIcon size={18} /></button>
        </div>
      )}

      {/* ── HEADER ── */}
      <div className="bg-gradient-to-r from-orange-600 to-red-600 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-7">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-xl sm:text-3xl font-bold mb-1">Reportes de Stock</h1>
              <p className="text-orange-100 text-sm">
                {stats?.pending_count || 0} pendiente{stats?.pending_count !== 1 ? 's' : ''}
              </p>
            </div>
            <button
              onClick={loadData}
              className="p-2.5 sm:px-5 sm:py-2.5 bg-white/20 hover:bg-white/30 rounded-xl transition-colors flex items-center space-x-2"
            >
              <RefreshCw size={18} />
              <span className="hidden sm:inline text-sm font-semibold">Actualizar</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-6 space-y-4">

        {/* ── STATS — scroll horizontal en mobile ── */}
        {stats && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Pendientes',    value: stats.pending_count,      color: 'yellow', icon: Clock         },
              { label: 'Leídos',        value: stats.read_count,         color: 'blue',   icon: CheckCircle   },
              { label: 'Resueltos',     value: stats.resolved_count,     color: 'green',  icon: CheckCircle   },
              { label: 'Alta Prioridad',value: stats.high_priority_count,color: 'red',    icon: AlertTriangle },
            ].map(({ label, value, color, icon: Icon }) => (
              <div key={label} className={`bg-white rounded-xl p-4 shadow-sm border border-${color}-100`}>
                <p className={`text-xs font-semibold text-${color}-600 mb-1`}>{label}</p>
                <div className="flex items-end justify-between">
                  <p className={`text-2xl sm:text-3xl font-bold text-${color}-700`}>{value}</p>
                  <Icon className={`text-${color}-300`} size={20} />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── BÚSQUEDA + FILTROS ── */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 space-y-3">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar producto, SKU..."
              className="w-full pl-10 pr-4 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent"
            />
          </div>

          {/* Toggle filtros en mobile */}
          <button
            onClick={() => setShowFilters(v => !v)}
            className="w-full sm:hidden flex items-center justify-between px-4 py-2.5 bg-gray-50 rounded-xl border border-gray-200 text-sm font-medium text-gray-700"
          >
            <div className="flex items-center space-x-2">
              <Filter size={16} />
              <span>Filtros</span>
              {activeFilters > 0 && (
                <span className="px-2 py-0.5 bg-orange-500 text-white rounded-full text-xs font-bold">
                  {activeFilters}
                </span>
              )}
            </div>
            {showFilters ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>

          {/* Filtros — siempre visibles en sm+, colapsables en mobile */}
          <div className={`grid grid-cols-1 sm:grid-cols-2 gap-3 ${showFilters ? 'block' : 'hidden sm:grid'}`}>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 bg-white font-medium"
            >
              <option value="all">Todos los estados</option>
              <option value="PENDIENTE">⏱️ Pendientes</option>
              <option value="LEIDO">👁️ Leídos</option>
              <option value="RESUELTO">✅ Resueltos</option>
              <option value="RECHAZADO">❌ Rechazados</option>
            </select>
            <select
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value)}
              className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 bg-white font-medium"
            >
              <option value="all">Todas las prioridades</option>
              <option value="ALTA">🔴 Alta</option>
              <option value="MEDIA">🟡 Media</option>
              <option value="BAJA">🟢 Baja</option>
            </select>
          </div>
        </div>

        {/* ── LISTA DE REPORTES ── */}
        {filteredReports.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm p-12 text-center">
            <FileText className="mx-auto text-gray-200 mb-3" size={48} />
            <p className="font-semibold text-gray-700 mb-1">No hay reportes</p>
            <p className="text-sm text-gray-400">Los reportes aparecerán aquí</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredReports.map((report) => {
              const priority  = getPriorityConfig(report.priority);
              const status    = getStatusConfig(report.status);
              const StatusIcon = status.icon;
              const isExpanded = expandedReport === report.id;

              return (
                <div key={report.id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                  {/* Card header — siempre visible */}
                  <div className="p-4">
                    {/* Fila superior: nombre + badges */}
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-gray-900 text-sm sm:text-base truncate">
                          {report.product_name}
                        </h3>
                        <p className="text-xs text-gray-400 font-mono mt-0.5">{report.product_sku}</p>
                      </div>
                      <button
                        onClick={() => setExpandedReport(isExpanded ? null : report.id)}
                        className="p-1.5 text-gray-400 hover:bg-gray-100 rounded-lg flex-shrink-0"
                      >
                        {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                      </button>
                    </div>

                    {/* Badges */}
                    <div className="flex flex-wrap gap-2 mb-3">
                      <span className={`flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-bold ${status.bg} ${status.text}`}>
                        <StatusIcon size={11} />
                        <span>{status.label}</span>
                      </span>
                      <span className={`flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-bold ${priority.bg} ${priority.text}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${priority.dot}`} />
                        <span>{priority.label}</span>
                      </span>
                    </div>

                    {/* Métricas clave — grid 2 cols en mobile, 4 en desktop */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <div className="p-2.5 bg-red-50 rounded-lg text-center">
                        <p className="text-[10px] text-gray-500 mb-0.5">Stock actual</p>
                        <p className="text-lg font-bold text-red-600">{report.current_stock}</p>
                      </div>
                      <div className="p-2.5 bg-blue-50 rounded-lg text-center">
                        <p className="text-[10px] text-gray-500 mb-0.5">Solicitado</p>
                        <p className="text-lg font-bold text-blue-600">{report.needed_quantity}</p>
                      </div>
                      <div className="p-2.5 bg-gray-50 rounded-lg col-span-2 sm:col-span-1">
                        <p className="text-[10px] text-gray-500 mb-0.5">Reportado por</p>
                        <p className="text-xs font-semibold text-gray-900 truncate">{report.reporter_email}</p>
                      </div>
                      <div className="p-2.5 bg-purple-50 rounded-lg hidden sm:block">
                        <p className="text-[10px] text-gray-500 mb-0.5">Fecha</p>
                        <p className="text-xs font-semibold text-gray-900">
                          {new Date(report.created_at).toLocaleDateString('es-AR')}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Detalle expandido */}
                  {isExpanded && (
                    <div className="px-4 pb-4 border-t border-gray-100 pt-3 space-y-3">
                      <div className="flex items-center justify-between text-xs text-gray-500">
                        <span>Fecha: {new Date(report.created_at).toLocaleDateString('es-AR')}</span>
                        {report.reviewed_at && (
                          <span>Revisado: {new Date(report.reviewed_at).toLocaleDateString('es-AR')}</span>
                        )}
                      </div>
                      {report.notes && (
                        <div className="p-3 bg-yellow-50 rounded-lg">
                          <p className="text-xs font-semibold text-yellow-800 mb-1">Notas de Factory:</p>
                          <p className="text-xs text-gray-700">{report.notes}</p>
                        </div>
                      )}
                      {report.admin_notes && (
                        <div className="p-3 bg-blue-50 rounded-lg">
                          <p className="text-xs font-semibold text-blue-800 mb-1">Notas de Admin:</p>
                          <p className="text-xs text-gray-700">{report.admin_notes}</p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Footer acciones */}
                  <div className="px-4 pb-4 flex flex-wrap gap-2">
                    {report.status === 'PENDIENTE' && (
                      <button
                        onClick={() => { setSelectedReport(report); setReviewData({ status: 'LEIDO', admin_notes: '' }); setShowReviewModal(true); }}
                        className="flex-1 sm:flex-none px-4 py-2 bg-yellow-100 hover:bg-yellow-200 text-yellow-800 rounded-lg text-xs font-bold transition-colors"
                      >
                        📋 Revisar
                      </button>
                    )}
                    {report.status === 'LEIDO' && (
                      <button
                        onClick={() => { setSelectedReport(report); setReviewData({ status: 'RESUELTO', admin_notes: report.admin_notes || '' }); setShowReviewModal(true); }}
                        className="flex-1 sm:flex-none px-4 py-2 bg-green-100 hover:bg-green-200 text-green-800 rounded-lg text-xs font-bold transition-colors"
                      >
                        ✅ Resolver
                      </button>
                    )}
                    {(report.status === 'RESUELTO' || report.status === 'RECHAZADO') && (
                      <button
                        onClick={() => { setSelectedReport(report); setReviewData({ status: report.status, admin_notes: report.admin_notes || '' }); setShowReviewModal(true); }}
                        className="flex-1 sm:flex-none px-4 py-2 bg-blue-100 hover:bg-blue-200 text-blue-800 rounded-lg text-xs font-bold transition-colors"
                      >
                        👁️ Ver
                      </button>
                    )}
                    <button
                      onClick={() => window.location.href = '/admin/products'}
                      className="flex-1 sm:flex-none px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-xs font-bold transition-colors"
                    >
                      📦 Ver Stock
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── REVIEW MODAL ── */}
      {showReviewModal && selectedReport && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
          onClick={() => setShowReviewModal(false)}
        >
          <div
            className="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl shadow-2xl max-h-[90vh] overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Handle mobile */}
            <div className="flex justify-center pt-3 sm:hidden">
              <div className="w-10 h-1 bg-gray-300 rounded-full" />
            </div>

            {/* Header */}
            <div className="p-5 border-b bg-gradient-to-r from-green-500 to-blue-600 text-white flex-shrink-0">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-bold">
                    {selectedReport.status === 'PENDIENTE' ? 'Revisar Reporte' :
                     selectedReport.status === 'LEIDO' ? 'Resolver Reporte' : 'Detalles'}
                  </h3>
                  <p className="text-sm text-green-100 truncate">{selectedReport.product_name}</p>
                </div>
                <button onClick={() => setShowReviewModal(false)} className="p-1.5 hover:bg-white/20 rounded-lg">
                  <XIcon size={20} />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="overflow-y-auto flex-1 p-5 space-y-4">
              {/* Info resumida */}
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="p-3 bg-red-50 rounded-xl">
                  <p className="text-xs text-gray-500 mb-1">Stock Actual</p>
                  <p className="text-2xl font-bold text-red-600">{selectedReport.current_stock}</p>
                </div>
                <div className="p-3 bg-blue-50 rounded-xl">
                  <p className="text-xs text-gray-500 mb-1">Solicitado</p>
                  <p className="text-2xl font-bold text-blue-600">{selectedReport.needed_quantity}</p>
                </div>
              </div>

              {selectedReport.notes && (
                <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-xl">
                  <p className="text-xs font-bold text-yellow-800 mb-1">Notas de Factory:</p>
                  <p className="text-sm text-gray-700">{selectedReport.notes}</p>
                </div>
              )}

              {selectedReport.status !== 'RESUELTO' && selectedReport.status !== 'RECHAZADO' && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Cambiar Estado</label>
                  <select
                    value={reviewData.status}
                    onChange={(e) => setReviewData({ ...reviewData, status: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-green-500 font-medium"
                  >
                    {selectedReport.status === 'PENDIENTE' && (
                      <>
                        <option value="LEIDO">👁️ Marcar como Leído</option>
                        <option value="RESUELTO">✅ Marcar como Resuelto</option>
                        <option value="RECHAZADO">❌ Rechazar</option>
                      </>
                    )}
                    {selectedReport.status === 'LEIDO' && (
                      <>
                        <option value="LEIDO">👁️ Mantener como Leído</option>
                        <option value="RESUELTO">✅ Marcar como Resuelto</option>
                        <option value="RECHAZADO">❌ Rechazar</option>
                      </>
                    )}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Notas de Admin</label>
                <textarea
                  value={reviewData.admin_notes}
                  onChange={(e) => setReviewData({ ...reviewData, admin_notes: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
                  rows="3"
                  placeholder="Agrega comentarios o acciones tomadas..."
                  disabled={selectedReport.status === 'RESUELTO' || selectedReport.status === 'RECHAZADO'}
                />
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 border-t flex gap-3 flex-shrink-0">
              <button
                onClick={() => setShowReviewModal(false)}
                className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold text-sm"
              >
                {selectedReport.status === 'RESUELTO' || selectedReport.status === 'RECHAZADO' ? 'Cerrar' : 'Cancelar'}
              </button>
              {selectedReport.status !== 'RESUELTO' && selectedReport.status !== 'RECHAZADO' && (
                <button
                  onClick={handleReview}
                  className="flex-1 py-3 bg-gradient-to-r from-green-500 to-blue-600 text-white rounded-xl font-semibold text-sm shadow-lg"
                >
                  Guardar Cambios
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminStockReports;