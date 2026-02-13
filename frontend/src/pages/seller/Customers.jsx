import { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Edit, 
  Eye,
  MapPin,
  Phone,
  Mail,
  User,
  CheckCircle,
  AlertCircle,
  X,
  ChevronDown,
  ChevronRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ChevronLeft,
  ChevronRight as ChevronRightIcon,
  ShoppingBag,
  Calendar,
  Users as UsersIcon
} from 'lucide-react';
import { orderService } from '../../services/api';
import AddressAutocomplete from '../../components/AddressAutocomplete';

const SellerCustomers = () => {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState('create');
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [toast, setToast] = useState(null);
  const [expandedRow, setExpandedRow] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [sortConfig, setSortConfig] = useState({ key: 'created_at', direction: 'desc' });
  
  const itemsPerPage = 15;

  useEffect(() => {
    const delaySearch = setTimeout(() => {
      loadCustomers();
    }, 300);
    return () => clearTimeout(delaySearch);
  }, [searchTerm]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  const loadCustomers = async () => {
    try {
      setLoading(true);
      
      if (searchTerm && searchTerm.trim().length > 0) {
        const results = await orderService.searchCustomers(searchTerm.trim());
        setCustomers(results);
      } else {
        const data = await orderService.getCustomers({ page: 1, limit: 1000 });
        setCustomers(data.customers || []);
      }
    } catch (error) {
      console.error('Error loading customers:', error);
      if (error.response?.status === 400) {
        setCustomers([]);
      }
    } finally {
      setLoading(false);
    }
  };

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleCreate = () => {
    setSelectedCustomer(null);
    setModalMode('create');
    setShowModal(true);
  };

  const handleEdit = (customer) => {
    setSelectedCustomer(customer);
    setModalMode('edit');
    setShowModal(true);
  };

  const handleView = (customer) => {
    setSelectedCustomer(customer);
    setModalMode('view');
    setShowModal(true);
  };

  const handleSuccess = (mode) => {
    setShowModal(false);
    setSelectedCustomer(null);
    loadCustomers();
    
    const message = mode === 'create' 
      ? 'Cliente creado exitosamente' 
      : 'Cliente actualizado exitosamente';
    
    showToast(message, 'success');
  };

  const handleSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  // Ordenar clientes
  let processedCustomers = [...customers];
  
  if (sortConfig.key) {
    processedCustomers.sort((a, b) => {
      let aValue = a[sortConfig.key];
      let bValue = b[sortConfig.key];

      if (sortConfig.key === 'total_orders') {
        aValue = parseInt(aValue || 0);
        bValue = parseInt(bValue || 0);
      } else if (sortConfig.key === 'created_at') {
        aValue = new Date(aValue);
        bValue = new Date(bValue);
      } else if (typeof aValue === 'string') {
        aValue = (aValue || '').toLowerCase();
        bValue = (bValue || '').toLowerCase();
      }

      if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
  }

  // Paginación
  const totalPages = Math.ceil(processedCustomers.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentCustomers = processedCustomers.slice(startIndex, startIndex + itemsPerPage);

  const SortableHeader = ({ column, label, className = '' }) => {
    const isSorted = sortConfig.key === column;
    return (
      <th 
        className={`px-6 py-4 text-xs font-bold text-gray-700 uppercase cursor-pointer hover:bg-gray-200 transition-colors ${className}`}
        onClick={() => handleSort(column)}
      >
        <div className="flex items-center space-x-2">
          <span>{label}</span>
          {isSorted ? (
            sortConfig.direction === 'asc' ? <ArrowUp size={14} /> : <ArrowDown size={14} />
          ) : (
            <ArrowUpDown size={14} className="text-gray-400" />
          )}
        </div>
      </th>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-orange-50 to-gray-50">
      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-6 right-6 ${
          toast.type === 'success' 
            ? 'bg-gradient-to-r from-green-500 to-green-600' 
            : 'bg-gradient-to-r from-red-500 to-red-600'
        } text-white px-6 py-4 rounded-xl shadow-2xl flex items-center space-x-3 z-50`}>
          {toast.type === 'success' ? <CheckCircle size={24} /> : <AlertCircle size={24} />}
          <span className="font-medium">{toast.message}</span>
          <button onClick={() => setToast(null)} className="p-1 hover:bg-white/20 rounded-lg">
            <X size={20} />
          </button>
        </div>
      )}

      <div className="px-4 sm:px-6 lg:px-8 py-6 sm:py-8 max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
            <div>
              <div className="flex items-center space-x-3 mb-2">
                <div className="p-2 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg shadow-lg">
                  <UsersIcon className="text-white" size={24} />
                </div>
                <h1 className="text-3xl sm:text-4xl font-bold text-gray-900">Mis Clientes</h1>
              </div>
              <p className="text-gray-600 ml-14">
                Gestiona tu cartera de clientes • {processedCustomers.length} clientes
              </p>
            </div>
            <button
              onClick={handleCreate}
              className="flex items-center justify-center space-x-2 px-6 py-3 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white rounded-xl font-medium transition-all transform hover:scale-105 shadow-lg"
            >
              <Plus size={20} />
              <span>Nuevo Cliente</span>
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por nombre, email o teléfono..."
              className="w-full pl-12 pr-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all shadow-sm"
            />
          </div>
        </div>

        {/* Table */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <div className="relative">
                <div className="animate-spin rounded-full h-16 w-16 border-4 border-gray-200 mx-auto"></div>
                <div className="animate-spin rounded-full h-16 w-16 border-4 border-orange-600 border-t-transparent absolute top-0 left-1/2 transform -translate-x-1/2"></div>
              </div>
              <p className="mt-6 text-gray-600 font-medium">Cargando clientes...</p>
            </div>
          </div>
        ) : processedCustomers.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl shadow-lg">
            <UsersIcon className="mx-auto text-gray-300 mb-4" size={64} />
            <p className="text-xl font-semibold text-gray-900 mb-2">
              {searchTerm ? 'No se encontraron clientes' : 'No tienes clientes registrados'}
            </p>
            <p className="text-gray-500 mb-6">
              {searchTerm ? 'Intenta con otros términos' : 'Crea tu primer cliente'}
            </p>
            {!searchTerm && (
              <button
                onClick={handleCreate}
                className="inline-flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-xl font-medium shadow-lg"
              >
                <Plus size={20} />
                <span>Crear Primer Cliente</span>
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gradient-to-r from-gray-50 to-gray-100 border-b-2 border-gray-200">
                    <tr>
                      <th className="px-6 py-4 w-12"></th>
                      <SortableHeader column="name" label="Cliente" className="text-left" />
                      <SortableHeader column="email" label="Contacto" className="text-left" />
                      <SortableHeader column="city" label="Ubicación" className="text-left" />
                      <SortableHeader column="total_orders" label="Órdenes" className="text-center" />
                      <SortableHeader column="created_at" label="Registro" className="text-left" />
                      <th className="px-6 py-4 text-center text-xs font-bold text-gray-700 uppercase">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {currentCustomers.map((customer) => {
                      const isExpanded = expandedRow === customer.id;
                      
                      return (
                        <>
                          <tr key={customer.id} className="hover:bg-gray-50 transition-colors">
                            <td className="px-6 py-4">
                              <button
                                onClick={() => setExpandedRow(isExpanded ? null : customer.id)}
                                className="p-1 hover:bg-gray-200 rounded transition-colors"
                              >
                                {isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                              </button>
                            </td>

                            <td className="px-6 py-4">
                              <div className="flex items-center space-x-3">
                                <div className="flex-shrink-0 h-10 w-10 bg-gradient-to-br from-orange-100 to-orange-200 rounded-full flex items-center justify-center">
                                  <User className="text-orange-600" size={20} />
                                </div>
                                <div>
                                  <p className="font-semibold text-gray-900">{customer.name}</p>
                                </div>
                              </div>
                            </td>

                            <td className="px-6 py-4">
                              <div className="space-y-1">
                                {customer.email && (
                                  <div className="flex items-center space-x-2 text-sm text-gray-600">
                                    <Mail size={14} className="text-gray-400" />
                                    <span className="truncate max-w-[200px]">{customer.email}</span>
                                  </div>
                                )}
                                {customer.phone && (
                                  <div className="flex items-center space-x-2 text-sm text-gray-600">
                                    <Phone size={14} className="text-gray-400" />
                                    <span>{customer.phone}</span>
                                  </div>
                                )}
                              </div>
                            </td>

                            <td className="px-6 py-4">
                              {customer.city && customer.province ? (
                                <div className="flex items-center space-x-2 text-sm text-gray-600">
                                  <MapPin size={14} className="text-blue-500" />
                                  <span className="truncate max-w-[150px]">
                                    {customer.city}, {customer.province}
                                  </span>
                                </div>
                              ) : (
                                <span className="text-sm text-gray-400">-</span>
                              )}
                            </td>

                            <td className="px-6 py-4 text-center">
                              <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${
                                (customer.total_orders || 0) > 0 
                                  ? 'bg-green-100 text-green-700' 
                                  : 'bg-gray-100 text-gray-600'
                              }`}>
                                {customer.total_orders || 0}
                              </span>
                            </td>

                            <td className="px-6 py-4">
                              <span className="text-sm text-gray-600">
                                {new Date(customer.created_at).toLocaleDateString('es-AR', {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric'
                                })}
                              </span>
                            </td>

                            <td className="px-6 py-4">
                              <div className="flex items-center justify-center space-x-2">
                                <button
                                  onClick={() => handleView(customer)}
                                  className="p-2 bg-blue-100 hover:bg-blue-200 text-blue-700 rounded-lg transition-colors"
                                  title="Ver detalles"
                                >
                                  <Eye size={16} />
                                </button>
                                <button
                                  onClick={() => handleEdit(customer)}
                                  className="p-2 bg-orange-100 hover:bg-orange-200 text-orange-700 rounded-lg transition-colors"
                                  title="Editar"
                                >
                                  <Edit size={16} />
                                </button>
                              </div>
                            </td>
                          </tr>

                          {/* Expanded Row */}
                          {isExpanded && (
                            <tr className="bg-gradient-to-r from-gray-50 to-orange-50">
                              <td colSpan="7" className="px-6 py-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                  <div className="bg-white p-5 rounded-xl shadow-sm border-2 border-gray-100">
                                    <h4 className="text-sm font-bold text-gray-700 mb-3 flex items-center">
                                      <User size={16} className="mr-2 text-orange-600" />
                                      Información Personal
                                    </h4>
                                    <div className="space-y-2 text-sm">
                                      <div className="flex justify-between">
                                        <span className="text-gray-600">Nombre:</span>
                                        <span className="font-semibold text-gray-900">{customer.name}</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-gray-600">Email:</span>
                                        <span className="text-gray-900">{customer.email || '-'}</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-gray-600">Teléfono:</span>
                                        <span className="text-gray-900">{customer.phone || '-'}</span>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="bg-white p-5 rounded-xl shadow-sm border-2 border-gray-100">
                                    <h4 className="text-sm font-bold text-gray-700 mb-3 flex items-center">
                                      <MapPin size={16} className="mr-2 text-blue-600" />
                                      Ubicación
                                    </h4>
                                    <div className="space-y-2 text-sm">
                                      <div className="flex justify-between">
                                        <span className="text-gray-600">Ciudad:</span>
                                        <span className="text-gray-900">{customer.city || '-'}</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-gray-600">Provincia:</span>
                                        <span className="text-gray-900">{customer.province || '-'}</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-gray-600">C.P.:</span>
                                        <span className="text-gray-900">{customer.postal_code || '-'}</span>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="bg-white p-5 rounded-xl shadow-sm border-2 border-gray-100">
                                    <h4 className="text-sm font-bold text-gray-700 mb-3 flex items-center">
                                      <ShoppingBag size={16} className="mr-2 text-green-600" />
                                      Actividad
                                    </h4>
                                    <div className="space-y-2 text-sm">
                                      <div className="flex justify-between">
                                        <span className="text-gray-600">Órdenes:</span>
                                        <span className="font-bold text-green-600">{customer.total_orders || 0}</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-gray-600">Registrado:</span>
                                        <span className="text-gray-900">
                                          {new Date(customer.created_at).toLocaleDateString('es-AR')}
                                        </span>
                                      </div>
                                    </div>
                                  </div>

                                  {customer.address && (
                                    <div className="md:col-span-2 lg:col-span-3 bg-white p-5 rounded-xl shadow-sm border-2 border-gray-100">
                                      <h4 className="text-sm font-bold text-gray-700 mb-2">Dirección Completa</h4>
                                      <p className="text-gray-900">{customer.address}</p>
                                    </div>
                                  )}

                                  {customer.notes && (
                                    <div className="md:col-span-2 lg:col-span-3 bg-blue-50 p-5 rounded-xl border-2 border-blue-100">
                                      <h4 className="text-sm font-bold text-gray-700 mb-2">Notas</h4>
                                      <p className="text-gray-900 italic">"{customer.notes}"</p>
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
              <div className="mt-6 flex items-center justify-between bg-white rounded-xl shadow-lg px-6 py-4">
                <div className="text-sm text-gray-600">
                  Mostrando <span className="font-semibold">{startIndex + 1}</span> a{' '}
                  <span className="font-semibold">{Math.min(startIndex + itemsPerPage, processedCustomers.length)}</span> de{' '}
                  <span className="font-semibold">{processedCustomers.length}</span> clientes
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  
                  <div className="flex space-x-1">
                    {[...Array(totalPages)].map((_, i) => {
                      const page = i + 1;
                      if (page === 1 || page === totalPages || (page >= currentPage - 1 && page <= currentPage + 1)) {
                        return (
                          <button
                            key={page}
                            onClick={() => setCurrentPage(page)}
                            className={`px-4 py-2 rounded-lg font-medium transition-all ${
                              currentPage === page
                                ? 'bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow-lg'
                                : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                            }`}
                          >
                            {page}
                          </button>
                        );
                      } else if (page === currentPage - 2 || page === currentPage + 2) {
                        return <span key={page} className="px-2 text-gray-400">...</span>;
                      }
                      return null;
                    })}
                  </div>
                  
                  <button
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronRightIcon size={20} />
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
            onClose={() => {
              setShowModal(false);
              setSelectedCustomer(null);
            }}
            onSuccess={() => handleSuccess(modalMode)}
          />
        )}
      </div>
    </div>
  );
};

// Customer Modal Component
const CustomerModal = ({ mode, customer, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    name: customer?.name || '',
    phone: customer?.phone || '',
    email: customer?.email || '',
    address: customer?.address || '',
    city: customer?.city || '',
    province: customer?.province || '',
    postal_code: customer?.postal_code || '',
    notes: customer?.notes || ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (mode === 'create') {
        await orderService.createCustomer(formData);
      } else {
        await orderService.updateCustomer(customer.id, formData);
      }
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.error || 'Error al guardar cliente');
    } finally {
      setLoading(false);
    }
  };

  const isViewMode = mode === 'view';
  const title = mode === 'create' ? 'Nuevo Cliente' : mode === 'edit' ? 'Editar Cliente' : 'Detalles del Cliente';

  return (
    <div 
      className="fixed inset-0 flex items-center justify-center p-4 z-50"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.4)' }}
      onClick={onClose}
    >
      <div 
        className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden shadow-2xl transform transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-orange-500 to-orange-600 p-6 text-white">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-3xl font-bold mb-2">{title}</h2>
              {isViewMode && customer && (
                <p className="text-orange-100 text-sm">
                  Registrado el {new Date(customer.created_at).toLocaleDateString('es-AR', {
                    day: '2-digit',
                    month: 'long',
                    year: 'numeric'
                  })}
                </p>
              )}
            </div>
            <button 
              onClick={onClose} 
              className="p-2 hover:bg-white/20 rounded-lg transition-colors"
            >
              <X size={24} />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="overflow-y-auto max-h-[calc(90vh-180px)] p-6">
          {error && (
            <div className="mb-6 p-4 bg-red-50 border-2 border-red-200 rounded-xl flex items-center space-x-3">
              <AlertCircle className="text-red-600 flex-shrink-0" size={20} />
              <span className="text-sm text-red-800 font-medium">{error}</span>
            </div>
          )}

          {isViewMode ? (
            /* View Mode */
            <div className="space-y-6">
              {/* Customer Info Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-5 bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl border-2 border-orange-200">
                  <label className="text-sm font-semibold text-gray-600 block mb-2">Nombre</label>
                  <p className="text-gray-900 font-semibold text-lg">{customer.name}</p>
                </div>
                <div className="p-5 bg-white rounded-xl border-2 border-gray-200">
                  <label className="text-sm font-semibold text-gray-600 block mb-2">Email</label>
                  <p className="text-gray-900">{customer.email || '-'}</p>
                </div>
                <div className="p-5 bg-white rounded-xl border-2 border-gray-200">
                  <label className="text-sm font-semibold text-gray-600 block mb-2">Teléfono</label>
                  <p className="text-gray-900">{customer.phone || '-'}</p>
                </div>
                <div className="p-5 bg-white rounded-xl border-2 border-gray-200">
                  <label className="text-sm font-semibold text-gray-600 block mb-2">Ciudad</label>
                  <p className="text-gray-900">{customer.city || '-'}</p>
                </div>
                <div className="p-5 bg-white rounded-xl border-2 border-gray-200">
                  <label className="text-sm font-semibold text-gray-600 block mb-2">Provincia</label>
                  <p className="text-gray-900">{customer.province || '-'}</p>
                </div>
                <div className="p-5 bg-white rounded-xl border-2 border-gray-200">
                  <label className="text-sm font-semibold text-gray-600 block mb-2">Código Postal</label>
                  <p className="text-gray-900">{customer.postal_code || '-'}</p>
                </div>
                <div className="md:col-span-2 p-5 bg-white rounded-xl border-2 border-gray-200">
                  <label className="text-sm font-semibold text-gray-600 block mb-2">Dirección</label>
                  <p className="text-gray-900">{customer.address || '-'}</p>
                </div>
                {customer.notes && (
                  <div className="md:col-span-2 p-5 bg-blue-50 rounded-xl border-2 border-blue-200">
                    <label className="text-sm font-semibold text-gray-600 block mb-2">Notas</label>
                    <p className="text-gray-900 italic">"{customer.notes}"</p>
                  </div>
                )}
              </div>

              {/* Stats */}
              <div className="p-6 bg-gradient-to-br from-green-50 to-green-100 rounded-xl border-2 border-green-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="p-3 bg-green-500 rounded-xl">
                      <ShoppingBag className="text-white" size={24} />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-600">Total de Órdenes</p>
                      <p className="text-3xl font-bold text-green-700">{customer.total_orders || 0}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-600">Registrado</p>
                    <p className="text-sm text-gray-900">
                      {new Date(customer.created_at).toLocaleDateString('es-AR')}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Create/Edit Form */
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Nombre <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all"
                    required
                    placeholder="Nombre completo"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Teléfono</label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all"
                    placeholder="1234567890"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all"
                    placeholder="cliente@example.com"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Ciudad</label>
                  <input
                    type="text"
                    value={formData.city}
                    readOnly
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl bg-gray-50 cursor-not-allowed"
                    placeholder="Se autocompletará"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Provincia</label>
                  <input
                    type="text"
                    value={formData.province}
                    readOnly
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl bg-gray-50 cursor-not-allowed"
                    placeholder="Se autocompletará"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Código Postal</label>
                  <input
                    type="text"
                    value={formData.postal_code}
                    readOnly
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl bg-gray-50 cursor-not-allowed"
                    placeholder="Se autocompletará"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Dirección <span className="text-xs text-gray-500">(comienza a escribir para autocompletar)</span>
                  </label>
                  <AddressAutocomplete
                    value={formData.address}
                    onChange={(value) => setFormData({ ...formData, address: value })}
                    onAddressSelect={(addressData) => {
                      setFormData({
                        ...formData,
                        address: addressData.formatted_address,
                        city: addressData.city,
                        province: addressData.province,
                        postal_code: addressData.postal_code,
                        latitude: addressData.latitude,
                        longitude: addressData.longitude
                      });
                    }}
                    placeholder="Ej: Av. Corrientes 1234, CABA"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Notas</label>
                  <textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all"
                    rows="3"
                    placeholder="Información adicional sobre el cliente..."
                  />
                </div>
              </div>

              <div className="flex space-x-3 pt-6 mt-6 border-t-2 border-gray-100">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold transition-all"
                  disabled={loading}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 px-6 py-3 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white rounded-xl font-semibold shadow-lg disabled:opacity-50 transition-all"
                  disabled={loading}
                >
                  {loading ? (
                    <span className="flex items-center justify-center space-x-2">
                      <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                      <span>Guardando...</span>
                    </span>
                  ) : (
                    mode === 'create' ? 'Crear Cliente' : 'Guardar Cambios'
                  )}
                </button>
              </div>
            </form>
          )}

          {/* View Mode Footer */}
          {isViewMode && (
            <div className="flex justify-end pt-6 border-t-2 border-gray-100">
              <button 
                onClick={onClose} 
                className="px-6 py-3 bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-700 hover:to-gray-800 text-white rounded-xl font-semibold shadow-lg transition-all"
              >
                Cerrar
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SellerCustomers;