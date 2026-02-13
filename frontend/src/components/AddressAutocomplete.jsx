import { useState, useEffect, useRef } from 'react';
import { MapPin, Loader, X, Map as MapIcon, Navigation, AlertCircle } from 'lucide-react';
import axios from 'axios';

const AddressAutocomplete = ({ 
  value, 
  onChange, 
  onAddressSelect,
  placeholder = "Ej: Av. Corrientes 1234, CABA",
  className = "",
  required = false
}) => {
  const [input, setInput] = useState(value || '');
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [showMapModal, setShowMapModal] = useState(false);
  const [mapData, setMapData] = useState(null);
  const [error, setError] = useState(''); // ✅ AGREGADO
  const debounceTimer = useRef(null);
  const wrapperRef = useRef(null);

  useEffect(() => {
    setInput(value || '');
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleInputChange = async (e) => {
    const newValue = e.target.value;
    setInput(newValue);
    onChange?.(newValue);
    setError(''); // ✅ Limpiar error

    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    if (newValue.length < 3) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    debounceTimer.current = setTimeout(async () => {
      setLoading(true);
      try {
        const response = await axios.get(
          `http://localhost:3002/api/customers/address/autocomplete`,
          { params: { input: newValue } }
        );
        
        setSuggestions(response.data.suggestions || []);
        setShowSuggestions(true);
      } catch (error) {
        console.error('Error en autocomplete:', error);
        setSuggestions([]);
        setError('Error al buscar direcciones');
      } finally {
        setLoading(false);
      }
    }, 300);
  };

  const handleSelectSuggestion = async (suggestion) => {
    setLoading(true);
    setError(''); // ✅ Limpiar error

    try {
      // ✅ Para Google, solo place_id
      // ✅ Para Nominatim, place_id + coordinates
      const params = suggestion.provider === 'google'
        ? { place_id: suggestion.place_id }
        : { 
            place_id: suggestion.place_id,
            coordinates: suggestion.coordinates.join(',')
          };
      
      const response = await axios.get(
        `http://localhost:3002/api/customers/address/details`,
        { params }
      );
      
      const addressData = response.data.address;
      
      // ✅ Validar numeración
      if (!addressData.street_number || addressData.street_number === '') {
        setError('❌ Esta dirección no tiene numeración válida');
        setLoading(false);
        return;
      }
      
      const fullAddress = `${addressData.street} ${addressData.street_number}`.trim();
      
      setInput(addressData.formatted_address);
      setShowSuggestions(false);
      
      if (onAddressSelect) {
        onAddressSelect({
          address: addressData.formatted_address,
          street: fullAddress,
          city: addressData.city,
          province: addressData.province,
          postal_code: addressData.postal_code,
          latitude: addressData.latitude,
          longitude: addressData.longitude,
          formatted_address: addressData.formatted_address
        });
      }

      setMapData({
        address: addressData.formatted_address,
        lat: addressData.latitude,
        lng: addressData.longitude
      });
      
    } catch (error) {
      console.error('Error obteniendo detalles:', error);
      setError('Error al obtener los detalles de la dirección');
    } finally {
      setLoading(false);
    }
  };

  const handleViewMap = () => {
    if (mapData) {
      setShowMapModal(true);
    }
  };

  const handleClear = () => {
    setInput('');
    onChange?.('');
    setSuggestions([]);
    setShowSuggestions(false);
    setMapData(null);
    setError('');
  };

  const openGoogleMaps = () => {
    if (mapData) {
      window.open(
        `https://www.google.com/maps/search/?api=1&query=${mapData.lat},${mapData.lng}`,
        '_blank'
      );
    }
  };

  return (
    <>
      <div className="relative" ref={wrapperRef}>
        <div className="relative">
          <input
            type="text"
            value={input}
            onChange={handleInputChange}
            placeholder={placeholder}
            required={required}
            className={`w-full px-4 py-3 pl-11 ${mapData ? 'pr-24' : 'pr-10'} border-2 ${
              error ? 'border-red-400 focus:ring-red-500' : 'border-gray-300 focus:ring-indigo-500'
            } rounded-xl focus:outline-none focus:ring-2 focus:border-transparent transition-all ${className}`}
          />
          <MapPin 
            className={`absolute left-3 top-1/2 transform -translate-y-1/2 ${error ? 'text-red-400' : 'text-gray-400'}`}
            size={20} 
          />
          
          <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex items-center space-x-1">
            {mapData && !loading && (
              <button
                onClick={handleViewMap}
                type="button"
                className="p-2 hover:bg-indigo-100 text-indigo-600 rounded-lg transition-colors"
                title="Ver en mapa"
              >
                <MapIcon size={16} />
              </button>
            )}

            {input && !loading && (
              <button
                onClick={handleClear}
                type="button"
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                title="Limpiar"
              >
                <X size={16} className="text-gray-400" />
              </button>
            )}

            {loading && (
              <Loader 
                className="text-indigo-500 animate-spin mr-2" 
                size={18} 
              />
            )}
          </div>
        </div>

        {/* ✅ MENSAJE DE ERROR */}
        {error && (
          <div className="mt-2 flex items-start space-x-2 p-3 bg-red-50 border-2 border-red-200 rounded-lg">
            <AlertCircle className="text-red-500 flex-shrink-0 mt-0.5" size={16} />
            <p className="text-sm text-red-700 font-medium">{error}</p>
          </div>
        )}

        {/* Lista de sugerencias */}
        {showSuggestions && suggestions.length > 0 && (
          <div className="absolute z-50 w-full mt-2 bg-white border-2 border-gray-200 rounded-xl shadow-2xl max-h-96 overflow-hidden">
            <div className="sticky top-0 px-4 py-3 bg-gradient-to-r from-green-50 to-emerald-50 border-b-2 border-gray-200">
              <p className="text-sm font-semibold text-gray-700 flex items-center space-x-2">
                <MapPin size={16} className="text-green-600" />
                <span>✅ {suggestions.length} direcciones encontradas</span>
              </p>
            </div>
            
            <div className="overflow-y-auto max-h-80">
              {suggestions.map((suggestion, index) => (
                <button
                  key={`${suggestion.place_id}-${index}`}
                  onClick={() => handleSelectSuggestion(suggestion)}
                  type="button"
                  className="w-full px-4 py-3 text-left hover:bg-green-50 border-b border-gray-100 last:border-0 transition-all flex items-start space-x-3 group"
                >
                  <div className="flex-shrink-0 mt-1">
                    <div className="w-10 h-10 bg-green-100 group-hover:bg-green-200 rounded-lg flex items-center justify-center transition-colors">
                      <MapPin className="text-green-600" size={18} />
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-gray-900 mb-1">
                      {suggestion.main_text}
                    </div>
                    <div className="text-sm text-gray-600 truncate">
                      {suggestion.secondary_text}
                    </div>
                    {suggestion.provider && (
                      <div className="text-xs text-green-600 mt-1 flex items-center space-x-1">
                        <Navigation size={12} />
                        <span>
                          {suggestion.provider === 'google' ? '🗺️ Google Maps' : 
                           suggestion.provider === 'mapbox' ? '🗺️ Mapbox' : 
                           '🌍 OpenStreetMap'}
                        </span>
                      </div>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {showSuggestions && suggestions.length === 0 && !loading && input.length >= 3 && (
          <div className="absolute z-50 w-full mt-2 bg-white border-2 border-gray-200 rounded-xl shadow-xl p-6 text-center">
            <MapPin className="mx-auto text-gray-300 mb-3" size={40} />
            <p className="text-gray-600 font-medium mb-2">No se encontraron direcciones</p>
            <p className="text-sm text-gray-500">Intenta con otra búsqueda</p>
          </div>
        )}
      </div>

      {/* Modal de Mapa */}
      {showMapModal && mapData && (
        <div 
          className="fixed inset-0 flex items-center justify-center p-4 z-50"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.6)' }}
          onClick={() => setShowMapModal(false)}
        >
          <div 
            className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-indigo-500 to-purple-600 p-6 text-white">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-2xl font-bold mb-2 flex items-center space-x-2">
                    <MapIcon size={28} />
                    <span>Verificar Ubicación</span>
                  </h3>
                  <p className="text-indigo-100 text-sm">
                    {mapData.address}
                  </p>
                </div>
                <button 
                  onClick={() => setShowMapModal(false)} 
                  className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                >
                  <X size={24} />
                </button>
              </div>
            </div>

            {/* Mapa */}
            <div className="relative">
              <iframe
                width="100%"
                height="400"
                style={{ border: 0 }}
                loading="lazy"
                allowFullScreen
                referrerPolicy="no-referrer-when-downgrade"
                src={`https://www.google.com/maps/embed/v1/place?key=AIzaSyBFw0Qbyq9zTFTd-tUY6dZWTgaQzuU17R8&q=${mapData.lat},${mapData.lng}&zoom=17`}
              />
            </div>

            {/* Footer */}
            <div className="p-6 bg-gray-50 border-t">
              <div className="flex items-center justify-between mb-4">
                <div className="text-sm text-gray-600">
                  <p className="font-semibold text-gray-900 mb-1">Coordenadas</p>
                  <p className="font-mono text-xs">
                    {mapData.lat.toFixed(6)}, {mapData.lng.toFixed(6)}
                  </p>
                </div>
              </div>

              <div className="flex space-x-3">
                <button
                  onClick={() => setShowMapModal(false)}
                  type="button"
                  className="flex-1 px-6 py-3 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-xl font-semibold transition-all"
                >
                  Cerrar
                </button>
                <button
                  onClick={openGoogleMaps}
                  type="button"
                  className="flex-1 px-6 py-3 bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white rounded-xl font-semibold shadow-lg transition-all flex items-center justify-center space-x-2"
                >
                  <Navigation size={18} />
                  <span>Abrir en Google Maps</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default AddressAutocomplete;