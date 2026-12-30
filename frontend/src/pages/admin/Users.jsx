import { useState, useEffect } from 'react';
import {
  Plus, Search, Edit, Trash2, Shield, User as UserIcon,
  Mail, Calendar, Lock, CheckCircle, XCircle, Eye, EyeOff,
  X, Users as UsersIcon, Briefcase, Truck, AlertCircle,
  RefreshCw, ChevronDown, ChevronRight, ArrowUpDown, ArrowUp, ArrowDown
} from 'lucide-react';
import { authService } from '../../services/api';
import { logger } from '../../utils/logger';
import AddressAutocomplete from '../../components/AddressAutocomplete';

const Users = () => {
  const [users, setUsers]               = useState([]);
  const [loading, setLoading]           = useState(true);
  const [searchTerm, setSearchTerm]     = useState('');
  const [filterRole, setFilterRole]     = useState('all');
  const [showModal, setShowModal]       = useState(false);
  const [modalMode, setModalMode]       = useState('create');
  const [selectedUser, setSelectedUser] = useState(null);
  const [toast, setToast]               = useState(null);
  const [expandedRow, setExpandedRow]   = useState(null);
  const [sortConfig, setSortConfig]     = useState({ key: 'created_at', direction: 'desc' });
  const [confirmModal, setConfirmModal] = useState(null);
  // ✅ Sin logistics
  const [stats, setStats] = useState({ total: 0, admins: 0, sellers: 0, factory: 0 });

  useEffect(() => { loadUsers(); }, []);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const response = await authService.getUsers();
      const allUsers = response.data.users || [];
      setUsers(allUsers);
      setStats({
        total:   allUsers.length,
        admins:  allUsers.filter(u => u.role === 'ADMIN').length,
        sellers: allUsers.filter(u => u.role === 'SELLER').length,
        factory: allUsers.filter(u => u.role === 'FACTORY').length,
      });
    } catch (error) {
      logger.error('Error loading users:', error);
      showToast('Error al cargar usuarios', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate    = () => { setSelectedUser(null); setModalMode('create'); setShowModal(true); };
  const handleEdit      = (user) => { setSelectedUser(user); setModalMode('edit'); setShowModal(true); };

  const handleDeleteClick = (user) => {
    setConfirmModal({
      title:        '¿Desactivar Usuario?',
      message:      `¿Estás seguro de desactivar a ${user.email}? El usuario no podrá acceder al sistema.`,
      icon:         <AlertCircle className="text-red-500" size={48} />,
      confirmText:  'Desactivar',
      confirmColor: 'bg-gradient-to-r from-red-500 to-red-600',
      onConfirm:    () => handleDeleteConfirm(user.id)
    });
  };

  const handleDeleteConfirm = async (userId) => {
    try {
      await authService.deleteUser(userId);
      showToast('Usuario desactivado exitosamente', 'success');
      setConfirmModal(null);
      loadUsers();
    } catch (error) {
      logger.error('Error deactivating user:', error);
      showToast(error.response?.data?.error?.message || 'Error al desactivar usuario', 'error');
      setConfirmModal(null);
    }
  };

  const handleSuccess = () => { setShowModal(false); setSelectedUser(null); loadUsers(); };

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const handleSort = (key) => {
    setSortConfig({ key, direction: sortConfig.key === key && sortConfig.direction === 'asc' ? 'desc' : 'asc' });
  };

  const getRoleConfig = (role) => ({
    ADMIN:   { gradient: 'from-red-500 to-red-600',      bg: 'from-red-50 to-red-100',      icon: Shield,    label: 'Administrador' },
    SELLER:  { gradient: 'from-blue-500 to-blue-600',    bg: 'from-blue-50 to-blue-100',    icon: Briefcase, label: 'Vendedor'      },
    FACTORY: { gradient: 'from-purple-500 to-purple-600', bg: 'from-purple-50 to-purple-100', icon: UserIcon, label: 'Fábrica'      },
  }[role] || { gradient: 'from-blue-500 to-blue-600', bg: 'from-blue-50 to-blue-100', icon: Briefcase, label: 'Vendedor' });

  let processedUsers = users.filter(user =>
    user.email.toLowerCase().includes(searchTerm.toLowerCase()) &&
    (filterRole === 'all' || user.role === filterRole)
  );

  if (sortConfig.key) {
    processedUsers = [...processedUsers].sort((a, b) => {
      let aValue = a[sortConfig.key];
      let bValue = b[sortConfig.key];
      if (['created_at', 'last_login'].includes(sortConfig.key)) { aValue = new Date(aValue || 0); bValue = new Date(bValue || 0); }
      else if (typeof aValue === 'string') { aValue = aValue.toLowerCase(); bValue = bValue.toLowerCase(); }
      return aValue < bValue ? (sortConfig.direction === 'asc' ? -1 : 1)
           : aValue > bValue ? (sortConfig.direction === 'asc' ?  1 : -1) : 0;
    });
  }

  const SortableHeader = ({ column, label, className = '' }) => {
    const isSorted = sortConfig.key === column;
    return (
      <th className={`px-6 py-4 text-xs font-bold text-gray-700 uppercase tracking-wider cursor-pointer hover:bg-gray-200 transition-colors ${className}`}
        onClick={() => handleSort(column)}>
        <div className="flex items-center space-x-2">
          <span>{label}</span>
          {isSorted ? (sortConfig.direction === 'asc' ? <ArrowUp size={14} /> : <ArrowDown size={14} />) : <ArrowUpDown size={14} className="text-gray-400" />}
        </div>
      </th>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-red-50 to-gray-50">
      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-4 left-4 right-4 sm:left-auto sm:bottom-6 sm:right-6 sm:w-auto z-50 ${
          toast.type === 'success' ? 'bg-gradient-to-r from-green-500 to-green-600' : 'bg-gradient-to-r from-red-500 to-red-600'
        } text-white px-5 py-4 rounded-xl shadow-2xl flex items-center space-x-3`}>
          <div className="p-1.5 bg-white/20 rounded-lg">
            {toast.type === 'success' ? <CheckCircle size={22} /> : <AlertCircle size={22} />}
          </div>
          <span className="font-medium flex-1">{toast.message}</span>
          <button onClick={() => setToast(null)} className="p-1 hover:bg-white/20 rounded-lg"><X size={18} /></button>
        </div>
      )}

      {/* Confirm Modal */}
      {confirmModal && (
        <div className="fixed inset-0 flex items-end sm:items-center justify-center p-0 sm:p-4 z-50"
          style={{ backgroundColor: 'rgba(0,0,0,0.4)' }}
          onClick={() => setConfirmModal(null)}>
          <div className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex justify-center pt-3 sm:hidden"><div className="w-10 h-1 bg-gray-300 rounded-full" /></div>
            <div className="p-8 text-center">
              <div className="flex justify-center mb-6"><div className="p-4 bg-red-100 rounded-full">{confirmModal.icon}</div></div>
              <h3 className="text-2xl font-bold text-gray-900 mb-3">{confirmModal.title}</h3>
              <p className="text-gray-600 mb-8">{confirmModal.message}</p>
              <div className="flex space-x-3">
                <button onClick={() => setConfirmModal(null)}
                  className="flex-1 px-6 py-3 bg-gray-100 hover:bg-gray-200 rounded-xl font-semibold text-gray-700 transition-all">Cancelar</button>
                <button onClick={confirmModal.onConfirm}
                  className={`flex-1 px-6 py-3 ${confirmModal.confirmColor} text-white rounded-xl font-semibold transition-all shadow-lg`}>
                  {confirmModal.confirmText}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="px-4 sm:px-6 lg:px-8 py-6 sm:py-8 max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
            <div>
              <div className="flex items-center space-x-3 mb-2">
                <div className="p-2 bg-gradient-to-br from-red-500 to-red-600 rounded-lg shadow-lg">
                  <Shield className="text-white" size={24} />
                </div>
                <h1 className="text-2xl sm:text-4xl font-bold text-gray-900">Gestión de Usuarios</h1>
              </div>
              <p className="text-gray-600 ml-14 text-sm sm:text-base">Administra los accesos al sistema • {stats.total} usuarios</p>
            </div>
            <div className="flex space-x-3">
              <button onClick={loadUsers}
                className="flex items-center space-x-2 px-5 py-3 bg-white hover:bg-gray-50 border-2 border-gray-200 hover:border-red-300 rounded-xl font-medium text-gray-700 transition-all">
                <RefreshCw size={18} /><span>Actualizar</span>
              </button>
              <button onClick={handleCreate}
                className="flex items-center justify-center space-x-2 px-6 py-3 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-xl font-medium transition-all shadow-lg">
                <Plus size={18} /><span>Nuevo Usuario</span>
              </button>
            </div>
          </div>
        </div>

        {/* ✅ Stats Cards — 4 columnas, Total con clases hardcodeadas para que Tailwind no las purgue */}
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {/* Total — hardcoded para evitar purga de clases gray */}
          <div className="relative overflow-hidden rounded-2xl bg-white shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
            <div className="absolute inset-0 bg-gradient-to-br from-gray-500 to-gray-600 opacity-5" />
            <div className="relative p-4">
              <div className="p-2 rounded-lg bg-gradient-to-br from-gray-500 to-gray-600 shadow-md inline-block mb-2">
                <UsersIcon size={18} className="text-white" />
              </div>
              <p className="text-sm font-medium text-gray-600 mb-1">Total</p>
              <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
            </div>
            <div className="h-1 bg-gradient-to-r from-gray-500 to-gray-600" />
          </div>

          {/* Admins */}
          <div className="relative overflow-hidden rounded-2xl bg-white shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
            <div className="absolute inset-0 bg-gradient-to-br from-red-500 to-red-600 opacity-5" />
            <div className="relative p-4">
              <div className="p-2 rounded-lg bg-gradient-to-br from-red-500 to-red-600 shadow-md inline-block mb-2">
                <Shield size={18} className="text-white" />
              </div>
              <p className="text-sm font-medium text-gray-600 mb-1">Admins</p>
              <p className="text-2xl font-bold text-red-600">{stats.admins}</p>
            </div>
            <div className="h-1 bg-gradient-to-r from-red-500 to-red-600" />
          </div>

          {/* Vendedores */}
          <div className="relative overflow-hidden rounded-2xl bg-white shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500 to-blue-600 opacity-5" />
            <div className="relative p-4">
              <div className="p-2 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 shadow-md inline-block mb-2">
                <Briefcase size={18} className="text-white" />
              </div>
              <p className="text-sm font-medium text-gray-600 mb-1">Vendedores</p>
              <p className="text-2xl font-bold text-blue-600">{stats.sellers}</p>
            </div>
            <div className="h-1 bg-gradient-to-r from-blue-500 to-blue-600" />
          </div>

          {/* Fábrica */}
          <div className="relative overflow-hidden rounded-2xl bg-white shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
            <div className="absolute inset-0 bg-gradient-to-br from-purple-500 to-purple-600 opacity-5" />
            <div className="relative p-4">
              <div className="p-2 rounded-lg bg-gradient-to-br from-purple-500 to-purple-600 shadow-md inline-block mb-2">
                <UserIcon size={18} className="text-white" />
              </div>
              <p className="text-sm font-medium text-gray-600 mb-1">Fábrica</p>
              <p className="text-2xl font-bold text-purple-600">{stats.factory}</p>
            </div>
            <div className="h-1 bg-gradient-to-r from-purple-500 to-purple-600" />
          </div>
        </div>

        {/* Search and Filter */}
        <div className="mb-6 flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input type="text" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por email..."
              className="w-full pl-12 pr-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all shadow-sm" />
          </div>
          {/* ✅ Sin opción Logística */}
          <select value={filterRole} onChange={(e) => setFilterRole(e.target.value)}
            className="px-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent shadow-sm font-medium text-gray-700">
            <option value="all">Todos los roles</option>
            <option value="ADMIN">Administradores</option>
            <option value="SELLER">Vendedores</option>
            <option value="FACTORY">Fábrica</option>
          </select>
        </div>

        {/* Table */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="relative">
              <div className="animate-spin rounded-full h-16 w-16 border-4 border-gray-200 mx-auto" />
              <div className="animate-spin rounded-full h-16 w-16 border-4 border-red-600 border-t-transparent absolute top-0 left-1/2 -translate-x-1/2" />
            </div>
          </div>
        ) : processedUsers.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl shadow-lg">
            <UserIcon className="mx-auto text-gray-300 mb-4" size={64} />
            <p className="text-xl font-semibold text-gray-900 mb-2">
              {searchTerm || filterRole !== 'all' ? 'No se encontraron usuarios' : 'No hay usuarios registrados'}
            </p>
            <p className="text-gray-500 mb-6">
              {searchTerm || filterRole !== 'all' ? 'Intenta con otros filtros' : 'Crea tu primer usuario'}
            </p>
            {!searchTerm && filterRole === 'all' && (
              <button onClick={handleCreate}
                className="inline-flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-xl font-medium shadow-lg">
                <Plus size={20} /><span>Crear Primer Usuario</span>
              </button>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gradient-to-r from-gray-50 to-gray-100 border-b-2 border-gray-200">
                  <tr>
                    <th className="px-6 py-4 w-12" />
                    <SortableHeader column="email"      label="Email"         className="text-left" />
                    <SortableHeader column="role"       label="Rol"           className="text-left" />
                    <SortableHeader column="last_login" label="Último Acceso" className="text-left" />
                    <SortableHeader column="created_at" label="Registrado"    className="text-left" />
                    <th className="px-6 py-4 text-center text-xs font-bold text-gray-700 uppercase">Estado</th>
                    <th className="px-6 py-4 text-center text-xs font-bold text-gray-700 uppercase">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {processedUsers.map((user) => {
                    const roleConfig = getRoleConfig(user.role);
                    const RoleIcon   = roleConfig.icon;
                    const isExpanded = expandedRow === user.id;

                    return (
                      <>
                        <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-4">
                            <button onClick={() => setExpandedRow(isExpanded ? null : user.id)}
                              className="p-1 hover:bg-gray-200 rounded transition-colors">
                              {isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                            </button>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center space-x-3">
                              <div className={`h-10 w-10 bg-gradient-to-br ${roleConfig.bg} rounded-full flex items-center justify-center border-2 border-gray-100`}>
                                <UserIcon className="text-gray-700" size={18} />
                              </div>
                              <p className="font-semibold text-gray-900">{user.email}</p>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center space-x-2 px-3 py-1 rounded-lg text-xs font-bold text-white bg-gradient-to-r ${roleConfig.gradient}`}>
                              <RoleIcon size={13} /><span>{roleConfig.label}</span>
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            {user.last_login ? (
                              <span className="text-sm text-gray-600">
                                {new Date(user.last_login).toLocaleDateString('es-AR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                              </span>
                            ) : <span className="text-sm text-gray-400">Nunca</span>}
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-sm text-gray-600">
                              {new Date(user.created_at).toLocaleDateString('es-AR', { day: '2-digit', month: 'short', year: 'numeric' })}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-center">
                            {user.active ? (
                              <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full bg-green-100 text-green-700 text-xs font-bold">
                                <CheckCircle size={13} /><span>Activo</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full bg-red-100 text-red-700 text-xs font-bold">
                                <XCircle size={13} /><span>Inactivo</span>
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center justify-center space-x-2">
                              <button onClick={() => handleEdit(user)} className="p-2 bg-blue-100 hover:bg-blue-200 text-blue-700 rounded-lg transition-colors" title="Editar"><Edit size={16} /></button>
                              <button onClick={() => handleDeleteClick(user)} className="p-2 bg-red-100 hover:bg-red-200 text-red-700 rounded-lg transition-colors" title="Desactivar"><Trash2 size={16} /></button>
                            </div>
                          </td>
                        </tr>

                        {isExpanded && (
                          <tr className="bg-gradient-to-r from-gray-50 to-red-50">
                            <td colSpan="7" className="px-6 py-6">
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div className="bg-white p-5 rounded-xl shadow-sm border-2 border-gray-100">
                                  <h4 className="text-sm font-bold text-gray-700 mb-3 flex items-center">
                                    <UserIcon size={16} className="mr-2 text-red-600" />Datos Personales
                                  </h4>
                                  <div className="space-y-2 text-sm">
                                    <div className="flex justify-between"><span className="text-gray-600">Nombre:</span><span className="font-semibold text-gray-900">{user.first_name && user.last_name ? `${user.first_name} ${user.last_name}` : '-'}</span></div>
                                    <div className="flex justify-between"><span className="text-gray-600">DNI:</span><span>{user.dni || '-'}</span></div>
                                    <div className="flex justify-between"><span className="text-gray-600">Teléfono:</span><span>{user.phone || '-'}</span></div>
                                    <div className="flex justify-between"><span className="text-gray-600">Dirección:</span><span className="text-right max-w-[150px] truncate">{user.address || '-'}</span></div>
                                  </div>
                                </div>
                                <div className="bg-white p-5 rounded-xl shadow-sm border-2 border-gray-100">
                                  <h4 className="text-sm font-bold text-gray-700 mb-3 flex items-center">
                                    <AlertCircle size={16} className="mr-2 text-orange-600" />Contacto de Emergencia
                                  </h4>
                                  <div className="space-y-2 text-sm">
                                    <div className="flex justify-between"><span className="text-gray-600">Nombre:</span><span>{user.emergency_contact_name || '-'}</span></div>
                                    <div className="flex justify-between"><span className="text-gray-600">Teléfono:</span><span>{user.emergency_contact_phone || '-'}</span></div>
                                  </div>
                                </div>
                                <div className="bg-white p-5 rounded-xl shadow-sm border-2 border-gray-100">
                                  <h4 className="text-sm font-bold text-gray-700 mb-3 flex items-center">
                                    <Shield size={16} className="mr-2 text-purple-600" />Acceso
                                  </h4>
                                  <div className="space-y-2 text-sm">
                                    <div className="flex justify-between"><span className="text-gray-600">Rol:</span><span>{getRoleConfig(user.role).label}</span></div>
                                    <div className="flex justify-between"><span className="text-gray-600">Registrado:</span><span>{new Date(user.created_at).toLocaleDateString('es-AR')}</span></div>
                                    <div className="flex justify-between"><span className="text-gray-600">Último acceso:</span><span>{user.last_login ? new Date(user.last_login).toLocaleDateString('es-AR') : 'Nunca'}</span></div>
                                    <div className="flex justify-between items-center">
                                      <span className="text-gray-600">Estado:</span>
                                      {user.active
                                        ? <span className="flex items-center space-x-1 text-green-600 font-bold text-xs"><CheckCircle size={12} /><span>Activo</span></span>
                                        : <span className="flex items-center space-x-1 text-red-600 font-bold text-xs"><XCircle size={12} /><span>Inactivo</span></span>}
                                    </div>
                                  </div>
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
        )}

        {showModal && (
          <UserModal
            mode={modalMode}
            user={selectedUser}
            onClose={() => { setShowModal(false); setSelectedUser(null); }}
            onSuccess={handleSuccess}
            showToast={showToast}
          />
        )}
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────
   USER MODAL
───────────────────────────────────────── */
const UserModal = ({ mode, user, onClose, onSuccess, showToast }) => {
  const [formData, setFormData] = useState({
    email: user?.email || '', password: '', role: user?.role || 'SELLER', active: user?.active ?? true,
    first_name: user?.first_name || '', last_name: user?.last_name || '',
    dni: user?.dni || '', address: user?.address || '', phone: user?.phone || '',
    emergency_contact_name: user?.emergency_contact_name || '',
    emergency_contact_phone: user?.emergency_contact_phone || '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading]           = useState(false);
  const [error, setError]               = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'create') {
        await authService.createUser(formData);
        showToast('✅ Usuario creado exitosamente', 'success');
      } else {
        const { email, password, ...updateData } = formData;
        await authService.updateUser(user.id, updateData);
        showToast('✅ Usuario actualizado exitosamente', 'success');
      }
      onSuccess();
    } catch (err) {
      logger.error('Error saving user:', err);
      setError(err.response?.data?.error?.message || 'Error al guardar usuario');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 flex items-end sm:items-center justify-center p-0 sm:p-4 z-50"
      style={{ backgroundColor: 'rgba(0,0,0,0.4)' }}
      onClick={onClose}>
      <div className="bg-white w-full sm:max-w-2xl rounded-t-2xl sm:rounded-2xl max-h-[93vh] overflow-hidden shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-center pt-3 sm:hidden flex-shrink-0"><div className="w-10 h-1 bg-gray-300 rounded-full" /></div>
        <div className="bg-gradient-to-r from-red-500 to-red-600 p-6 text-white flex-shrink-0">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-bold">{mode === 'create' ? 'Nuevo Usuario' : 'Editar Usuario'}</h2>
              <p className="text-red-100 text-sm mt-1">
                {mode === 'create' ? 'Completá todos los datos del nuevo usuario' : 'Modificar información del usuario'}
              </p>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-lg transition-colors"><X size={24} /></button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1" autoComplete="off">
          <div className="p-6 space-y-6">
            {error && (
              <div className="p-4 bg-red-50 border-2 border-red-200 rounded-xl flex items-center space-x-3">
                <AlertCircle className="text-red-600 flex-shrink-0" size={20} />
                <span className="text-sm text-red-800 font-medium">{error}</span>
              </div>
            )}

            {/* Datos Personales */}
            <div>
              <div className="flex items-center space-x-2 mb-4 pb-2 border-b-2 border-gray-100">
                <div className="p-1.5 bg-red-100 rounded-lg"><UserIcon size={14} className="text-red-600" /></div>
                <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wider">Datos Personales</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Nombre <span className="text-red-500">*</span></label>
                  <input type="text" value={formData.first_name} onChange={(e) => setFormData({...formData, first_name: e.target.value})}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all"
                    placeholder="Juan" required />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Apellido <span className="text-red-500">*</span></label>
                  <input type="text" value={formData.last_name} onChange={(e) => setFormData({...formData, last_name: e.target.value})}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all"
                    placeholder="Pérez" required />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">DNI</label>
                  <input type="number" value={formData.dni} onChange={(e) => setFormData({...formData, dni: e.target.value})}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all"
                    placeholder="12345678" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Teléfono</label>
                  <input type="number" value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all"
                    placeholder="1123456789" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Dirección <span className="text-xs text-gray-500">(comienza a escribir para autocompletar)</span>
                  </label>
                  <AddressAutocomplete
                    value={formData.address}
                    onChange={(value) => setFormData({...formData, address: value})}
                    onAddressSelect={(addressData) => setFormData({...formData, address: addressData.formatted_address})}
                    placeholder="Ej: Av. Corrientes 1234, CABA"
                  />
                </div>
              </div>
            </div>

            {/* Contacto de Emergencia */}
            <div>
              <div className="flex items-center space-x-2 mb-4 pb-2 border-b-2 border-gray-100">
                <div className="p-1.5 bg-orange-100 rounded-lg"><AlertCircle size={14} className="text-orange-600" /></div>
                <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wider">Contacto de Emergencia</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Nombre</label>
                  <input type="text" value={formData.emergency_contact_name} onChange={(e) => setFormData({...formData, emergency_contact_name: e.target.value})}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all"
                    placeholder="María Pérez" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Teléfono</label>
                  <input type="number" value={formData.emergency_contact_phone} onChange={(e) => setFormData({...formData, emergency_contact_phone: e.target.value})}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all"
                    placeholder="1187654321" />
                </div>
              </div>
            </div>

            {/* Rol y Acceso */}
            <div>
              <div className="flex items-center space-x-2 mb-4 pb-2 border-b-2 border-gray-100">
                <div className="p-1.5 bg-red-100 rounded-lg"><Shield size={14} className="text-red-600" /></div>
                <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wider">Rol y Acceso</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Tipo de Rol <span className="text-red-500">*</span></label>
                  {/* ✅ Sin Logística */}
                  <select value={formData.role} onChange={(e) => setFormData({...formData, role: e.target.value})}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all font-medium text-gray-700" required>
                    <option value="SELLER">Vendedor</option>
                    <option value="FACTORY">Fábrica</option>
                    <option value="ADMIN">Administrador</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Email <span className="text-red-500">*</span></label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    {/* autocomplete="off" es ignorado por Chrome; usar valor no reconocido lo evita */}
                    <input type="email" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})}
                      className="w-full pl-10 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all disabled:bg-gray-50 disabled:cursor-not-allowed disabled:text-gray-500"
                      placeholder="usuario@michimix.com" required disabled={mode === 'edit'}
                      autoComplete="new-email" />
                  </div>
                  {mode === 'edit' && <p className="text-xs text-gray-400 mt-1">El email no se puede modificar</p>}
                </div>

                {mode === 'create' && (
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Contraseña <span className="text-red-500">*</span></label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                      {/* new-password es el único valor que Chrome respeta para evitar autofill */}
                      <input type={showPassword ? 'text' : 'password'} value={formData.password}
                        onChange={(e) => setFormData({...formData, password: e.target.value})}
                        className="w-full pl-10 pr-12 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all"
                        placeholder="••••••••" required minLength={6}
                        autoComplete="new-password" />
                      <button type="button" onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors">
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                    <p className="text-xs text-gray-400 mt-1">Mínimo 6 caracteres</p>
                  </div>
                )}

                {mode === 'edit' && (
                  <div className="sm:col-span-2 p-4 bg-gray-50 rounded-xl border-2 border-gray-200">
                    <label className="flex items-center space-x-3 cursor-pointer">
                      <input type="checkbox" checked={formData.active}
                        onChange={(e) => setFormData({...formData, active: e.target.checked})}
                        className="w-5 h-5 text-red-600 rounded focus:ring-red-500 cursor-pointer" />
                      <div>
                        <span className="text-sm font-semibold text-gray-900">Usuario activo</span>
                        <p className="text-xs text-gray-500 mt-0.5">Los usuarios inactivos no podrán iniciar sesión</p>
                      </div>
                    </label>
                  </div>
                )}
              </div>

              {/* ✅ Leyenda de roles sin Logística */}
              <div className="mt-4 p-4 bg-gradient-to-br from-gray-50 to-red-50 rounded-xl border-2 border-gray-100">
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <p className="text-gray-600"><strong className="text-red-600">Admin:</strong> Acceso completo</p>
                  <p className="text-gray-600"><strong className="text-blue-600">Vendedor:</strong> Órdenes y clientes</p>
                  <p className="text-gray-600"><strong className="text-purple-600">Fábrica:</strong> Producción</p>
                </div>
              </div>
            </div>
          </div>

          {/* Buttons */}
          <div className="px-6 pb-6 pt-2 flex space-x-3 border-t-2 border-gray-100">
            <button type="button" onClick={onClose} disabled={loading}
              className="flex-1 px-6 py-3 bg-gray-100 hover:bg-gray-200 rounded-xl font-semibold text-gray-700 transition-all disabled:opacity-50">Cancelar</button>
            <button type="submit" disabled={loading}
              className="flex-1 px-6 py-3 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-xl font-semibold shadow-lg disabled:opacity-50 transition-all">
              {loading
                ? <span className="flex items-center justify-center space-x-2"><div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" /><span>Guardando...</span></span>
                : mode === 'create' ? 'Crear Usuario' : 'Guardar Cambios'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Users;