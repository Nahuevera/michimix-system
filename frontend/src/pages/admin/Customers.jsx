import { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Edit, 
  Eye,
  Download,
  MapPin,
  Phone,
  Mail,
  User,
  ShoppingBag,
  TrendingUp,
  Users as UsersIcon,
  X,
  Calendar,
  FileText,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronRight as ChevronRightIcon,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { orderService } from '../../services/api';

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

  const [stats, setStats] = useState({
    total: 0,
    withOrders: 0,
    newThisMonth: 0
  });

  useEffect(() => {
    loadCustomers();
  }, [pagination.page]);

  useEffect(() => {
    setPagination(prev => ({ ...prev, page: 1 }));
    if (!searchTerm) {
      loadCustomers();
    }
  }, [searchTerm]);

  const loadCustomers = async () => {
    try {
      setLoading(true);
      
      if (searchTerm) {
        const results = await orderService.searchCustomers(searchTerm);
        setCustomers(results);
        setPagination(prev => ({ ...prev, total: results.length, totalPages: 1 }));
      } else {
        const data = await orderService.getCustomers({
          page: pagination.page,
          limit: pagination.limit
        });
        setCustomers(data.customers || []);
        setPagination(prev => ({ 
          ...prev, 
          total: data.pagination?.total || 0,
          totalPages: data.pagination?.totalPages || 0
        }));
      }

      await loadStats();
    } catch (error) {
      console.error('Error loading customers:', error);
      showToast('Error al cargar clientes', 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const allData = await orderService.getCustomers({ page: 1, limit: 1000 });
      const allCustomers = allData.customers || [];
      
      const now = new Date();
      const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      
      const newThisMonth = allCustomers.filter(c => 
        new Date(c.created_at) >= firstDayOfMonth
      ).length;

      const withOrders = allCustomers.filter(c => c.total_orders > 0).length;

      setStats({
        total: allCustomers.length,
        withOrders,
        newThisMonth
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    }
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

  const handleModalClose = () => {
    setShowModal(false);
    setSelectedCustomer(null);
  };

  const handleSuccess = () => {
    setShowModal(false);
    setSelectedCustomer(null);
    loadCustomers();
    showToast(
      modalMode === 'create' ? 'Cliente creado exitosamente' : 'Cliente actualizado exitosamente',
      'success'
    );
  };

  const handleExportCSV = () => {
    if (customers.length === 0) return;

    const headers = ['Nombre', 'Email', 'Teléfono', 'Ciudad', 'Provincia', 'Total Órdenes', 'Fecha Registro'];
    const csvData = customers.map(customer => [
      customer.name,
      customer.email || '',
      customer.phone || '',
      customer.city || '',
      customer.province || '',
      customer.total_orders || 0,
      new Date(customer.created_at).toLocaleDateString()
    ]);

    const csv = [
      headers.join(','),
      ...csvData.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `clientes-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  // Aplicar ordenamiento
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
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-indigo-50 to-gray-50">
      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-6 right-6 ${
          toast.type === 'success' 
            ? 'bg-gradient-to-r from-green-500 to-green-600' 
            : 'bg-gradient-to-r from-red-500 to-red-600'
        } text-white px-6 py-4 rounded-xl shadow-2xl flex items-center space-x-3 z-50 animate-slide-up`}>
          {toast.type === 'success' ? (
            <div className="p-2 bg-white/20 rounded-lg">
              <CheckCircle size={24} />
            </div>
          ) : (
            <div className="p-2 bg-white/20 rounded-lg">
              <AlertCircle size={24} />
            </div>
          )}
          <span className="font-medium flex-1">{toast.message}</span>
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
                <div className="p-2 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-lg shadow-lg">
                  <UsersIcon className="text-white" size={24} />
                </div>
                <h1 className="text-3xl sm:text-4xl font-bold text-gray-900">Clientes</h1>
              </div>
              <p className="text-gray-600 ml-14">
                Gestión de clientes • {stats.total} clientes registrados
              </p>
            </div>
            <button
              onClick={handleCreate}
              className="flex items-center justify-center space-x-2 px-6 py-3 bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white rounded-xl font-medium transition-all transform hover:scale-105 shadow-lg"
            >
              <Plus size={20} />
              <span>Nuevo Cliente</span>
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 mb-8">
          <div className="relative overflow-hidden rounded-2xl bg-white shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-500 to-indigo-600 opacity-5"></div>
            <div className="relative p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="p-3 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-600 shadow-lg">
                  <UsersIcon size={24} className="text-white" />
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600 mb-2">Total Clientes</p>
                <p className="text-3xl md:text-4xl font-bold text-gray-900">{stats.total}</p>
              </div>
            </div>
            <div className="h-1 bg-gradient-to-r from-indigo-500 to-indigo-600"></div>
          </div>

          <div className="relative overflow-hidden rounded-2xl bg-white shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
            <div className="absolute inset-0 bg-gradient-to-br from-green-500 to-green-600 opacity-5"></div>
            <div className="relative p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="p-3 rounded-xl bg-gradient-to-br from-green-500 to-green-600 shadow-lg">
                  <ShoppingBag size={24} className="text-white" />
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600 mb-2">Con Órdenes</p>
                <p className="text-3xl md:text-4xl font-bold text-gray-900">{stats.withOrders}</p>
              </div>
            </div>
            <div className="h-1 bg-gradient-to-r from-green-500 to-green-600"></div>
          </div>

          <div className="relative overflow-hidden rounded-2xl bg-white shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 sm:col-span-2 lg:col-span-1">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500 to-blue-600 opacity-5"></div>
            <div className="relative p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 shadow-lg">
                  <TrendingUp size={24} className="text-white" />
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600 mb-2">Nuevos este Mes</p>
                <p className="text-3xl md:text-4xl font-bold text-gray-900">{stats.newThisMonth}</p>
              </div>
            </div>
            <div className="h-1 bg-gradient-to-r from-blue-500 to-blue-600"></div>
          </div>
        </div>

        {/* Search and Actions */}
        <div className="mb-6 space-y-4">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por nombre, email o teléfono..."
              className="w-full pl-12 pr-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all shadow-sm"
            />
          </div>

          <div className="flex justify-end">
            <button
              onClick={handleExportCSV}
              className="flex items-center space-x-2 px-6 py-3 bg-white hover:bg-gray-50 border-2 border-gray-200 rounded-xl font-medium text-gray-700 transition-all transform hover:scale-105"
              disabled={customers.length === 0}
            >
              <Download size={18} />
              <span>Exportar CSV</span>
            </button>
          </div>
        </div>

        {/* Customers Table */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <div className="relative">
                <div className="animate-spin rounded-full h-16 w-16 border-4 border-gray-200 mx-auto"></div>
                <div className="animate-spin rounded-full h-16 w-16 border-4 border-indigo-600 border-t-transparent absolute top-0 left-1/2 transform -translate-x-1/2"></div>
              </div>
              <p className="mt-6 text-gray-600 font-medium">Cargando clientes...</p>
            </div>
          </div>
        ) : processedCustomers.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl shadow-lg">
            <UsersIcon className="mx-auto text-gray-300 mb-4" size={64} />
            <p className="text-xl font-semibold text-gray-900 mb-2">
              {searchTerm ? 'No se encontraron resultados' : 'No hay clientes registrados'}
            </p>
            <p className="text-gray-500 mb-6">
              {searchTerm ? 'Intenta con otros términos de búsqueda' : 'Crea tu primer cliente para comenzar'}
            </p>
            {!searchTerm && (
              <button
                onClick={handleCreate}
                className="inline-flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white rounded-xl font-medium transition-all shadow-lg"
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
                    {processedCustomers.map((customer) => {
                      const isExpanded = expandedRow === customer.id;
                      
                      return (
                        <>
                          <tr key={customer.id} className="hover:bg-gray-50 transition-colors">
                            {/* Expand Button */}
                            <td className="px-6 py-4">
                              <button
                                onClick={() => setExpandedRow(isExpanded ? null : customer.id)}
                                className="p-1 hover:bg-gray-200 rounded transition-colors"
                              >
                                {isExpanded ? <ChevronDown size={18} /> : <ChevronRightIcon size={18} />}
                              </button>
                            </td>

                            {/* Customer Name */}
                            <td className="px-6 py-4">
                              <div className="flex items-center space-x-3">
                                <div className="flex-shrink-0 h-10 w-10 bg-gradient-to-br from-indigo-100 to-purple-100 rounded-full flex items-center justify-center">
                                  <User className="text-indigo-600" size={20} />
                                </div>
                                <div>
                                  <p className="font-semibold text-gray-900">{customer.name}</p>
                                </div>
                              </div>
                            </td>

                            {/* Contact */}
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

                            {/* Location */}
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

                            {/* Total Orders */}
                            <td className="px-6 py-4 text-center">
                              <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${
                                (customer.total_orders || 0) > 0 
                                  ? 'bg-green-100 text-green-700' 
                                  : 'bg-gray-100 text-gray-600'
                              }`}>
                                {customer.total_orders || 0}
                              </span>
                            </td>

                            {/* Created Date */}
                            <td className="px-6 py-4">
                              <span className="text-sm text-gray-600">
                                {new Date(customer.created_at).toLocaleDateString('es-AR', {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric'
                                })}
                              </span>
                            </td>

                            {/* Actions */}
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
                                  className="p-2 bg-indigo-100 hover:bg-indigo-200 text-indigo-700 rounded-lg transition-colors"
                                  title="Editar"
                                >
                                  <Edit size={16} />
                                </button>
                              </div>
                            </td>
                          </tr>

                          {/* Expanded Row */}
                          {isExpanded && (
                            <tr className="bg-gradient-to-r from-gray-50 to-indigo-50">
                              <td colSpan="7" className="px-6 py-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                  <div className="bg-white p-5 rounded-xl shadow-sm border-2 border-gray-100">
                                    <h4 className="text-sm font-bold text-gray-700 mb-3 flex items-center">
                                      <User size={16} className="mr-2 text-indigo-600" />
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
            {!searchTerm && pagination.totalPages > 1 && (
              <div className="mt-6 flex items-center justify-between bg-white rounded-xl shadow-lg px-6 py-4">
                <div className="text-sm text-gray-600">
                  Mostrando <span className="font-semibold">{((pagination.page - 1) * pagination.limit) + 1}</span> a{' '}
                  <span className="font-semibold">{Math.min(pagination.page * pagination.limit, pagination.total)}</span> de{' '}
                  <span className="font-semibold">{pagination.total}</span> clientes
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
                    disabled={pagination.page === 1}
                    className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  
                  <div className="flex space-x-1">
                    {[...Array(pagination.totalPages)].map((_, i) => {
                      const page = i + 1;
                      if (page === 1 || page === pagination.totalPages || (page >= pagination.page - 1 && page <= pagination.page + 1)) {
                        return (
                          <button
                            key={page}
                            onClick={() => setPagination(prev => ({ ...prev, page }))}
                            className={`px-4 py-2 rounded-lg font-medium transition-all ${
                              pagination.page === page
                                ? 'bg-gradient-to-r from-indigo-500 to-indigo-600 text-white shadow-lg'
                                : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                            }`}
                          >
                            {page}
                          </button>
                        );
                      } else if (page === pagination.page - 2 || page === pagination.page + 2) {
                        return <span key={page} className="px-2 text-gray-400">...</span>;
                      }
                      return null;
                    })}
                  </div>
                  
                  <button
                    onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
                    disabled={pagination.page >= pagination.totalPages}
                    className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <ChevronRight size={20} />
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
            onClose={handleModalClose}
            onSuccess={handleSuccess}
          />
        )}
      </div>
    </div>
  );
};

// Customer Modal Component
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
  const [customerOrders, setCustomerOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  useEffect(() => {
    if (mode === 'view' && customer) {
      loadCustomerOrders();
    }
  }, [mode, customer]);

  const loadCustomerOrders = async () => {
    try {
      setLoadingOrders(true);
      const data = await orderService.getOrders({ customer_id: customer.id });
      setCustomerOrders(data.orders || []);
    } catch (error) {
      console.error('Error loading orders:', error);
    } finally {
      setLoadingOrders(false);
    }
  };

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
        <div className="bg-gradient-to-r from-indigo-500 to-purple-600 p-6 text-white">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-3xl font-bold mb-2">{title}</h2>
              {isViewMode && customer && (
                <p className="text-indigo-100 text-sm">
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
                <div className="p-5 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-xl border-2 border-indigo-200">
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

              {/* Orders History */}
              <div className="border-t-2 border-gray-200 pt-6">
                <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center space-x-2">
                  <ShoppingBag className="text-indigo-500" size={24} />
                  <span>Historial de Órdenes ({customerOrders.length})</span>
                </h3>
                {loadingOrders ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-600 border-t-transparent mx-auto"></div>
                    <p className="text-sm text-gray-600 mt-2">Cargando órdenes...</p>
                  </div>
                ) : customerOrders.length === 0 ? (
                  <div className="text-center py-12 bg-gray-50 rounded-xl border-2 border-gray-200">
                    <FileText className="mx-auto text-gray-300 mb-3" size={48} />
                    <p className="text-gray-500">No hay órdenes registradas</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {customerOrders.map((order) => (
                      <div 
                        key={order.id} 
                        className="p-5 bg-white border-2 border-gray-200 rounded-xl hover:border-indigo-300 transition-colors"
                      >
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <p className="font-semibold text-gray-900 mb-1">{order.order_number}</p>
                            <div className="flex items-center space-x-2 text-sm text-gray-600">
                              <Calendar size={14} />
                              <span>{new Date(order.created_at).toLocaleDateString('es-AR')}</span>
                            </div>
                          </div>
                          <div className="text-right ml-4">
                            <p className="text-xl font-bold text-indigo-600 mb-1">
                              ${parseFloat(order.total).toLocaleString('es-AR')}
                            </p>
                            <span className={`text-xs px-3 py-1.5 rounded-full font-bold ${
                              order.status === 'ENTREGADO' ? 'bg-green-500 text-white' :
                              order.status === 'PENDIENTE' ? 'bg-yellow-500 text-white' :
                              'bg-blue-500 text-white'
                            }`}>
                              {order.status}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Create/Edit Form */
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Nombre *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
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
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                    placeholder="1234567890"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                    placeholder="cliente@example.com"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Ciudad</label>
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                    placeholder="Buenos Aires"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Provincia</label>
                  <input
                    type="text"
                    value={formData.province}
                    onChange={(e) => setFormData({ ...formData, province: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                    placeholder="Buenos Aires"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Código Postal</label>
                  <input
                    type="text"
                    value={formData.postal_code}
                    onChange={(e) => setFormData({ ...formData, postal_code: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                    placeholder="1900"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Dirección</label>
                  <input
                    type="text"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                    placeholder="Calle 123, Número 456"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Notas</label>
                  <textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                    rows="3"
                    placeholder="Notas adicionales..."
                  />
                </div>
              </div>

              <div className="flex space-x-3 pt-6 border-t-2 border-gray-100">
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
                  className="flex-1 px-6 py-3 bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white rounded-xl font-semibold shadow-lg disabled:opacity-50 transition-all"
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

export default Customers;