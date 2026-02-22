import { useState, useEffect } from 'react';
import {
  AlertTriangle,
  Send,
  FileText,
  Package,
  CheckCircle,
  X,
  Search,
  Eye,
  Clock,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { inventoryService } from '../../services/api';

const FactoryReports = () => {
  const [products, setProducts] = useState([]);
  const [myReports, setMyReports] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showReportModal, setShowReportModal] = useState(false);
  const [showMyReports, setShowMyReports] = useState(true);
  const [toast, setToast] = useState(null);
  const [expandedReport, setExpandedReport] = useState(null);
  const [reportData, setReportData] = useState({
    product_id: '',
    product_name: '',
    current_stock: 0,
    needed_quantity: '',
    priority: 'MEDIA',
    notes: ''
  });

  useEffect(() => {
    loadProducts();
    loadMyReports();
  }, []);

  const loadProducts = async () => {
    try {
      const data = await inventoryService.getProducts({ page: 1, limit: 1000 });
      setProducts(data.products || []);
    } catch (error) {
      console.error('Error loading products:', error);
    }
  };

  const loadMyReports = async () => {
    try {
      const data = await inventoryService.getStockReports({ page: 1, limit: 100 });
      setMyReports(data.reports || []);
    } catch (error) {
      console.error('Error loading reports:', error);
    }
  };

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleSelectProduct = (product) => {
    setReportData({
      product_id: product.id,
      product_name: product.name,
      current_stock: product.stock,
      needed_quantity: '',
      priority: product.stock === 0 ? 'ALTA' : 'MEDIA',
      notes: ''
    });
  };

  const handleSubmitReport = async (e) => {
    e.preventDefault();
    
    if (!reportData.product_id) {
      showToast('Selecciona un producto', 'error');
      return;
    }

    if (!reportData.needed_quantity || reportData.needed_quantity <= 0) {
      showToast('Indica la cantidad necesaria', 'error');
      return;
    }

    try {
      setLoading(true);

      await inventoryService.createStockReport({
        product_id: reportData.product_id,
        needed_quantity: parseInt(reportData.needed_quantity),
        priority: reportData.priority,
        notes: reportData.notes
      });

      showToast('Reporte enviado exitosamente a Administración', 'success');
      setShowReportModal(false);
      setReportData({
        product_id: '',
        product_name: '',
        current_stock: 0,
        needed_quantity: '',
        priority: 'MEDIA',
        notes: ''
      });
      
      loadMyReports(); // Recargar lista de reportes
    } catch (error) {
      console.error('Error sending report:', error);
      showToast(error.response?.data?.error || 'Error al enviar reporte', 'error');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      PENDIENTE: { bg: 'bg-yellow-100', text: 'text-yellow-700', label: 'Pendiente' },
      LEIDO: { bg: 'bg-blue-100', text: 'text-blue-700', label: 'Leído' },
      RESUELTO: { bg: 'bg-green-100', text: 'text-green-700', label: 'Resuelto' },
      RECHAZADO: { bg: 'bg-red-100', text: 'text-red-700', label: 'Rechazado' }
    };
    return badges[status] || badges.PENDIENTE;
  };

  const getPriorityBadge = (priority) => {
    const badges = {
      ALTA: { bg: 'bg-red-100', text: 'text-red-700', icon: '🔴' },
      MEDIA: { bg: 'bg-yellow-100', text: 'text-yellow-700', icon: '🟡' },
      BAJA: { bg: 'bg-green-100', text: 'text-green-700', icon: '🟢' }
    };
    return badges[priority] || badges.MEDIA;
  };

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.sku.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const criticalProducts = products.filter(p => p.stock <= p.min_stock);

  return (
    <div className="space-y-6">
      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-6 right-6 ${
          toast.type === 'success' 
            ? 'bg-gradient-to-r from-green-500 to-green-600' 
            : 'bg-gradient-to-r from-red-500 to-red-600'
        } text-white px-6 py-4 rounded-xl shadow-2xl flex items-center space-x-3 z-50 animate-slide-in`}>
          {toast.type === 'success' ? <CheckCircle size={24} /> : <AlertTriangle size={24} />}
          <span className="font-medium">{toast.message}</span>
          <button onClick={() => setToast(null)} className="p-1 hover:bg-white/20 rounded-lg">
            <X size={20} />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="bg-gradient-to-r from-orange-600 to-red-600 rounded-2xl shadow-xl p-8 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">Reportes de Faltantes 📋</h1>
            <p className="text-orange-100">
              {criticalProducts.length} producto{criticalProducts.length !== 1 ? 's' : ''} con stock crítico
            </p>
          </div>
          <button
            onClick={() => setShowReportModal(true)}
            className="px-6 py-3 bg-white text-orange-600 rounded-xl font-bold shadow-lg hover:shadow-xl transition-all transform hover:scale-105 flex items-center space-x-2"
          >
            <Send size={20} />
            <span>Nuevo Reporte</span>
          </button>
        </div>
      </div>

      {/* Mis Reportes */}
      <div className="bg-white rounded-xl shadow-lg">
        <button
          onClick={() => setShowMyReports(!showMyReports)}
          className="w-full p-6 flex items-center justify-between hover:bg-gray-50 transition-colors"
        >
          <h2 className="text-xl font-bold text-gray-900 flex items-center">
            <FileText className="text-blue-600 mr-2" size={24} />
            Mis Reportes ({myReports.length})
          </h2>
          {showMyReports ? <ChevronUp size={24} /> : <ChevronDown size={24} />}
        </button>

        {showMyReports && (
          <div className="p-6 pt-0">
            {myReports.length === 0 ? (
              <div className="text-center py-12 text-gray-400">
                <FileText size={48} className="mx-auto mb-3 opacity-30" />
                <p>No has creado reportes aún</p>
              </div>
            ) : (
              <div className="space-y-3">
                {myReports.map((report) => {
                  const statusBadge = getStatusBadge(report.status);
                  const priorityBadge = getPriorityBadge(report.priority);
                  const isExpanded = expandedReport === report.id;

                  return (
                    <div key={report.id} className="border-2 border-gray-200 rounded-xl overflow-hidden hover:border-blue-300 transition-colors">
                      <div className="p-4 bg-gray-50">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-3 mb-2">
                              <h3 className="font-bold text-gray-900">{report.product_name}</h3>
                              <span className={`px-3 py-1 rounded-full text-xs font-bold ${statusBadge.bg} ${statusBadge.text}`}>
                                {statusBadge.label}
                              </span>
                              <span className={`px-3 py-1 rounded-full text-xs font-bold ${priorityBadge.bg} ${priorityBadge.text}`}>
                                {priorityBadge.icon} {report.priority}
                              </span>
                            </div>
                            
                            <div className="grid grid-cols-3 gap-4 text-sm">
                              <div>
                                <p className="text-gray-600">Stock Actual</p>
                                <p className="font-bold text-red-600">{report.current_stock}</p>
                              </div>
                              <div>
                                <p className="text-gray-600">Cantidad Solicitada</p>
                                <p className="font-bold text-blue-600">{report.needed_quantity}</p>
                              </div>
                              <div>
                                <p className="text-gray-600">Fecha</p>
                                <p className="font-semibold text-gray-900">
                                  {new Date(report.created_at).toLocaleDateString('es-AR')}
                                </p>
                              </div>
                            </div>
                          </div>

                          <button
                            onClick={() => setExpandedReport(isExpanded ? null : report.id)}
                            className="p-2 hover:bg-gray-200 rounded-lg transition-colors"
                          >
                            <Eye size={20} className="text-gray-600" />
                          </button>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="p-4 border-t bg-white">
                          <div className="space-y-3">
                            {report.notes && (
                              <div>
                                <p className="text-sm font-semibold text-gray-700 mb-1">Mis Notas:</p>
                                <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">{report.notes}</p>
                              </div>
                            )}

                            {report.admin_notes && (
                              <div>
                                <p className="text-sm font-semibold text-blue-700 mb-1">Respuesta Admin:</p>
                                <p className="text-sm text-gray-600 bg-blue-50 p-3 rounded-lg border border-blue-200">{report.admin_notes}</p>
                              </div>
                            )}

                            {report.reviewed_at && (
                              <div className="flex items-center text-sm text-gray-500">
                                <Clock size={14} className="mr-1" />
                                Revisado: {new Date(report.reviewed_at).toLocaleString('es-AR')}
                              </div>
                            )}
                          </div>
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

      {/* Critical Products */}
      {criticalProducts.length > 0 && (
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
            <AlertTriangle className="text-orange-600 mr-2" size={24} />
            Productos que Requieren Atención
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {criticalProducts.map((product) => (
              <div key={product.id} className="border-2 border-orange-200 rounded-xl p-4 hover:shadow-lg transition-shadow">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <p className="font-semibold text-gray-900">{product.name}</p>
                    <p className="text-xs text-gray-500 font-mono">{product.sku}</p>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-bold ${
                    product.stock === 0 
                      ? 'bg-red-100 text-red-700'
                      : 'bg-yellow-100 text-yellow-700'
                  }`}>
                    {product.stock === 0 ? 'Sin Stock' : 'Stock Bajo'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm mb-3">
                  <span className="text-gray-600">Stock:</span>
                  <span className={`font-bold ${
                    product.stock === 0 ? 'text-red-600' : 'text-yellow-600'
                  }`}>
                    {product.stock} / {product.min_stock} mín
                  </span>
                </div>
                <button
                  onClick={() => {
                    handleSelectProduct(product);
                    setShowReportModal(true);
                  }}
                  className="w-full px-4 py-2 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-lg font-medium hover:from-orange-600 hover:to-orange-700 transition-all"
                >
                  Reportar Faltante
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Info Box */}
      <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl p-6 border-2 border-blue-200">
        <div className="flex items-start space-x-3">
          <FileText className="text-blue-600 flex-shrink-0 mt-1" size={24} />
          <div>
            <h3 className="font-bold text-gray-900 mb-2">¿Cómo funciona el sistema de reportes?</h3>
            <ul className="text-sm text-gray-700 space-y-1">
              <li>• Identifica productos con stock bajo o agotado</li>
              <li>• Crea un reporte detallando la cantidad necesaria</li>
              <li>• Asigna prioridad según la urgencia (Alta, Media, Baja)</li>
              <li>• Administración recibe notificación inmediata</li>
              <li>• Puedes ver el estado de tus reportes en "Mis Reportes"</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Report Modal */}
      {showReportModal && (
        <div 
          className="fixed inset-0 flex items-center justify-center p-4 z-[9998]"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.4)' }}
          onClick={() => setShowReportModal(false)}
        >
          <div 
            className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl z-[9999]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 border-b bg-gradient-to-r from-orange-500 to-red-600 text-white rounded-t-2xl">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-2xl font-bold flex items-center mb-2">
                    <Send className="mr-2" size={28} />
                    Nuevo Reporte de Faltante
                  </h3>
                  <p className="text-sm text-orange-100">Notifica a Administración sobre productos faltantes</p>
                </div>
                <button onClick={() => setShowReportModal(false)} className="p-2 hover:bg-white/20 rounded-lg">
                  <X size={24} />
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmitReport} className="p-6">
              <div className="space-y-4">
                {/* Product Selection */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Producto <span className="text-red-500">*</span>
                  </label>
                  
                  {reportData.product_id ? (
                    <div className="p-4 bg-blue-50 border-2 border-blue-200 rounded-xl flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-gray-900">{reportData.product_name}</p>
                        <p className="text-sm text-gray-600">Stock actual: <span className="font-bold text-red-600">{reportData.current_stock}</span></p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setReportData({ ...reportData, product_id: '', product_name: '', current_stock: 0 })}
                        className="p-2 hover:bg-blue-100 rounded-lg"
                      >
                        <X size={20} className="text-blue-600" />
                      </button>
                    </div>
                  ) : (
                    <div>
                      <div className="relative mb-3">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                        <input
                          type="text"
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          placeholder="Buscar producto..."
                          className="w-full pl-10 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                        />
                      </div>
                      <div className="max-h-60 overflow-y-auto border-2 border-gray-200 rounded-xl">
                        {filteredProducts.slice(0, 10).map((product) => (
                          <button
                            key={product.id}
                            type="button"
                            onClick={() => handleSelectProduct(product)}
                            className="w-full p-3 text-left hover:bg-gray-50 border-b last:border-b-0"
                          >
                            <p className="font-semibold text-gray-900">{product.name}</p>
                            <div className="flex items-center justify-between text-sm mt-1">
                              <span className="text-gray-500">{product.sku}</span>
                              <span className={`font-bold ${
                                product.stock === 0 ? 'text-red-600' :
                                product.stock <= product.min_stock ? 'text-yellow-600' :
                                'text-green-600'
                              }`}>
                                Stock: {product.stock}
                              </span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Needed Quantity */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Cantidad Necesaria <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    value={reportData.needed_quantity}
                    onChange={(e) => setReportData({ ...reportData, needed_quantity: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                    placeholder="Ej: 100"
                    min="1"
                    required
                  />
                </div>

                {/* Priority */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Prioridad <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={reportData.priority}
                    onChange={(e) => setReportData({ ...reportData, priority: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 font-medium"
                  >
                    <option value="BAJA">🟢 Baja - Puede esperar</option>
                    <option value="MEDIA">🟡 Media - Necesario pronto</option>
                    <option value="ALTA">🔴 Alta - Urgente</option>
                  </select>
                </div>

                {/* Notes */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Notas Adicionales
                  </label>
                  <textarea
                    value={reportData.notes}
                    onChange={(e) => setReportData({ ...reportData, notes: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                    rows="4"
                    placeholder="Agrega información relevante sobre el faltante..."
                  />
                </div>
              </div>

              {/* Actions */}
              <div className="flex space-x-3 mt-6 pt-6 border-t">
                <button
                  type="button"
                  onClick={() => setShowReportModal(false)}
                  className="flex-1 px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={loading || !reportData.product_id}
                  className="flex-1 px-6 py-3 bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 text-white rounded-xl font-semibold shadow-lg disabled:opacity-50 flex items-center justify-center space-x-2"
                >
                  {loading ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                  ) : (
                    <>
                      <Send size={20} />
                      <span>Enviar Reporte</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default FactoryReports;