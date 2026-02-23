import { useState, useEffect } from 'react';
import {
  AlertTriangle, Send, FileText, Package, CheckCircle, X,
  Search, Eye, Clock, ChevronDown, ChevronUp
} from 'lucide-react';
import { inventoryService } from '../../services/api';
import { logger } from '../../utils/logger';

const FactoryReports = () => {
  const [products, setProducts]         = useState([]);
  const [myReports, setMyReports]       = useState([]);
  const [loading, setLoading]           = useState(false);
  const [searchTerm, setSearchTerm]     = useState('');
  const [showReportModal, setShowReportModal] = useState(false);
  const [showMyReports, setShowMyReports]     = useState(true);
  const [toast, setToast]               = useState(null);
  const [expandedReport, setExpandedReport]   = useState(null);
  const [reportData, setReportData] = useState({
    product_id: '', product_name: '', current_stock: 0,
    needed_quantity: '', priority: 'MEDIA', notes: ''
  });

  useEffect(() => { loadProducts(); loadMyReports(); }, []);

  const loadProducts = async () => {
    try {
      const data = await inventoryService.getProducts({ page: 1, limit: 1000 });
      setProducts(data.products || []);
    } catch (error) { logger.error('Error loading products:', error); }
  };

  const loadMyReports = async () => {
    try {
      const data = await inventoryService.getStockReports({ page: 1, limit: 100 });
      setMyReports(data.reports || []);
    } catch (error) { logger.error('Error loading reports:', error); }
  };

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleSelectProduct = (product) => {
    setReportData({
      product_id: product.id, product_name: product.name, current_stock: product.stock,
      needed_quantity: '', priority: product.stock === 0 ? 'ALTA' : 'MEDIA', notes: ''
    });
  };

  const handleSubmitReport = async (e) => {
    e.preventDefault();
    if (!reportData.product_id) { showToast('Seleccioná un producto', 'error'); return; }
    if (!reportData.needed_quantity || reportData.needed_quantity <= 0) { showToast('Indicá la cantidad necesaria', 'error'); return; }
    try {
      setLoading(true);
      await inventoryService.createStockReport({
        product_id: reportData.product_id,
        needed_quantity: parseInt(reportData.needed_quantity),
        priority: reportData.priority,
        notes: reportData.notes
      });
      showToast('Reporte enviado a Administración', 'success');
      setShowReportModal(false);
      setReportData({ product_id: '', product_name: '', current_stock: 0, needed_quantity: '', priority: 'MEDIA', notes: '' });
      loadMyReports();
    } catch (error) {
      logger.error('Error sending report:', error);
      showToast(error.response?.data?.error || 'Error al enviar reporte', 'error');
    } finally { setLoading(false); }
  };

  const getStatusBadge = (status) => ({
    PENDIENTE: { bg: 'bg-amber-50',   text: 'text-amber-700',   dot: 'bg-amber-400',   label: 'Pendiente' },
    LEIDO:     { bg: 'bg-blue-50',    text: 'text-blue-700',    dot: 'bg-blue-400',    label: 'Leído'     },
    RESUELTO:  { bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-400', label: 'Resuelto'  },
    RECHAZADO: { bg: 'bg-red-50',     text: 'text-red-600',     dot: 'bg-red-400',     label: 'Rechazado' },
  }[status] || { bg: 'bg-amber-50', text: 'text-amber-700', dot: 'bg-amber-400', label: 'Pendiente' });

  const getPriorityBadge = (priority) => ({
    ALTA:  { bg: 'bg-red-50',     text: 'text-red-600',     icon: '🔴' },
    MEDIA: { bg: 'bg-amber-50',   text: 'text-amber-700',   icon: '🟡' },
    BAJA:  { bg: 'bg-emerald-50', text: 'text-emerald-700', icon: '🟢' },
  }[priority] || { bg: 'bg-amber-50', text: 'text-amber-700', icon: '🟡' });

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.sku.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const criticalProducts = products.filter(p => p.stock <= p.min_stock);

  return (
    <div className="space-y-5 px-4 sm:px-0">
      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-4 left-4 right-4 sm:left-auto sm:bottom-6 sm:right-6 sm:w-auto z-50 flex items-center gap-3 px-5 py-3.5 rounded-xl shadow-2xl text-white text-sm font-medium ${
          toast.type === 'success' ? 'bg-gradient-to-r from-emerald-500 to-emerald-600' : 'bg-gradient-to-r from-red-500 to-red-600'
        }`}>
          {toast.type === 'success' ? <CheckCircle size={18} /> : <AlertTriangle size={18} />}
          <span className="flex-1">{toast.message}</span>
          <button onClick={() => setToast(null)} className="p-1 hover:bg-white/20 rounded-lg"><X size={16} /></button>
        </div>
      )}

      {/* Header */}
      <div className="bg-gradient-to-r from-orange-600 to-red-600 rounded-2xl shadow-xl p-6 sm:p-8 text-white">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold mb-1">Reportes de Faltantes 📋</h1>
            <p className="text-orange-100 text-sm sm:text-base">
              {criticalProducts.length} producto{criticalProducts.length !== 1 ? 's' : ''} con stock crítico
            </p>
          </div>
          <button onClick={() => setShowReportModal(true)}
            className="flex items-center justify-center gap-2 px-5 py-3 bg-white text-orange-600 rounded-xl font-bold shadow-lg hover:shadow-xl transition-all active:scale-95">
            <Send size={18} /><span>Nuevo Reporte</span>
          </button>
        </div>
      </div>

      {/* Mis Reportes */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <button onClick={() => setShowMyReports(!showMyReports)}
          className="w-full px-5 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors">
          <div className="flex items-center gap-2">
            <FileText size={18} className="text-blue-500" />
            <span className="font-bold text-gray-900">Mis Reportes</span>
            <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full text-xs font-bold">{myReports.length}</span>
          </div>
          {showMyReports ? <ChevronUp size={18} className="text-gray-400" /> : <ChevronDown size={18} className="text-gray-400" />}
        </button>

        {showMyReports && (
          <div className="px-5 pb-5">
            {myReports.length === 0 ? (
              <div className="text-center py-12 text-gray-300">
                <FileText size={44} className="mx-auto mb-2" />
                <p className="text-sm text-gray-400">No hay reportes aún</p>
              </div>
            ) : (
              <div className="space-y-2">
                {myReports.map(report => {
                  const sb = getStatusBadge(report.status);
                  const pb = getPriorityBadge(report.priority);
                  const isExp = expandedReport === report.id;
                  return (
                    <div key={report.id} className="border-2 border-gray-100 rounded-xl overflow-hidden hover:border-blue-200 transition-colors">
                      <div className="p-4 bg-gray-50">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 mb-2">
                              <h3 className="font-bold text-gray-900 text-sm truncate">{report.product_name}</h3>
                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${sb.bg} ${sb.text}`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${sb.dot}`} />{sb.label}
                              </span>
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${pb.bg} ${pb.text}`}>
                                {pb.icon} {report.priority}
                              </span>
                            </div>
                            <div className="grid grid-cols-3 gap-2 text-xs">
                              <div>
                                <p className="text-gray-400">Stock actual</p>
                                <p className="font-bold text-red-600">{report.current_stock}</p>
                              </div>
                              <div>
                                <p className="text-gray-400">Solicitado</p>
                                <p className="font-bold text-blue-600">{report.needed_quantity}</p>
                              </div>
                              <div>
                                <p className="text-gray-400">Fecha</p>
                                <p className="font-semibold text-gray-700">{new Date(report.created_at).toLocaleDateString('es-AR')}</p>
                              </div>
                            </div>
                          </div>
                          <button onClick={() => setExpandedReport(isExp ? null : report.id)}
                            className="p-2 hover:bg-gray-200 rounded-lg transition-colors flex-shrink-0">
                            <Eye size={16} className="text-gray-500" />
                          </button>
                        </div>
                      </div>
                      {isExp && (
                        <div className="p-4 border-t border-gray-100 bg-white space-y-3">
                          {report.notes && (
                            <div>
                              <p className="text-xs font-bold text-gray-500 uppercase mb-1">Mis Notas</p>
                              <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">{report.notes}</p>
                            </div>
                          )}
                          {report.admin_notes && (
                            <div>
                              <p className="text-xs font-bold text-blue-500 uppercase mb-1">Respuesta Admin</p>
                              <p className="text-sm text-gray-700 bg-blue-50 p-3 rounded-lg border border-blue-200">{report.admin_notes}</p>
                            </div>
                          )}
                          {report.reviewed_at && (
                            <div className="flex items-center gap-1.5 text-xs text-gray-400">
                              <Clock size={12} />
                              Revisado: {new Date(report.reviewed_at).toLocaleString('es-AR')}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Productos Críticos */}
      {criticalProducts.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle size={18} className="text-orange-500" />
            <h2 className="font-bold text-gray-900">Productos que Requieren Atención</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {criticalProducts.map(product => (
              <div key={product.id} className="border-2 border-orange-100 rounded-xl p-4 hover:shadow-md transition-all">
                <div className="flex items-start justify-between mb-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-gray-900 text-sm leading-tight truncate">{product.name}</p>
                    <p className="text-xs text-gray-400 font-mono mt-0.5">{product.sku}</p>
                  </div>
                  <span className={`ml-2 flex-shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    product.stock === 0 ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                  }`}>{product.stock === 0 ? 'Sin Stock' : 'Bajo'}</span>
                </div>
                <div className="flex justify-between text-xs mb-3">
                  <span className="text-gray-500">Stock:</span>
                  <span className={`font-bold ${product.stock === 0 ? 'text-red-600' : 'text-amber-600'}`}>
                    {product.stock} / {product.min_stock} mín
                  </span>
                </div>
                {/* Stock bar */}
                <div className="w-full bg-gray-200 rounded-full h-1.5 mb-3">
                  <div className={`h-1.5 rounded-full ${product.stock === 0 ? 'bg-red-400' : 'bg-amber-400'}`}
                    style={{ width: `${Math.min((product.stock / (product.min_stock * 2)) * 100, 100)}%` }} />
                </div>
                <button onClick={() => { handleSelectProduct(product); setShowReportModal(true); }}
                  className="w-full py-2 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white rounded-lg text-xs font-bold transition-all active:scale-95">
                  Reportar Faltante
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Info */}
      <div className="bg-gradient-to-br from-blue-50 to-violet-50 rounded-2xl p-5 border border-blue-100">
        <div className="flex items-start gap-3">
          <FileText size={18} className="text-blue-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-bold text-gray-700 mb-1.5">¿Cómo funciona el sistema de reportes?</p>
            <ul className="text-xs text-gray-500 space-y-1">
              <li>• Identificá productos con stock bajo o agotado</li>
              <li>• Creá un reporte con la cantidad necesaria y prioridad</li>
              <li>• Administración recibe notificación inmediata</li>
              <li>• Seguí el estado de tus reportes en esta sección</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Report Modal — bottom sheet mobile */}
      {showReportModal && (
        <div className="fixed inset-0 flex items-end sm:items-center justify-center p-0 sm:p-4 z-50"
          style={{ backgroundColor: 'rgba(0,0,0,0.45)' }} onClick={() => setShowReportModal(false)}>
          <div className="bg-white w-full sm:max-w-xl rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden max-h-[93vh] flex flex-col"
            onClick={e => e.stopPropagation()}>
            <div className="flex justify-center pt-3 sm:hidden flex-shrink-0"><div className="w-10 h-1 bg-gray-300 rounded-full" /></div>

            {/* Modal header */}
            <div className="px-6 py-5 bg-gradient-to-r from-orange-500 to-red-600 text-white flex items-start justify-between flex-shrink-0">
              <div>
                <h3 className="text-lg font-bold flex items-center gap-2"><Send size={20} />Nuevo Reporte</h3>
                <p className="text-orange-100 text-xs mt-0.5">Notificá a Administración sobre productos faltantes</p>
              </div>
              <button onClick={() => setShowReportModal(false)} className="p-1.5 hover:bg-white/20 rounded-lg"><X size={20} /></button>
            </div>

            <div className="overflow-y-auto flex-1">
              <form onSubmit={handleSubmitReport} className="p-5 space-y-4">
                {/* Selección de producto */}
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">
                    Producto <span className="text-red-500">*</span>
                  </label>
                  {reportData.product_id ? (
                    <div className="p-3.5 bg-blue-50 border-2 border-blue-200 rounded-xl flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-gray-900 text-sm">{reportData.product_name}</p>
                        <p className="text-xs text-gray-500 mt-0.5">Stock actual: <span className="font-bold text-red-600">{reportData.current_stock}</span></p>
                      </div>
                      <button type="button" onClick={() => setReportData({ ...reportData, product_id: '', product_name: '', current_stock: 0 })}
                        className="p-1.5 hover:bg-blue-100 rounded-lg"><X size={16} className="text-blue-600" /></button>
                    </div>
                  ) : (
                    <>
                      <div className="relative mb-2">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                        <input type="text" value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
                          placeholder="Buscar producto..." className="w-full pl-10 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-orange-400 text-sm" />
                      </div>
                      <div className="max-h-48 overflow-y-auto border-2 border-gray-200 rounded-xl">
                        {filteredProducts.slice(0, 10).map(product => (
                          <button key={product.id} type="button" onClick={() => handleSelectProduct(product)}
                            className="w-full p-3 text-left hover:bg-orange-50 border-b border-gray-100 last:border-0 transition-colors">
                            <p className="font-semibold text-gray-900 text-sm">{product.name}</p>
                            <div className="flex justify-between text-xs mt-0.5">
                              <span className="text-gray-400 font-mono">{product.sku}</span>
                              <span className={`font-bold ${product.stock === 0 ? 'text-red-600' : product.stock <= product.min_stock ? 'text-amber-600' : 'text-emerald-600'}`}>
                                Stock: {product.stock}
                              </span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>

                {/* Cantidad */}
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Cantidad Necesaria <span className="text-red-500">*</span></label>
                  <input type="number" value={reportData.needed_quantity}
                    onChange={e => setReportData({ ...reportData, needed_quantity: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-orange-400 text-sm"
                    placeholder="Ej: 100" min="1" required />
                </div>

                {/* Prioridad */}
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Prioridad <span className="text-red-500">*</span></label>
                  <select value={reportData.priority} onChange={e => setReportData({ ...reportData, priority: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-orange-400 text-sm font-medium">
                    <option value="BAJA">🟢 Baja — puede esperar</option>
                    <option value="MEDIA">🟡 Media — necesario pronto</option>
                    <option value="ALTA">🔴 Alta — urgente</option>
                  </select>
                </div>

                {/* Notas */}
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Notas adicionales</label>
                  <textarea value={reportData.notes} onChange={e => setReportData({ ...reportData, notes: e.target.value })}
                    rows={3} placeholder="Información adicional sobre el faltante..."
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-orange-400 text-sm resize-none" />
                </div>

                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setShowReportModal(false)}
                    className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold text-sm transition-all">Cancelar</button>
                  <button type="submit" disabled={loading || !reportData.product_id}
                    className="flex-1 py-3 bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 text-white rounded-xl font-bold text-sm shadow-lg disabled:opacity-50 flex items-center justify-center gap-2 transition-all">
                    {loading
                      ? <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                      : <><Send size={16} />Enviar</>}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FactoryReports;