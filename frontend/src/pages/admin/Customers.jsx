import { useState, useEffect } from 'react';
import {
  Plus, Search, Edit, Eye, Download, MapPin, Phone, Mail,
  User, ShoppingBag, TrendingUp, Users as UsersIcon, X,
  Calendar, FileText, ChevronLeft, ChevronRight, ChevronDown,
  ChevronRight as ChevronRightIcon, ArrowUpDown, ArrowUp, ArrowDown,
  CheckCircle, AlertCircle
} from 'lucide-react';
import { orderService } from '../../services/api';
import { logger } from '../../utils/logger';
import AddressAutocomplete from '../../components/AddressAutocomplete';
import * as XLSX from 'xlsx';

/* ─────────────────────────────────────────
   CARD DE CLIENTE (mobile)
───────────────────────────────────────── */
const CustomerCard = ({ customer, onView, onEdit, isExpanded, onToggle }) => (
  <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
    <div className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start space-x-3 flex-1 min-w-0">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-100 to-purple-200 flex items-center justify-center flex-shrink-0">
            <User size={18} className="text-indigo-600" />
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-gray-900 truncate">{customer.name}</p>
            {customer.email && (
              <p className="text-xs text-gray-500 truncate flex items-center space-x-1 mt-0.5">
                <Mail size={11} /><span>{customer.email}</span>
              </p>
            )}
            {customer.city && (
              <p className="text-xs text-gray-400 flex items-center space-x-1 mt-0.5">
                <MapPin size={11} /><span>{customer.city}{customer.province ? `, ${customer.province}` : ''}</span>
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-col items-end space-y-2 flex-shrink-0">
          <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
            (customer.total_orders || 0) > 0 ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
          }`}>
            {customer.total_orders || 0} órd.
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-50">
        <button
          onClick={onToggle}
          className="flex items-center space-x-1 text-xs text-gray-500 hover:text-gray-700"
        >
          {isExpanded ? <ChevronDown size={14} /> : <ChevronRightIcon size={14} />}
          <span>{isExpanded ? 'Menos' : 'Más info'}</span>
        </button>
        <div className="flex space-x-2">
          <button onClick={() => onView(customer)} className="p-2 bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-lg transition-colors">
            <Eye size={15} />
          </button>
          <button onClick={() => onEdit(customer)} className="p-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 rounded-lg transition-colors">
            <Edit size={15} />
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="mt-3 pt-3 border-t border-gray-100 space-y-2">
          {customer.phone && (
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <Phone size={14} className="text-gray-400 flex-shrink-0" />
              <span>{customer.phone}</span>
            </div>
          )}
          {customer.address && (
            <div className="flex items-start space-x-2 text-sm text-gray-600">
              <MapPin size={14} className="text-gray-400 flex-shrink-0 mt-0.5" />
              <span className="text-xs">{customer.address}</span>
            </div>
          )}
          {customer.postal_code && (
            <p className="text-xs text-gray-400">CP: {customer.postal_code}</p>
          )}
          {customer.notes && (
            <div className="p-2 bg-blue-50 rounded-lg">
              <p className="text-xs italic text-gray-600">"{customer.notes}"</p>
            </div>
          )}
          <p className="text-xs text-gray-400">
            Registrado: {new Date(customer.created_at).toLocaleDateString('es-AR')}
          </p>
        </div>
      )}
    </div>
  </div>
);

/* ─────────────────────────────────────────
   SORTABLE HEADER
───────────────────────────────────────── */
const SortableHeader = ({ column, label, sortConfig, onSort, className = '' }) => {
  const isSorted = sortConfig.key === column;
  return (
    <th
      className={`px-4 py-3 text-xs font-bold text-gray-600 uppercase cursor-pointer hover:bg-gray-100 transition-colors ${className}`}
      onClick={() => onSort(column)}
    >
      <div className="flex items-center space-x-1">
        <span>{label}</span>
        {isSorted
          ? (sortConfig.direction === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />)
          : <ArrowUpDown size={12} className="text-gray-300" />}
      </div>
    </th>
  );
};

/* ─────────────────────────────────────────
   COMPONENTE PRINCIPAL
───────────────────────────────────────── */
const Customers = () => {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, totalPages: 0 });
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState('create');
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [expandedRow, setExpandedRow] = useState(null);
  const [toast, setToast] = useState(null);
  const [sortConfig, setSortConfig] = useState({ key: 'created_at', direction: 'desc' });
  const [stats, setStats] = useState({ total: 0, withOrders: 0, newThisMonth: 0 });

  useEffect(() => { loadCustomers(); }, [pagination.page]);
  useEffect(() => {
    setPagination(prev => ({ ...prev, page: 1 }));
    if (!searchTerm) loadCustomers();
  }, [searchTerm]);

  const loadCustomers = async () => {
    try {
      setLoading(true);
      if (searchTerm) {
        const results = await orderService.searchCustomers(searchTerm);
        setCustomers(results);
        setPagination(prev => ({ ...prev, total: results.length, totalPages: 1 }));
      } else {
        const data = await orderService.getCustomers({ page: pagination.page, limit: pagination.limit });
        setCustomers(data.customers || []);
        setPagination(prev => ({ ...prev, total: data.pagination?.total || 0, totalPages: data.pagination?.totalPages || 0 }));
      }
      await loadStats();
    } catch (error) {
      logger.error('Error loading customers:', error);
      showToast('Error al cargar clientes', 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const allData = await orderService.getCustomers({ page: 1, limit: 1000 });
      const all = allData.customers || [];
      const now = new Date();
      const first = new Date(now.getFullYear(), now.getMonth(), 1);
      setStats({
        total: all.length,
        withOrders: all.filter(c => c.total_orders > 0).length,
        newThisMonth: all.filter(c => new Date(c.created_at) >= first).length,
      });
    } catch (error) {
      logger.error('Error loading customer stats:', error);
    }
  };

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleSort = (key) => {
    setSortConfig(prev => ({ key, direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc' }));
  };

  const handleExportExcel = () => {
    if (!customers.length) return;
    const wb = XLSX.utils.book_new();
    const exportData = customers.map((c, i) => ({
      '#': i + 1, 'Nombre': c.name || '', 'Email': c.email || '', 'Teléfono': c.phone || '',
      'Dirección': c.address || '', 'Ciudad': c.city || '', 'Provincia': c.province || '',
      'CP': c.postal_code || '', 'Órdenes': c.total_orders || 0,
      'Fecha': new Date(c.created_at).toLocaleDateString('es-AR')
    }));
    const ws = XLSX.utils.json_to_sheet(exportData);
    XLSX.utils.book_append_sheet(wb, ws, 'Clientes');
    XLSX.writeFile(wb, `clientes-${new Date().toISOString().split('T')[0]}.xlsx`);
    showToast('✅ Clientes exportados exitosamente', 'success');
  };

  const processedCustomers = [...customers].sort((a, b) => {
    let aV = a[sortConfig.key], bV = b[sortConfig.key];
    if (sortConfig.key === 'total_orders') { aV = parseInt(aV || 0); bV = parseInt(bV || 0); }
    else if (sortConfig.key === 'created_at') { aV = new Date(aV); bV = new Date(bV); }
    else { aV = (aV || '').toString().toLowerCase(); bV = (bV || '').toString().toLowerCase(); }
    return aV < bV ? (sortConfig.direction === 'asc' ? -1 : 1) : aV > bV ? (sortConfig.direction === 'asc' ? 1 : -1) : 0;
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-indigo-50/30 to-gray-50">
      {/* ── TOAST ── */}
      {toast && (
        <div className={`fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:w-auto z-50 ${
          toast.type === 'success' ? 'bg-green-600' : 'bg-red-600'
        } text-white px-4 py-3 rounded-xl shadow-2xl flex items-center space-x-3`}>
          {toast.type === 'success' ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
          <span className="text-sm font-medium flex-1">{toast.message}</span>
          <button onClick={() => setToast(null)}><X size={18} /></button>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-8">

        {/* ── HEADER ── */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-xl shadow-md">
              <UsersIcon className="text-white" size={20} />
            </div>
            <div>
              <h1 className="text-xl sm:text-3xl font-bold text-gray-900">Clientes</h1>
              <p className="text-xs sm:text-sm text-gray-500">{stats.total} clientes registrados</p>
            </div>
          </div>
          <button
            onClick={() => { setSelectedCustomer(null); setModalMode('create'); setShowModal(true); }}
            className="flex items-center space-x-2 px-4 py-2.5 bg-gradient-to-r from-indigo-500 to-indigo-600 text-white rounded-xl font-medium shadow-md text-sm hover:from-indigo-600 hover:to-indigo-700 transition-all"
          >
            <Plus size={18} />
            <span className="hidden sm:inline">Nuevo Cliente</span>
            <span className="sm:hidden">Nuevo</span>
          </button>
        </div>

        {/* ── STATS ── */}
        <div className="grid grid-cols-3 gap-3 mb-5">
          {[
            { label: 'Total',       value: stats.total,        color: 'indigo', icon: UsersIcon   },
            { label: 'Con Órdenes', value: stats.withOrders,   color: 'green',  icon: ShoppingBag },
            { label: 'Este Mes',    value: stats.newThisMonth, color: 'blue',   icon: TrendingUp  },
          ].map(({ label, value, color, icon: Icon }) => (
            <div key={label} className="bg-white rounded-xl p-3 sm:p-5 shadow-sm border border-gray-100">
              <div className={`w-8 h-8 rounded-lg bg-${color}-100 flex items-center justify-center mb-2`}>
                <Icon size={16} className={`text-${color}-600`} />
              </div>
              <p className="text-xs text-gray-500">{label}</p>
              <p className="text-xl sm:text-3xl font-bold text-gray-900">{value}</p>
            </div>
          ))}
        </div>

        {/* ── BUSCADOR + EXPORT ── */}
        <div className="flex gap-3 mb-5">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar cliente..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border-2 border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent"
            />
          </div>
          <button
            onClick={handleExportExcel}
            disabled={!customers.length}
            className="px-3 py-2.5 bg-white border-2 border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-40"
            title="Exportar Excel"
          >
            <Download size={18} />
          </button>
        </div>

        {/* ── CONTENIDO ── */}
        {loading ? (
          <div className="flex justify-center items-center py-20">
            <div className="animate-spin rounded-full h-10 w-10 border-4 border-indigo-600 border-t-transparent" />
          </div>
        ) : processedCustomers.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl shadow-sm">
            <UsersIcon className="mx-auto text-gray-200 mb-3" size={48} />
            <p className="font-semibold text-gray-700 mb-1">
              {searchTerm ? 'Sin resultados' : 'No hay clientes'}
            </p>
            <p className="text-sm text-gray-400">
              {searchTerm ? 'Probá otro término' : 'Creá el primer cliente'}
            </p>
          </div>
        ) : (
          <>
            {/* MOBILE: tarjetas */}
            <div className="sm:hidden space-y-3">
              {processedCustomers.map(customer => (
                <CustomerCard
                  key={customer.id}
                  customer={customer}
                  isExpanded={expandedRow === customer.id}
                  onToggle={() => setExpandedRow(expandedRow === customer.id ? null : customer.id)}
                  onView={(c) => { setSelectedCustomer(c); setModalMode('view'); setShowModal(true); }}
                  onEdit={(c) => { setSelectedCustomer(c); setModalMode('edit'); setShowModal(true); }}
                />
              ))}
            </div>

            {/* DESKTOP: tabla */}
            <div className="hidden sm:block bg-white rounded-2xl shadow-sm overflow-hidden border border-gray-100">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b-2 border-gray-100">
                    <tr>
                      <th className="px-4 py-3 w-10" />
                      <SortableHeader column="name"         label="Cliente"   sortConfig={sortConfig} onSort={handleSort} className="text-left" />
                      <SortableHeader column="email"        label="Contacto"  sortConfig={sortConfig} onSort={handleSort} className="text-left" />
                      <SortableHeader column="city"         label="Ubicación" sortConfig={sortConfig} onSort={handleSort} className="text-left" />
                      <SortableHeader column="total_orders" label="Órdenes"   sortConfig={sortConfig} onSort={handleSort} className="text-center" />
                      <SortableHeader column="created_at"   label="Registro"  sortConfig={sortConfig} onSort={handleSort} className="text-left" />
                      <th className="px-4 py-3 text-center text-xs font-bold text-gray-600 uppercase">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {processedCustomers.map(customer => {
                      const isExp = expandedRow === customer.id;
                      return (
                        <>
                          <tr key={customer.id} className="hover:bg-gray-50 transition-colors">
                            <td className="px-4 py-4">
                              <button onClick={() => setExpandedRow(isExp ? null : customer.id)} className="p-1 hover:bg-gray-200 rounded">
                                {isExp ? <ChevronDown size={16} /> : <ChevronRightIcon size={16} />}
                              </button>
                            </td>
                            <td className="px-4 py-4">
                              <div className="flex items-center space-x-3">
                                <div className="w-9 h-9 bg-indigo-100 rounded-full flex items-center justify-center flex-shrink-0">
                                  <User size={16} className="text-indigo-600" />
                                </div>
                                <p className="font-semibold text-gray-900 text-sm">{customer.name}</p>
                              </div>
                            </td>
                            <td className="px-4 py-4">
                              <div className="space-y-1">
                                {customer.email && <div className="flex items-center space-x-1.5 text-xs text-gray-600"><Mail size={12} /><span className="truncate max-w-[180px]">{customer.email}</span></div>}
                                {customer.phone && <div className="flex items-center space-x-1.5 text-xs text-gray-600"><Phone size={12} /><span>{customer.phone}</span></div>}
                              </div>
                            </td>
                            <td className="px-4 py-4">
                              {customer.city ? (
                                <div className="flex items-center space-x-1.5 text-xs text-gray-600">
                                  <MapPin size={12} className="text-blue-400" />
                                  <span className="truncate max-w-[130px]">{customer.city}{customer.province ? `, ${customer.province}` : ''}</span>
                                </div>
                              ) : <span className="text-xs text-gray-300">-</span>}
                            </td>
                            <td className="px-4 py-4 text-center">
                              <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${(customer.total_orders || 0) > 0 ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                                {customer.total_orders || 0}
                              </span>
                            </td>
                            <td className="px-4 py-4">
                              <span className="text-xs text-gray-500">
                                {new Date(customer.created_at).toLocaleDateString('es-AR', { day: '2-digit', month: 'short', year: 'numeric' })}
                              </span>
                            </td>
                            <td className="px-4 py-4">
                              <div className="flex justify-center space-x-2">
                                <button onClick={() => { setSelectedCustomer(customer); setModalMode('view'); setShowModal(true); }} className="p-2 bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-lg transition-colors"><Eye size={15} /></button>
                                <button onClick={() => { setSelectedCustomer(customer); setModalMode('edit'); setShowModal(true); }} className="p-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 rounded-lg transition-colors"><Edit size={15} /></button>
                              </div>
                            </td>
                          </tr>
                          {isExp && (
                            <tr className="bg-indigo-50/40">
                              <td colSpan="7" className="px-6 py-5">
                                <div className="grid grid-cols-3 gap-4">
                                  <div className="bg-white p-4 rounded-xl border border-gray-100">
                                    <p className="text-xs font-bold text-gray-500 mb-2 uppercase">Contacto</p>
                                    <div className="space-y-1 text-sm">
                                      <p>{customer.email || '-'}</p>
                                      <p>{customer.phone || '-'}</p>
                                    </div>
                                  </div>
                                  <div className="bg-white p-4 rounded-xl border border-gray-100">
                                    <p className="text-xs font-bold text-gray-500 mb-2 uppercase">Dirección</p>
                                    <p className="text-sm text-gray-700">{customer.address || '-'}</p>
                                    {customer.postal_code && <p className="text-xs text-gray-400 mt-1">CP: {customer.postal_code}</p>}
                                  </div>
                                  <div className="bg-white p-4 rounded-xl border border-gray-100">
                                    <p className="text-xs font-bold text-gray-500 mb-2 uppercase">Actividad</p>
                                    <p className="text-2xl font-bold text-green-600">{customer.total_orders || 0}</p>
                                    <p className="text-xs text-gray-500">órdenes totales</p>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ── PAGINACIÓN ── */}
            {!searchTerm && pagination.totalPages > 1 && (
              <div className="mt-4 flex items-center justify-between bg-white rounded-xl shadow-sm border border-gray-100 px-4 py-3">
                <p className="text-xs text-gray-500 hidden sm:block">
                  {((pagination.page - 1) * pagination.limit) + 1}–{Math.min(pagination.page * pagination.limit, pagination.total)} de {pagination.total}
                </p>
                <div className="flex items-center space-x-1 mx-auto sm:mx-0">
                  <button
                    onClick={() => setPagination(p => ({ ...p, page: p.page - 1 }))}
                    disabled={pagination.page === 1}
                    className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-40 transition-colors"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  {[...Array(pagination.totalPages)].map((_, i) => {
                    const p = i + 1;
                    if (p === 1 || p === pagination.totalPages || (p >= pagination.page - 1 && p <= pagination.page + 1)) {
                      return (
                        <button key={p} onClick={() => setPagination(prev => ({ ...prev, page: p }))}
                          className={`w-9 h-9 rounded-lg text-sm font-semibold transition-all ${
                            pagination.page === p ? 'bg-indigo-600 text-white shadow-md' : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                          }`}>{p}</button>
                      );
                    } else if (p === pagination.page - 2 || p === pagination.page + 2) {
                      return <span key={p} className="px-1 text-gray-400 text-sm">…</span>;
                    }
                    return null;
                  })}
                  <button
                    onClick={() => setPagination(p => ({ ...p, page: p.page + 1 }))}
                    disabled={pagination.page >= pagination.totalPages}
                    className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-40 transition-colors"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* ── MODAL ── */}
      {showModal && (
        <CustomerModal
          mode={modalMode}
          customer={selectedCustomer}
          onClose={() => { setShowModal(false); setSelectedCustomer(null); }}
          onSuccess={() => {
            setShowModal(false); setSelectedCustomer(null); loadCustomers();
            showToast(modalMode === 'create' ? 'Cliente creado exitosamente' : 'Cliente actualizado exitosamente');
          }}
        />
      )}
    </div>
  );
};

/* ─────────────────────────────────────────
   MODAL
───────────────────────────────────────── */
const CustomerModal = ({ mode, customer, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    name: customer?.name || '', phone: customer?.phone || '', email: customer?.email || '',
    address: customer?.address || '', city: customer?.city || '', province: customer?.province || '',
    postal_code: customer?.postal_code || '', notes: customer?.notes || ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [customerOrders, setCustomerOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  useEffect(() => {
    if (mode === 'view' && customer) {
      setLoadingOrders(true);
      orderService.getOrders({ customer_id: customer.id })
        .then(d => setCustomerOrders(d.orders || []))
        .catch((err) => { logger.error('Error loading customer orders:', err); })
        .finally(() => setLoadingOrders(false));
    }
  }, [mode, customer]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'create') await orderService.createCustomer(formData);
      else await orderService.updateCustomer(customer.id, formData);
      onSuccess();
    } catch (err) {
      logger.error('Error saving customer:', err);
      setError(err.response?.data?.error || 'Error al guardar cliente');
    } finally {
      setLoading(false);
    }
  };

  const isView = mode === 'view';
  const title = mode === 'create' ? 'Nuevo Cliente' : mode === 'edit' ? 'Editar Cliente' : 'Detalles del Cliente';
  const colors = { create: 'from-indigo-500 to-purple-600', edit: 'from-indigo-500 to-purple-600', view: 'from-blue-500 to-indigo-600' };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
      onClick={onClose}
    >
      <div
        className="bg-white w-full sm:max-w-2xl rounded-t-2xl sm:rounded-2xl shadow-2xl max-h-[93vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-center pt-3 sm:hidden flex-shrink-0">
          <div className="w-10 h-1 bg-gray-300 rounded-full" />
        </div>

        <div className={`p-5 bg-gradient-to-r ${colors[mode]} text-white flex-shrink-0`}>
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-xl font-bold">{title}</h2>
              {isView && customer && (
                <p className="text-sm opacity-80 mt-0.5">
                  Reg. {new Date(customer.created_at).toLocaleDateString('es-AR', { day: '2-digit', month: 'long', year: 'numeric' })}
                </p>
              )}
            </div>
            <button onClick={onClose} className="p-1.5 hover:bg-white/20 rounded-lg"><X size={20} /></button>
          </div>
        </div>

        <div className="overflow-y-auto flex-1 p-5">
          {error && (
            <div className="mb-4 p-3 bg-red-50 border-2 border-red-200 rounded-xl flex items-center space-x-2">
              <AlertCircle className="text-red-500 flex-shrink-0" size={18} />
              <span className="text-sm text-red-700">{error}</span>
            </div>
          )}

          {isView ? (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { label: 'Nombre',        value: customer.name,        highlight: true },
                  { label: 'Email',         value: customer.email        },
                  { label: 'Teléfono',      value: customer.phone        },
                  { label: 'Ciudad',        value: customer.city         },
                  { label: 'Provincia',     value: customer.province     },
                  { label: 'Código Postal', value: customer.postal_code  },
                ].map(({ label, value, highlight }) => (
                  <div key={label} className={`p-4 rounded-xl border-2 ${highlight ? 'bg-indigo-50 border-indigo-200' : 'bg-gray-50 border-gray-100'}`}>
                    <p className="text-xs font-semibold text-gray-500 mb-1">{label}</p>
                    <p className={`text-sm font-semibold ${highlight ? 'text-gray-900 text-base' : 'text-gray-800'}`}>{value || '-'}</p>
                  </div>
                ))}
                {customer.address && (
                  <div className="sm:col-span-2 p-4 rounded-xl border-2 bg-gray-50 border-gray-100">
                    <p className="text-xs font-semibold text-gray-500 mb-1">Dirección</p>
                    <p className="text-sm text-gray-800">{customer.address}</p>
                  </div>
                )}
              </div>

              <div className="border-t-2 border-gray-100 pt-5">
                <h3 className="font-bold text-gray-900 mb-3 flex items-center space-x-2">
                  <ShoppingBag className="text-indigo-500" size={20} />
                  <span>Historial de Órdenes ({customerOrders.length})</span>
                </h3>
                {loadingOrders ? (
                  <div className="text-center py-6"><div className="animate-spin h-8 w-8 border-2 border-indigo-600 border-t-transparent rounded-full mx-auto" /></div>
                ) : customerOrders.length === 0 ? (
                  <div className="text-center py-8 bg-gray-50 rounded-xl">
                    <FileText className="mx-auto text-gray-200 mb-2" size={36} />
                    <p className="text-sm text-gray-400">Sin órdenes registradas</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {customerOrders.map(order => (
                      <div key={order.id} className="flex items-center justify-between p-4 bg-white border-2 border-gray-100 rounded-xl hover:border-indigo-200 transition-colors">
                        <div>
                          <p className="font-semibold text-sm text-gray-900">{order.order_number}</p>
                          <div className="flex items-center space-x-1 text-xs text-gray-400 mt-0.5">
                            <Calendar size={11} />
                            <span>{new Date(order.created_at).toLocaleDateString('es-AR')}</span>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-indigo-600">${parseFloat(order.total).toLocaleString('es-AR')}</p>
                          <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                            order.status === 'ENTREGADO' ? 'bg-green-500 text-white' :
                            order.status === 'PENDIENTE' ? 'bg-yellow-500 text-white' : 'bg-blue-500 text-white'
                          }`}>{order.status}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-4 border-t flex justify-end">
                <button onClick={onClose} className="px-6 py-3 bg-gray-800 hover:bg-gray-900 text-white rounded-xl font-semibold text-sm transition-colors">
                  Cerrar
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Nombre <span className="text-red-500">*</span></label>
                  <input type="text" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent" required placeholder="Nombre completo" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Teléfono</label>
                  <input type="number" value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent" placeholder="1234567890" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Email</label>
                  <input type="email" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent" placeholder="cliente@example.com" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Dirección</label>
                  <AddressAutocomplete
                    value={formData.address}
                    onChange={(v) => setFormData({...formData, address: v})}
                    onAddressSelect={(d) => setFormData({...formData, address: d.formatted_address, city: d.city, province: d.province, postal_code: d.postal_code})}
                    placeholder="Ej: Av. Corrientes 1234, CABA"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Ciudad</label>
                  <input readOnly value={formData.city} className="w-full px-4 py-3 border-2 border-gray-100 rounded-xl text-sm bg-gray-50 text-gray-500 cursor-not-allowed" placeholder="Autocompletado" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Provincia</label>
                  <input readOnly value={formData.province} className="w-full px-4 py-3 border-2 border-gray-100 rounded-xl text-sm bg-gray-50 text-gray-500 cursor-not-allowed" placeholder="Autocompletado" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Notas</label>
                  <textarea value={formData.notes} onChange={(e) => setFormData({...formData, notes: e.target.value})}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 resize-none" rows="3" placeholder="Notas adicionales..." />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={onClose} className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold text-sm" disabled={loading}>
                  Cancelar
                </button>
                <button type="submit" className="flex-1 py-3 bg-gradient-to-r from-indigo-500 to-indigo-600 text-white rounded-xl font-semibold text-sm shadow-md disabled:opacity-50 transition-all" disabled={loading}>
                  {loading ? (
                    <span className="flex items-center justify-center space-x-2">
                      <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                      <span>Guardando...</span>
                    </span>
                  ) : mode === 'create' ? 'Crear Cliente' : 'Guardar Cambios'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default Customers;