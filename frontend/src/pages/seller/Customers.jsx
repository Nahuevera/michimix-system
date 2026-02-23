import { useState, useEffect } from 'react';
import {
  Plus, Search, Edit, Eye, MapPin, Phone, Mail, User, CheckCircle,
  AlertCircle, X, ChevronDown, ChevronRight, ArrowUpDown, ArrowUp, ArrowDown,
  ChevronLeft, ChevronRight as ChevronRightIcon, ShoppingBag, Users as UsersIcon
} from 'lucide-react';
import { orderService } from '../../services/api';
import { logger } from '../../utils/logger';
import AddressAutocomplete from '../../components/AddressAutocomplete';

const SellerCustomers = () => {
  const [customers, setCustomers]     = useState([]);
  const [loading, setLoading]         = useState(true);
  const [searchTerm, setSearchTerm]   = useState('');
  const [showModal, setShowModal]     = useState(false);
  const [modalMode, setModalMode]     = useState('create');
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [toast, setToast]             = useState(null);
  const [expandedRow, setExpandedRow] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [sortConfig, setSortConfig]   = useState({ key: 'created_at', direction: 'desc' });
  const itemsPerPage = 15;

  useEffect(() => {
    const t = setTimeout(() => loadCustomers(), 300);
    return () => clearTimeout(t);
  }, [searchTerm]);

  useEffect(() => { setCurrentPage(1); }, [searchTerm]);

  const loadCustomers = async () => {
    try {
      setLoading(true);
      if (searchTerm.trim()) {
        const results = await orderService.searchCustomers(searchTerm.trim());
        setCustomers(results);
      } else {
        const data = await orderService.getCustomers({ page: 1, limit: 1000 });
        setCustomers(data.customers || []);
      }
    } catch (error) {
      logger.error('Error loading customers:', error);
      if (error.response?.status === 400) setCustomers([]);
    } finally {
      setLoading(false);
    }
  };

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleCreate = ()           => { setSelectedCustomer(null);     setModalMode('create'); setShowModal(true); };
  const handleEdit   = (c)          => { setSelectedCustomer(c);         setModalMode('edit');   setShowModal(true); };
  const handleView   = (c)          => { setSelectedCustomer(c);         setModalMode('view');   setShowModal(true); };
  const handleSuccess = (mode)      => {
    setShowModal(false); setSelectedCustomer(null); loadCustomers();
    showToast(mode === 'create' ? 'Cliente creado exitosamente' : 'Cliente actualizado exitosamente', 'success');
  };
  const handleSort = (key) => setSortConfig({
    key,
    direction: sortConfig.key === key && sortConfig.direction === 'asc' ? 'desc' : 'asc'
  });

  let processedCustomers = [...customers].sort((a, b) => {
    let av = a[sortConfig.key], bv = b[sortConfig.key];
    if (sortConfig.key === 'total_orders') { av = parseInt(av||0); bv = parseInt(bv||0); }
    else if (sortConfig.key === 'created_at') { av = new Date(av); bv = new Date(bv); }
    else if (typeof av === 'string') { av = (av||'').toLowerCase(); bv = (bv||'').toLowerCase(); }
    if (av < bv) return sortConfig.direction === 'asc' ? -1 :  1;
    if (av > bv) return sortConfig.direction === 'asc' ?  1 : -1;
    return 0;
  });

  const totalPages     = Math.ceil(processedCustomers.length / itemsPerPage);
  const startIndex     = (currentPage - 1) * itemsPerPage;
  const currentCustomers = processedCustomers.slice(startIndex, startIndex + itemsPerPage);

  const SortableHeader = ({ column, label, className = '' }) => {
    const sorted = sortConfig.key === column;
    return (
      <th className={`px-5 py-4 text-xs font-bold text-gray-600 uppercase cursor-pointer hover:bg-gray-100 transition-colors ${className}`}
        onClick={() => handleSort(column)}>
        <div className="flex items-center gap-1.5">
          <span>{label}</span>
          {sorted
            ? (sortConfig.direction === 'asc' ? <ArrowUp size={13} /> : <ArrowDown size={13} />)
            : <ArrowUpDown size={13} className="text-gray-300" />}
        </div>
      </th>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-orange-50/30 to-gray-50">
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
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl shadow-lg">
              <UsersIcon className="text-white" size={20} />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Mis Clientes</h1>
              <p className="text-xs text-gray-400">{processedCustomers.length} clientes</p>
            </div>
          </div>
          <button onClick={handleCreate}
            className="flex items-center justify-center gap-2 px-5 py-2.5 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white rounded-xl text-sm font-semibold shadow-lg transition-all active:scale-95">
            <Plus size={17} />Nuevo Cliente
          </button>
        </div>

        {/* Search */}
        <div className="relative mb-5">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input type="text" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por nombre, email o teléfono..."
            className="w-full pl-11 pr-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:border-orange-400 transition-all shadow-sm text-sm" />
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="relative w-14 h-14">
              <div className="absolute inset-0 animate-spin rounded-full border-4 border-gray-100" />
              <div className="absolute inset-0 animate-spin rounded-full border-4 border-orange-500 border-t-transparent" />
            </div>
          </div>
        ) : processedCustomers.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl shadow-sm border border-gray-100">
            <UsersIcon className="mx-auto text-gray-200 mb-3" size={56} />
            <p className="text-lg font-semibold text-gray-800 mb-1">
              {searchTerm ? 'Sin resultados' : 'Sin clientes aún'}
            </p>
            <p className="text-sm text-gray-400 mb-5">
              {searchTerm ? 'Intenta con otros términos' : 'Registra tu primer cliente'}
            </p>
            {!searchTerm && (
              <button onClick={handleCreate}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-xl text-sm font-semibold shadow-lg">
                <Plus size={17} />Crear Primer Cliente
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Table — scrollable on mobile */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px]">
                  <thead className="bg-gradient-to-r from-gray-50 to-gray-100/50 border-b border-gray-200">
                    <tr>
                      <th className="px-5 py-4 w-10" />
                      <SortableHeader column="name"         label="Cliente"   className="text-left" />
                      <SortableHeader column="email"        label="Contacto"  className="text-left" />
                      <SortableHeader column="city"         label="Ubicación" className="text-left" />
                      <SortableHeader column="total_orders" label="Órdenes"   className="text-center" />
                      <SortableHeader column="created_at"   label="Registro"  className="text-left" />
                      <th className="px-5 py-4 text-center text-xs font-bold text-gray-600 uppercase">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {currentCustomers.map((customer) => {
                      const isExp = expandedRow === customer.id;
                      return (
                        <>
                          <tr key={customer.id} className="hover:bg-orange-50/30 transition-colors">
                            <td className="px-5 py-3.5">
                              <button onClick={() => setExpandedRow(isExp ? null : customer.id)}
                                className="p-1 hover:bg-gray-200 rounded-lg transition-colors">
                                {isExp ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                              </button>
                            </td>
                            <td className="px-5 py-3.5">
                              <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-orange-100 to-orange-200 flex items-center justify-center flex-shrink-0">
                                  <User size={17} className="text-orange-600" />
                                </div>
                                <p className="font-semibold text-gray-900 text-sm">{customer.name}</p>
                              </div>
                            </td>
                            <td className="px-5 py-3.5">
                              <div className="space-y-0.5">
                                {customer.email && (
                                  <div className="flex items-center gap-1.5 text-xs text-gray-500">
                                    <Mail size={12} className="text-gray-300 flex-shrink-0" />
                                    <span className="truncate max-w-[160px]">{customer.email}</span>
                                  </div>
                                )}
                                {customer.phone && (
                                  <div className="flex items-center gap-1.5 text-xs text-gray-500">
                                    <Phone size={12} className="text-gray-300 flex-shrink-0" />
                                    <span>{customer.phone}</span>
                                  </div>
                                )}
                              </div>
                            </td>
                            <td className="px-5 py-3.5">
                              {customer.city ? (
                                <div className="flex items-center gap-1.5 text-xs text-gray-500">
                                  <MapPin size={12} className="text-blue-400 flex-shrink-0" />
                                  <span className="truncate max-w-[120px]">{customer.city}{customer.province ? `, ${customer.province}` : ''}</span>
                                </div>
                              ) : <span className="text-xs text-gray-300">—</span>}
                            </td>
                            <td className="px-5 py-3.5 text-center">
                              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                (customer.total_orders || 0) > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'
                              }`}>
                                {customer.total_orders || 0}
                              </span>
                            </td>
                            <td className="px-5 py-3.5">
                              <span className="text-xs text-gray-500">
                                {new Date(customer.created_at).toLocaleDateString('es-AR', { day: '2-digit', month: 'short', year: 'numeric' })}
                              </span>
                            </td>
                            <td className="px-5 py-3.5">
                              <div className="flex items-center justify-center gap-1.5">
                                <button onClick={() => handleView(customer)}
                                  className="p-2 bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-lg transition-colors" title="Ver">
                                  <Eye size={15} />
                                </button>
                                <button onClick={() => handleEdit(customer)}
                                  className="p-2 bg-orange-50 hover:bg-orange-100 text-orange-600 rounded-lg transition-colors" title="Editar">
                                  <Edit size={15} />
                                </button>
                              </div>
                            </td>
                          </tr>

                          {/* Expanded */}
                          {isExp && (
                            <tr key={`${customer.id}-exp`} className="bg-orange-50/20">
                              <td colSpan={7} className="px-6 py-5">
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                  <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
                                    <h4 className="text-xs font-bold text-gray-500 uppercase mb-2 flex items-center gap-1.5">
                                      <User size={13} className="text-orange-500" />Información Personal
                                    </h4>
                                    <div className="space-y-1.5 text-xs">
                                      <div className="flex justify-between"><span className="text-gray-400">Nombre</span><span className="font-semibold text-gray-800">{customer.name}</span></div>
                                      <div className="flex justify-between"><span className="text-gray-400">Email</span><span className="text-gray-700">{customer.email || '—'}</span></div>
                                      <div className="flex justify-between"><span className="text-gray-400">Teléfono</span><span className="text-gray-700">{customer.phone || '—'}</span></div>
                                    </div>
                                  </div>
                                  <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
                                    <h4 className="text-xs font-bold text-gray-500 uppercase mb-2 flex items-center gap-1.5">
                                      <MapPin size={13} className="text-blue-500" />Ubicación
                                    </h4>
                                    <div className="space-y-1.5 text-xs">
                                      <div className="flex justify-between"><span className="text-gray-400">Ciudad</span><span className="text-gray-700">{customer.city || '—'}</span></div>
                                      <div className="flex justify-between"><span className="text-gray-400">Provincia</span><span className="text-gray-700">{customer.province || '—'}</span></div>
                                      <div className="flex justify-between"><span className="text-gray-400">C.P.</span><span className="text-gray-700">{customer.postal_code || '—'}</span></div>
                                    </div>
                                  </div>
                                  <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
                                    <h4 className="text-xs font-bold text-gray-500 uppercase mb-2 flex items-center gap-1.5">
                                      <ShoppingBag size={13} className="text-emerald-500" />Actividad
                                    </h4>
                                    <div className="space-y-1.5 text-xs">
                                      <div className="flex justify-between"><span className="text-gray-400">Órdenes</span><span className="font-bold text-emerald-600">{customer.total_orders || 0}</span></div>
                                      <div className="flex justify-between"><span className="text-gray-400">Registrado</span><span className="text-gray-700">{new Date(customer.created_at).toLocaleDateString('es-AR')}</span></div>
                                    </div>
                                  </div>
                                  {customer.address && (
                                    <div className="sm:col-span-2 lg:col-span-3 bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
                                      <p className="text-xs font-bold text-gray-500 uppercase mb-1">Dirección Completa</p>
                                      <p className="text-xs text-gray-700">{customer.address}</p>
                                    </div>
                                  )}
                                  {customer.notes && (
                                    <div className="sm:col-span-2 lg:col-span-3 bg-blue-50 p-4 rounded-xl border border-blue-100">
                                      <p className="text-xs font-bold text-gray-500 uppercase mb-1">Notas</p>
                                      <p className="text-xs text-gray-700 italic">"{customer.notes}"</p>
                                    </div>
                                  )}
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

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3 bg-white rounded-xl border border-gray-100 px-5 py-3.5 shadow-sm">
                <p className="text-xs text-gray-500">
                  Mostrando <span className="font-semibold">{startIndex + 1}</span>–<span className="font-semibold">{Math.min(startIndex + itemsPerPage, processedCustomers.length)}</span> de <span className="font-semibold">{processedCustomers.length}</span>
                </p>
                <div className="flex items-center gap-1.5">
                  <button onClick={() => setCurrentPage(p => Math.max(1, p-1))} disabled={currentPage === 1}
                    className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-40 transition-colors">
                    <ChevronLeft size={17} />
                  </button>
                  {[...Array(totalPages)].map((_, i) => {
                    const page = i + 1;
                    if (page === 1 || page === totalPages || (page >= currentPage-1 && page <= currentPage+1)) {
                      return (
                        <button key={page} onClick={() => setCurrentPage(page)}
                          className={`w-9 h-9 rounded-lg text-sm font-semibold transition-all ${
                            currentPage === page
                              ? 'bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow-md'
                              : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                          }`}>
                          {page}
                        </button>
                      );
                    }
                    if (page === currentPage-2 || page === currentPage+2) return <span key={page} className="text-gray-400 text-xs">…</span>;
                    return null;
                  })}
                  <button onClick={() => setCurrentPage(p => Math.min(totalPages, p+1))} disabled={currentPage === totalPages}
                    className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-40 transition-colors">
                    <ChevronRightIcon size={17} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {/* Modal */}
        {showModal && (
          <CustomerModal
            mode={modalMode}
            customer={selectedCustomer}
            onClose={() => { setShowModal(false); setSelectedCustomer(null); }}
            onSuccess={() => handleSuccess(modalMode)}
          />
        )}
      </div>
    </div>
  );
};

/* ────────────────────────────────────── */
const CustomerModal = ({ mode, customer, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    name: customer?.name || '', phone: customer?.phone || '', email: customer?.email || '',
    address: customer?.address || '', city: customer?.city || '', province: customer?.province || '',
    postal_code: customer?.postal_code || '', notes: customer?.notes || ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');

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

  const isView  = mode === 'view';
  const isCreate = mode === 'create';
  const title   = isCreate ? 'Nuevo Cliente' : isView ? 'Detalles del Cliente' : 'Editar Cliente';

  const headerGrad = isCreate ? 'from-orange-500 to-orange-600'
    : isView ? 'from-blue-500 to-blue-600' : 'from-orange-400 to-orange-500';

  return (
    <div
      className="fixed inset-0 flex items-end sm:items-center justify-center p-0 sm:p-4 z-50"
      style={{ backgroundColor: 'rgba(0,0,0,0.4)' }}
      onClick={onClose}
    >
      <div
        className="bg-white w-full sm:max-w-2xl rounded-t-2xl sm:rounded-2xl max-h-[93vh] sm:max-h-[90vh] overflow-hidden shadow-2xl flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        {/* handle mobile */}
        <div className="flex justify-center pt-3 sm:hidden flex-shrink-0"><div className="w-10 h-1 bg-gray-300 rounded-full" /></div>

        {/* Header */}
        <div className={`bg-gradient-to-r ${headerGrad} px-6 py-5 text-white flex items-start justify-between flex-shrink-0`}>
          <div>
            <h2 className="text-xl font-bold">{title}</h2>
            {isView && customer && (
              <p className="text-white/70 text-xs mt-0.5">
                Registrado {new Date(customer.created_at).toLocaleDateString('es-AR', { day: '2-digit', month: 'long', year: 'numeric' })}
              </p>
            )}
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-white/20 rounded-lg transition-colors"><X size={22} /></button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 p-5 sm:p-6">
          {error && (
            <div className="mb-4 p-3.5 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3">
              <AlertCircle className="text-red-500 flex-shrink-0 mt-0.5" size={17} />
              <p className="text-sm text-red-700 font-medium">{error}</p>
            </div>
          )}

          {isView ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { label: 'Nombre',         value: customer.name,         highlight: true },
                  { label: 'Email',          value: customer.email         || '—' },
                  { label: 'Teléfono',       value: customer.phone         || '—' },
                  { label: 'Ciudad',         value: customer.city          || '—' },
                  { label: 'Provincia',      value: customer.province      || '—' },
                  { label: 'Código Postal',  value: customer.postal_code   || '—' },
                ].map(({ label, value, highlight }) => (
                  <div key={label} className={`p-4 rounded-xl border-2 ${highlight ? 'bg-orange-50 border-orange-200' : 'bg-white border-gray-200'}`}>
                    <p className="text-xs font-bold text-gray-500 uppercase mb-1">{label}</p>
                    <p className={`font-semibold ${highlight ? 'text-orange-800' : 'text-gray-800'}`}>{value}</p>
                  </div>
                ))}
                {customer.address && (
                  <div className="sm:col-span-2 p-4 bg-white rounded-xl border-2 border-gray-200">
                    <p className="text-xs font-bold text-gray-500 uppercase mb-1">Dirección</p>
                    <p className="text-gray-800 font-semibold">{customer.address}</p>
                  </div>
                )}
                {customer.notes && (
                  <div className="sm:col-span-2 p-4 bg-blue-50 rounded-xl border-2 border-blue-200">
                    <p className="text-xs font-bold text-gray-500 uppercase mb-1">Notas</p>
                    <p className="text-gray-800 italic text-sm">"{customer.notes}"</p>
                  </div>
                )}
              </div>

              {/* Stats strip */}
              <div className="p-4 bg-gradient-to-r from-emerald-50 to-emerald-100 rounded-xl border-2 border-emerald-200 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-emerald-500 rounded-xl shadow-md">
                    <ShoppingBag className="text-white" size={20} />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-500">Total Órdenes</p>
                    <p className="text-2xl font-bold text-emerald-700">{customer.total_orders || 0}</p>
                  </div>
                </div>
                <div className="text-right text-xs text-gray-500">
                  <p className="font-semibold">Registrado</p>
                  <p>{new Date(customer.created_at).toLocaleDateString('es-AR')}</p>
                </div>
              </div>

              <div className="flex justify-end pt-2 border-t border-gray-100">
                <button onClick={onClose}
                  className="px-6 py-2.5 bg-gray-800 hover:bg-gray-900 text-white rounded-xl text-sm font-semibold shadow-lg transition-all">
                  Cerrar
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-600 uppercase mb-1.5">Nombre <span className="text-red-500">*</span></label>
                  <input type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required placeholder="Nombre completo"
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-orange-400 transition-all text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-600 uppercase mb-1.5">Teléfono</label>
                  <input type="tel" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} placeholder="1234567890"
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-orange-400 transition-all text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-600 uppercase mb-1.5">Email</label>
                  <input type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} placeholder="cliente@example.com"
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-orange-400 transition-all text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-600 uppercase mb-1.5">Ciudad</label>
                  <input type="text" value={formData.city} readOnly
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl bg-gray-50 text-gray-400 cursor-not-allowed text-sm" placeholder="Se autocompletará" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-600 uppercase mb-1.5">Provincia</label>
                  <input type="text" value={formData.province} readOnly
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl bg-gray-50 text-gray-400 cursor-not-allowed text-sm" placeholder="Se autocompletará" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-600 uppercase mb-1.5">C. Postal</label>
                  <input type="text" value={formData.postal_code} readOnly
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl bg-gray-50 text-gray-400 cursor-not-allowed text-sm" placeholder="Se autocompletará" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-gray-600 uppercase mb-1.5">
                    Dirección <span className="text-gray-400 font-normal normal-case">— autocompletable</span>
                  </label>
                  <AddressAutocomplete
                    value={formData.address}
                    onChange={v => setFormData({...formData, address: v})}
                    onAddressSelect={ad => setFormData({...formData, address: ad.formatted_address, city: ad.city, province: ad.province, postal_code: ad.postal_code, latitude: ad.latitude, longitude: ad.longitude})}
                    placeholder="Ej: Av. Corrientes 1234, CABA"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-gray-600 uppercase mb-1.5">Notas</label>
                  <textarea value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})}
                    rows={3} placeholder="Información adicional..."
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-orange-400 transition-all text-sm resize-none" />
                </div>
              </div>

              <div className="flex gap-3 pt-4 border-t border-gray-100">
                <button type="button" onClick={onClose} disabled={loading}
                  className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold text-sm transition-all disabled:opacity-50">Cancelar</button>
                <button type="submit" disabled={loading}
                  className="flex-1 py-3 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white rounded-xl font-semibold text-sm shadow-lg disabled:opacity-50 transition-all">
                  {loading
                    ? <span className="flex items-center justify-center gap-2"><div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />Guardando...</span>
                    : isCreate ? 'Crear Cliente' : 'Guardar Cambios'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default SellerCustomers;