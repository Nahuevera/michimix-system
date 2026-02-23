import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { LogIn, AlertCircle, Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { logger } from '../../utils/logger';
import logo from '../../assets/logo.png';

const Login = () => {
  const [email, setEmail]           = useState('');
  const [password, setPassword]     = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError]           = useState('');
  const [loading, setLoading]       = useState(false);

  const { login }  = useAuth();
  const navigate   = useNavigate();

  const demoCredentials = {
    admin:   { email: 'admin@michimix.com',    password: 'admin123',    label: 'Admin',    color: 'text-rose-600',   dot: 'bg-rose-500',   icon: '👑' },
    factory: { email: 'fabrica@michimix.com',  password: 'fabrica123',  label: 'Fábrica',  color: 'text-violet-600', dot: 'bg-violet-500', icon: '🏭' },
    seller:  { email: 'vendedor@michimix.com', password: 'vendedor123', label: 'Vendedor', color: 'text-sky-600',    dot: 'bg-sky-500',    icon: '💼' },
  };

  const handleSubmit = async () => {
    setError('');
    setLoading(true);
    try {
      const result = await login(email, password);
      if (result.success) {
        const routes = { ADMIN: '/admin', SELLER: '/seller', FACTORY: '/factory', LOGISTICS: '/logistics' };
        navigate(routes[result.role] || '/admin');
      } else {
        setError(result.error || 'Error al iniciar sesión');
      }
    } catch (err) {
      logger.error('Login error:', err);
      setError('Error de conexión');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => { if (e.key === 'Enter') handleSubmit(); };

  const useDemoCredentials = (role) => {
    setEmail(demoCredentials[role].email);
    setPassword(demoCredentials[role].password);
    setError('');
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden"
      style={{ background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 40%, #e8f0fe 100%)' }}>

      {/* Soft background shapes */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 right-0 w-[500px] h-[500px] rounded-full opacity-30"
          style={{ background: 'radial-gradient(circle, #fce7f3 0%, transparent 70%)', transform: 'translate(30%, -30%)' }} />
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] rounded-full opacity-25"
          style={{ background: 'radial-gradient(circle, #dbeafe 0%, transparent 70%)', transform: 'translate(-30%, 30%)' }} />
        <div className="absolute top-1/2 left-1/2 w-[400px] h-[400px] rounded-full opacity-20"
          style={{ background: 'radial-gradient(circle, #ede9fe 0%, transparent 70%)', transform: 'translate(-50%, -50%)' }} />
      </div>

      <div className="w-full max-w-md relative z-10">

        {/* Card */}
        <div className="bg-white/80 backdrop-blur-md rounded-3xl p-8 sm:p-10"
          style={{ boxShadow: '0 8px 40px rgba(0,0,0,0.10), 0 1px 0 rgba(255,255,255,0.9) inset' }}>

          {/* Logo */}
          <div className="text-center mb-8">
            <div className="inline-flex justify-center items-center mb-3">
              <img src={logo} alt="MichiMix" className="h-20 w-auto object-contain drop-shadow-sm" />
            </div>
            <p className="text-sm font-semibold text-gray-400 tracking-widest uppercase">Sistema de Gestión</p>
          </div>

          {/* Error */}
          {error && (
            <div className="mb-5 p-3.5 bg-red-50 border border-red-200 rounded-2xl flex items-start gap-3">
              <AlertCircle className="text-red-500 mt-0.5 flex-shrink-0" size={18} />
              <p className="text-sm text-red-700 font-medium">{error}</p>
            </div>
          )}

          {/* Fields */}
          <div className="space-y-4 mb-6">
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">Correo electrónico</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="tu@michimix.com"
                  autoComplete="email"
                  className="w-full pl-10 pr-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-xl text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:border-rose-400 focus:bg-white transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">Contraseña</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="w-full pl-10 pr-12 py-3 bg-gray-50 border-2 border-gray-200 rounded-xl text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:border-rose-400 focus:bg-white transition-all"
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors">
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>
          </div>

          {/* Submit */}
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="w-full py-3.5 rounded-xl font-bold text-white text-sm tracking-wide transition-all disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            style={{
              background: loading ? '#fca5a5' : 'linear-gradient(135deg, #f43f5e 0%, #e11d48 100%)',
              boxShadow: loading ? 'none' : '0 4px 20px rgba(225,29,72,0.35)',
            }}
          >
            {loading ? (
              <><div className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" /><span>Iniciando sesión...</span></>
            ) : (
              <><LogIn size={18} /><span>Iniciar Sesión</span></>
            )}
          </button>

          {/* Divider */}
          <div className="flex items-center gap-3 my-6">
            <div className="flex-1 h-px bg-gray-200" />
            <span className="text-xs text-gray-400 font-medium">acceso rápido</span>
            <div className="flex-1 h-px bg-gray-200" />
          </div>

          {/* Demo buttons */}
          <div className="grid grid-cols-3 gap-2 mb-6">
            {Object.entries(demoCredentials).map(([role, cred]) => (
              <button
                key={role}
                type="button"
                onClick={() => useDemoCredentials(role)}
                className="flex flex-col items-center gap-1 py-2.5 px-2 rounded-xl border-2 border-gray-200 bg-gray-50 hover:bg-white hover:border-gray-300 transition-all group text-center"
                style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}
              >
                <span className="text-lg">{cred.icon}</span>
                <span className={`text-xs font-bold ${cred.color}`}>{cred.label}</span>
              </button>
            ))}
          </div>

          {/* Credentials info */}
          <div className="rounded-2xl overflow-hidden border border-gray-200"
            style={{ background: 'linear-gradient(135deg, #fafafa 0%, #f5f5f5 100%)' }}>
            <div className="px-4 py-2.5 border-b border-gray-200 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Credenciales de prueba</span>
            </div>
            <div className="divide-y divide-gray-100">
              {Object.entries(demoCredentials).map(([role, cred]) => (
                <div key={role} className="px-4 py-2.5 flex items-center gap-3">
                  <span className={`text-base font-bold ${cred.color} w-6`}>{cred.icon}</span>
                  <div className="min-w-0 flex-1">
                    <p className={`text-xs font-bold ${cred.color} mb-0.5`}>{cred.label}</p>
                    <p className="text-xs text-gray-500 font-mono truncate">{cred.email}</p>
                    <p className="text-xs text-gray-400 font-mono">{cred.password}</p>
                  </div>
                  <button
                    onClick={() => useDemoCredentials(role)}
                    className="flex-shrink-0 text-xs px-2.5 py-1 rounded-lg bg-white border border-gray-200 text-gray-600 hover:border-gray-300 hover:bg-gray-50 font-medium transition-all"
                  >
                    Usar
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-gray-400 font-medium">
          © 2026 MichiMix · Todos los derechos reservados
        </p>
      </div>
    </div>
  );
};

export default Login;