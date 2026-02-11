import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { LogIn, AlertCircle, Mail, Lock, Eye, EyeOff, Sparkles } from 'lucide-react';
import logo from '../../assets/logo.png';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { login } = useAuth();
  const navigate = useNavigate();

  // Credenciales de prueba
  const demoCredentials = {
    admin: {
      email: 'admin@michimix.com',
      password: 'admin123'
    },
    seller: {
      email: 'vendedor@michimix.com',
      password: 'vendedor123'
    },
     factory: {
    email: 'fabrica@michimix.com',
    password: 'fabrica123'
  }
  };

  const handleSubmit = async () => {
    setError('');
    setLoading(true);

    try {
      const result = await login(email, password);
      
      if (result.success) {
        // Redirigir según el rol del usuario
        switch (result.role) {
          case 'ADMIN':
            navigate('/admin');
            break;
          case 'SELLER':
            navigate('/seller');
            break;
          case 'FACTORY':
            navigate('/factory');
            break;
          case 'LOGISTICS':
            navigate('/logistics');
            break;
          default:
            // Si no tiene rol definido, ir al admin por defecto
            navigate('/admin');
        }
      } else {
        setError(result.error || 'Error al iniciar sesión');
      }
    } catch (err) {
      setError('Error de conexión');
      console.error('Login error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSubmit();
    }
  };

  // Usar credenciales de prueba
  const useDemoCredentials = (role = 'admin') => {
    setEmail(demoCredentials[role].email);
    setPassword(demoCredentials[role].password);
    setError('');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-600 via-primary-700 to-primary-900 p-4 relative overflow-hidden">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-primary-500 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-primary-400 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob animation-delay-2000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-primary-300 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob animation-delay-4000"></div>
      </div>

      <div className="w-full max-w-md relative z-10">
        {/* Card */}
        <div className="bg-white rounded-2xl shadow-2xl p-8 backdrop-blur-sm bg-opacity-95">
          {/* Logo */}
          <div className="text-center mb-8">
            <div className="flex justify-center mb-4">
              <img 
                src={logo} 
                alt="MichiMix Logo" 
                className="h-24 w-auto object-contain"
              />
            </div>
            <p className="text-gray-600 text-sm font-medium">Sistema de Gestión</p>
          </div>

          {/* Error Alert */}
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start space-x-3 animate-shake">
              <AlertCircle className="text-red-600 mt-0.5 flex-shrink-0" size={20} />
              <div className="flex-1">
                <p className="text-sm text-red-800 font-medium">{error}</p>
              </div>
            </div>
          )}

          {/* Form */}
          <div className="space-y-5">
            {/* Email Input */}
            <div className="group">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Correo Electrónico
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5 text-gray-400 group-focus-within:text-primary-500 transition-colors" />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onKeyPress={handleKeyPress}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all duration-200 placeholder-gray-400"
                  placeholder="tu@email.com"
                  autoComplete="email"
                />
              </div>
            </div>

            {/* Password Input */}
            <div className="group">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Contraseña
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-gray-400 group-focus-within:text-primary-500 transition-colors" />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyPress={handleKeyPress}
                  className="w-full pl-10 pr-12 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all duration-200 placeholder-gray-400"
                  placeholder="••••••••"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="w-full bg-primary-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center space-x-2 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  <span>Iniciando sesión...</span>
                </>
              ) : (
                <>
                  <LogIn size={20} />
                  <span>Iniciar Sesión</span>
                </>
              )}
            </button>
          </div>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-300"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-white text-gray-500">o</span>
            </div>
          </div>

          {/* Demo Credentials Buttons */}
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => useDemoCredentials('admin')}
              className="w-full py-3 px-4 border-2 border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50 hover:border-gray-400 transition-all duration-200 flex items-center justify-center space-x-2 group"
            >
              <Sparkles className="h-5 w-5 text-red-500 group-hover:text-red-600" />
              <span>Login como Admin</span>
            </button>

            <button
              type="button"
              onClick={() => useDemoCredentials('seller')}
              className="w-full py-3 px-4 border-2 border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50 hover:border-gray-400 transition-all duration-200 flex items-center justify-center space-x-2 group"
            >
              <Sparkles className="h-5 w-5 text-blue-500 group-hover:text-blue-600" />
              <span>Login como Vendedor</span>
            </button>
          </div>
          <button
  type="button"
  onClick={() => useDemoCredentials('factory')}
  className="w-full py-3 px-4 border-2 border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50 hover:border-gray-400 transition-all duration-200 flex items-center justify-center space-x-2 group"
>
  <Sparkles className="h-5 w-5 text-purple-500 group-hover:text-purple-600" />
  <span>Login como Fábrica</span>
</button>


          {/* Demo Credentials Info */}
          <div className="mt-6 p-4 bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg border border-gray-200">
            <p className="text-xs text-gray-600 font-semibold mb-3 flex items-center">
              <span className="inline-block w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></span>
              Credenciales de Prueba
            </p>
            <div className="space-y-3">
              {/* Admin */}
              <div className="text-xs text-gray-700 space-y-1 font-mono">
                <p className="font-semibold text-red-600 mb-1">👑 Admin</p>
                <div className="flex items-center space-x-2">
                  <Mail size={12} className="text-gray-500" />
                  <span>{demoCredentials.admin.email}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Lock size={12} className="text-gray-500" />
                  <span>{demoCredentials.admin.password}</span>
                </div>
              </div>
              <div className="text-xs text-gray-700 space-y-1 font-mono pt-2 border-t">
  <p className="font-semibold text-purple-600 mb-1">🏭 Fábrica</p>
  <div className="flex items-center space-x-2">
    <Mail size={12} className="text-gray-500" />
    <span>{demoCredentials.factory.email}</span>
  </div>
  <div className="flex items-center space-x-2">
    <Lock size={12} className="text-gray-500" />
    <span>{demoCredentials.factory.password}</span>
  </div>
</div>

              {/* Seller */}
              <div className="text-xs text-gray-700 space-y-1 font-mono pt-2 border-t">
                <p className="font-semibold text-blue-600 mb-1">💼 Vendedor</p>
                <div className="flex items-center space-x-2">
                  <Mail size={12} className="text-gray-500" />
                  <span>{demoCredentials.seller.email}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Lock size={12} className="text-gray-500" />
                  <span>{demoCredentials.seller.password}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 text-center">
          <p className="text-white text-sm font-medium drop-shadow-lg">
            © 2024 MichiMix. Todos los derechos reservados.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;