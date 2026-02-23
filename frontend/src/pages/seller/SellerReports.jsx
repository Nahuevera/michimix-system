import { useState, useEffect } from 'react';
import {
  FileText, Download, Calendar, User, Filter, TrendingUp,
  ShoppingCart, DollarSign, Package, X, CheckCircle,
  AlertCircle, FileSpreadsheet
} from 'lucide-react';
import { orderService } from '../../services/api';
import { logger } from '../../utils/logger';
import * as XLSX from 'xlsx';

const SellerReports = () => {
  const [loading, setLoading]   = useState(false);
  const [orders, setOrders]     = useState([]);
  const [customers, setCustomers] = useState([]);
  const [toast, setToast]       = useState(null);

  const [reportType, setReportType]         = useState('orders');
  const [dateRange, setDateRange]           = useState({ start: '', end: '' });
  const [selectedCustomer, setSelectedCustomer] = useState('all');
  const [selectedStatus, setSelectedStatus]     = useState('all');
  const [stats, setStats] = useState({ totalOrders: 0, totalRevenue: 0, totalCustomers: 0, avgOrderValue: 0 });

  useEffect(() => { loadInitialData(); }, []);
  useEffect(() => { calculateStats(); }, [orders, dateRange, selectedCustomer, selectedStatus]);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      const [od, cd] = await Promise.all([
        orderService.getOrders({ page: 1, limit: 10000 }),
        orderService.getCustomers({ page: 1, limit: 10000 })
      ]);
      setOrders(od.orders || []);
      setCustomers(cd.customers || []);
    } catch (error) {
      logger.error('Error loading data:', error);
      showToast('Error al cargar datos', 'error');
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = () => {
    const fo = getFilteredOrders();
    const rev = fo.reduce((s, o) => s + parseFloat(o.total || 0), 0);
    setStats({
      totalOrders:    fo.length,
      totalRevenue:   rev,
      totalCustomers: new Set(fo.map(o => o.customer_id)).size,
      avgOrderValue:  fo.length > 0 ? rev / fo.length : 0,
    });
  };

  const getFilteredOrders = () => orders.filter(order => {
    if (dateRange.start && new Date(order.created_at) < new Date(dateRange.start)) return false;
    if (dateRange.end) {
      const end = new Date(dateRange.end); end.setHours(23,59,59,999);
      if (new Date(order.created_at) > end) return false;
    }
    if (selectedCustomer !== 'all' && order.customer_id !== parseInt(selectedCustomer)) return false;
    if (selectedStatus !== 'all' && order.status !== selectedStatus) return false;
    return true;
  });

  const getFilteredCustomers = () => {
    let c = [...customers];
    if (dateRange.start || dateRange.end) {
      const ids = new Set(getFilteredOrders().map(o => o.customer_id));
      c = c.filter(x => ids.has(x.id));
    }
    return c;
  };

  const handleDownloadOrdersReport = () => {
    const fo = getFilteredOrders();
    if (!fo.length) { showToast('Sin datos para exportar', 'error'); return; }
    const reportData = fo.map(o => ({
      'N° Orden': o.order_number, 'Cliente': o.customer_name, 'Email': o.customer_email || '-',
      'Teléfono': o.customer_phone || '-', 'Estado': o.status,
      'Subtotal': parseFloat(o.subtotal||0).toFixed(2), 'IVA': parseFloat(o.tax||0).toFixed(2),
      'Descuento': parseFloat(o.discount||0).toFixed(2), 'Total': parseFloat(o.total||0).toFixed(2),
      'Fecha': new Date(o.created_at).toLocaleDateString('es-AR'),
      'Dirección': o.shipping_address || '-', 'Notas': o.notes || '-'
    }));
    const summaryData = [
      { 'Métrica': 'Total Órdenes',           'Valor': stats.totalOrders },
      { 'Métrica': 'Clientes Únicos',          'Valor': stats.totalCustomers },
      { 'Métrica': 'Valor Promedio por Orden', 'Valor': `$${stats.avgOrderValue.toFixed(2)}` },
      { 'Métrica': 'Fecha de Reporte',         'Valor': new Date().toLocaleString('es-AR') },
      ...(dateRange.start || dateRange.end ? [{ 'Métrica': 'Rango', 'Valor': `${dateRange.start||'Inicio'} - ${dateRange.end||'Hoy'}` }] : [])
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summaryData), 'Resumen');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(reportData),  'Órdenes');
    XLSX.writeFile(wb, `Reporte_Ordenes_${dateRange.start||'Todas'}_${dateRange.end||new Date().toISOString().split('T')[0]}.xlsx`);
    showToast('Reporte de órdenes descargado', 'success');
  };

  const handleDownloadCustomersReport = () => {
    const fc = getFilteredCustomers();
    if (!fc.length) { showToast('Sin datos para exportar', 'error'); return; }
    const fo = getFilteredOrders();
    const obyCust = {}, revByCust = {};
    fo.forEach(o => {
      obyCust[o.customer_id]   = (obyCust[o.customer_id]   || 0) + 1;
      revByCust[o.customer_id] = (revByCust[o.customer_id] || 0) + parseFloat(o.total || 0);
    });
    const reportData = fc.map(c => ({
      'Nombre': c.name, 'Email': c.email||'-', 'Teléfono': c.phone||'-',
      'Ciudad': c.city||'-', 'Provincia': c.province||'-', 'C.P.': c.postal_code||'-',
      'Dirección': c.address||'-', 'Órdenes Totales': c.total_orders||0,
      'Órdenes en Rango': obyCust[c.id]||0,
      'Ingresos en Rango': `$${(revByCust[c.id]||0).toFixed(2)}`,
      'Fecha Registro': new Date(c.created_at).toLocaleDateString('es-AR'),
      'Notas': c.notes||'-'
    }));
    const summaryData = [
      { 'Métrica': 'Total Clientes',     'Valor': fc.length },
      { 'Métrica': 'Con Órdenes',        'Valor': Object.keys(obyCust).length },
      { 'Métrica': 'Ingresos en Rango',  'Valor': `$${stats.totalRevenue.toFixed(2)}` },
      { 'Métrica': 'Fecha de Reporte',   'Valor': new Date().toLocaleString('es-AR') },
      ...(dateRange.start || dateRange.end ? [{ 'Métrica': 'Rango', 'Valor': `${dateRange.start||'Inicio'} - ${dateRange.end||'Hoy'}` }] : [])
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summaryData), 'Resumen');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(reportData),  'Clientes');
    XLSX.writeFile(wb, `Reporte_Clientes_${dateRange.start||'Todos'}_${dateRange.end||new Date().toISOString().split('T')[0]}.xlsx`);
    showToast('Reporte de clientes descargado', 'success');
  };

  const handleClearFilters = () => { setDateRange({ start:'', end:'' }); setSelectedCustomer('all'); setSelectedStatus('all'); };
  const showToast = (message, type = 'success') => { setToast({ message, type }); setTimeout(() => setToast(null), 3000); };
  const hasFilters = dateRange.start || dateRange.end || selectedCustomer !== 'all' || selectedStatus !== 'all';

  const StatCard = ({ icon: Icon, label, value, grad }) => (
    <div className="relative overflow-hidden rounded-2xl bg-white shadow-sm border border-gray-100 hover:shadow-md transition-all">
      <div className={`absolute inset-0 bg-gradient-to-br ${grad} opacity-[0.045]`} />
      <div className="relative p-4 sm:p-5">
        <div className={`p-2.5 rounded-xl bg-gradient-to-br ${grad} shadow-md inline-flex mb-3`}>
          <Icon size={19} className="text-white" />
        </div>
        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">{label}</p>
        <p className="text-2xl sm:text-3xl font-bold text-gray-900 leading-none">{value}</p>
      </div>
      <div className={`h-0.5 bg-gradient-to-r ${grad}`} />
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-violet-50/30 to-gray-50">
      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-4 left-4 right-4 sm:left-auto sm:bottom-6 sm:right-6 sm:w-auto z-50 flex items-center gap-3 px-5 py-3.5 rounded-xl shadow-2xl text-white text-sm font-medium ${
          toast.type === 'success' ? 'bg-gradient-to-r from-emerald-500 to-emerald-600' : 'bg-gradient-to-r from-red-500 to-red-600'
        }`}>
          {toast.type === 'success' ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
          <span className="flex-1">{toast.message}</span>
          <button onClick={() => setToast(null)} className="p-1 hover:bg-white/20 rounded-lg"><X size={16} /></button>
        </div>
      )}

      <div className="px-4 sm:px-6 lg:px-8 py-5 sm:py-7 max-w-7xl mx-auto">

        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 bg-gradient-to-br from-violet-500 to-violet-600 rounded-xl shadow-lg">
            <FileText className="text-white" size={20} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Reportes</h1>
            <p className="text-xs text-gray-400">Exportá datos de órdenes y clientes</p>
          </div>
        </div>

        {/* Stats — 2 cols mobile, 4 desktop */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
          <StatCard icon={ShoppingCart} label="Total Órdenes"      value={stats.totalOrders}                                                       grad="from-blue-500 to-blue-600"   />
          <StatCard icon={DollarSign}   label="Ingresos"           value={`$${stats.totalRevenue.toLocaleString('es-AR')}`}                         grad="from-emerald-500 to-emerald-600" />
          <StatCard icon={User}         label="Clientes Únicos"    value={stats.totalCustomers}                                                     grad="from-orange-500 to-orange-600"  />
          <StatCard icon={TrendingUp}   label="Promedio / Orden"   value={`$${stats.avgOrderValue.toLocaleString('es-AR', {maximumFractionDigits:0})}`} grad="from-violet-500 to-violet-600"  />
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Filter size={17} className="text-violet-500" />
              <p className="font-bold text-gray-900">Filtros</p>
            </div>
            {hasFilters && (
              <button onClick={handleClearFilters}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded-lg text-xs font-semibold text-gray-600 transition-all">
                <X size={13} />Limpiar
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* Tipo */}
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Tipo</label>
              <select value={reportType} onChange={e => setReportType(e.target.value)}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-violet-400 text-sm font-medium transition-all">
                <option value="orders">📊 Órdenes</option>
                <option value="customers">👥 Clientes</option>
              </select>
            </div>

            {/* Fecha inicio */}
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Desde</label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                <input type="date" value={dateRange.start} onChange={e => setDateRange({...dateRange, start: e.target.value})}
                  className="w-full pl-10 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-violet-400 text-sm transition-all" />
              </div>
            </div>

            {/* Fecha fin */}
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Hasta</label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                <input type="date" value={dateRange.end} onChange={e => setDateRange({...dateRange, end: e.target.value})}
                  className="w-full pl-10 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-violet-400 text-sm transition-all" />
              </div>
            </div>

            {/* Cliente (solo orders) */}
            {reportType === 'orders' && (
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Cliente</label>
                <select value={selectedCustomer} onChange={e => setSelectedCustomer(e.target.value)}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-violet-400 text-sm font-medium transition-all">
                  <option value="all">Todos</option>
                  {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
            )}

            {/* Estado (solo orders) */}
            {reportType === 'orders' && (
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Estado</label>
                <select value={selectedStatus} onChange={e => setSelectedStatus(e.target.value)}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-violet-400 text-sm font-medium transition-all">
                  <option value="all">Todos</option>
                  {['PENDIENTE','APROBADO','RECHAZADO','PRODUCCION','ENTREGADO'].map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            )}
          </div>
        </div>

        {/* Download Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          {/* Órdenes */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 sm:p-6 hover:shadow-md transition-all">
            <div className="flex items-center gap-4 mb-5">
              <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-md">
                <ShoppingCart className="text-white" size={24} />
              </div>
              <div>
                <h3 className="font-bold text-gray-900">Reporte de Órdenes</h3>
                <p className="text-xs text-gray-400 mt-0.5">{getFilteredOrders().length} órdenes en rango</p>
              </div>
            </div>

            <div className="space-y-2 mb-5">
              <div className="flex justify-between items-center p-3 bg-blue-50 rounded-xl">
                <span className="text-xs font-semibold text-gray-600">Total Órdenes</span>
                <span className="font-bold text-blue-600">{getFilteredOrders().length}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-emerald-50 rounded-xl">
                <span className="text-xs font-semibold text-gray-600">Ingresos</span>
                <span className="font-bold text-emerald-600">${stats.totalRevenue.toLocaleString('es-AR')}</span>
              </div>
            </div>

            <button onClick={handleDownloadOrdersReport}
              disabled={loading || getFilteredOrders().length === 0}
              className="w-full flex items-center justify-center gap-2.5 py-3.5 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white rounded-xl font-bold text-sm shadow-lg disabled:opacity-50 transition-all active:scale-95">
              <FileSpreadsheet size={19} />
              <span>Descargar Excel</span>
              <Download size={16} />
            </button>
          </div>

          {/* Clientes */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 sm:p-6 hover:shadow-md transition-all">
            <div className="flex items-center gap-4 mb-5">
              <div className="p-3 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl shadow-md">
                <User className="text-white" size={24} />
              </div>
              <div>
                <h3 className="font-bold text-gray-900">Reporte de Clientes</h3>
                <p className="text-xs text-gray-400 mt-0.5">{getFilteredCustomers().length} clientes en rango</p>
              </div>
            </div>

            <div className="space-y-2 mb-5">
              <div className="flex justify-between items-center p-3 bg-orange-50 rounded-xl">
                <span className="text-xs font-semibold text-gray-600">Total Clientes</span>
                <span className="font-bold text-orange-600">{getFilteredCustomers().length}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-violet-50 rounded-xl">
                <span className="text-xs font-semibold text-gray-600">Con Órdenes</span>
                <span className="font-bold text-violet-600">{stats.totalCustomers}</span>
              </div>
            </div>

            <button onClick={handleDownloadCustomersReport}
              disabled={loading || getFilteredCustomers().length === 0}
              className="w-full flex items-center justify-center gap-2.5 py-3.5 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white rounded-xl font-bold text-sm shadow-lg disabled:opacity-50 transition-all active:scale-95">
              <FileSpreadsheet size={19} />
              <span>Descargar Excel</span>
              <Download size={16} />
            </button>
          </div>
        </div>

        {/* Info */}
        <div className="bg-gradient-to-br from-blue-50 to-violet-50 rounded-2xl p-5 border border-blue-100">
          <div className="flex items-start gap-3">
            <Package className="text-blue-500 flex-shrink-0 mt-0.5" size={18} />
            <div>
              <p className="text-xs font-bold text-gray-700 mb-1.5">Sobre los reportes</p>
              <ul className="text-xs text-gray-500 space-y-1">
                <li>• Se generan en formato Excel (.xlsx) con hoja de resumen + datos</li>
                <li>• Los filtros aplicados se reflejan en el nombre del archivo</li>
                <li>• Sin filtros de fecha, incluye todos los registros disponibles</li>
              </ul>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default SellerReports;