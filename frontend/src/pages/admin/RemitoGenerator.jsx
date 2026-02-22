import { useState } from 'react';
import { FileText, Download, X, Package, User, Calendar, Hash, Truck, Weight } from 'lucide-react';
import { remitoService } from '../../services/api';
import logo from '../../assets/logo.png';

const RemitoGenerator = ({ order, onClose, onSuccess, showToast }) => {
  const [generating, setGenerating] = useState(false);
  const [remitoData, setRemitoData] = useState({
    numeroRemito: `005-A${String(order.id).padStart(8, '0')}`,
    fecha: new Date().toISOString().split('T')[0],
    observaciones: '',
    bultos: '',
    totalKilos: ''
  });

  const handleGeneratePDF = async () => {
    setGenerating(true);
    try {
      // Llamar al servicio de remitos
      await remitoService.generatePDF(order.id, remitoData);
      
      // Mostrar toast de éxito
      if (showToast) {
        showToast('✅ Remito generado y descargado exitosamente', 'success');
      }
      
      // Cerrar el modal
      if (onSuccess) {
        onSuccess();
      } else {
        onClose();
      }
    } catch (error) {
      console.error('Error:', error);
      if (showToast) {
        showToast('❌ Error al generar el PDF del remito', 'error');
      }
    } finally {
      setGenerating(false);
    }
  };

  const calcularTotales = () => {
    const subtotal = parseFloat(order.subtotal || 0);
    const descuento = 0;
    const total = parseFloat(order.total || 0);
    return { subtotal, descuento, total };
  };

  const totales = calcularTotales();

  return (
    <div 
      className="fixed inset-0 flex items-center justify-center p-4 z-50"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.4)' }}
      onClick={onClose}
    >
      <div 
        className="bg-white rounded-2xl max-w-5xl w-full max-h-[95vh] overflow-hidden shadow-2xl transform transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-500 to-purple-600 p-6 text-white">
          <div className="flex justify-between items-start">
            <div className="flex items-center space-x-3">
              <FileText size={32} />
              <div>
                <h2 className="text-3xl font-bold">Generar Remito</h2>
                <p className="text-purple-100">Orden: {order.order_number}</p>
              </div>
            </div>
            <button 
              onClick={onClose} 
              className="p-2 hover:bg-white/20 rounded-lg transition-colors"
            >
              <X size={24} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="overflow-y-auto max-h-[calc(95vh-180px)] p-6">
          {/* Preview del Remito */}
          <div className="bg-white border-2 border-gray-300 rounded-lg p-8 mb-6" style={{ fontFamily: 'Arial, sans-serif' }}>
            {/* Header del Remito */}
            <div className="flex justify-between items-start mb-6">
              <div className="flex-1">
                <h1>{logo ? <img src={logo} alt="Logo" className="h-30 w-100" /> : "MICHIMIX"}</h1>
                <p className="text-sm text-gray-600">Mejico 529, Avellaneda, BsAs</p>
              </div>
              <div className="text-right">
                <div className="inline-block border-2 border-gray-800 px-4 py-2">
                  <div className="text-3xl font-bold text-red-600">R</div>
                  <div className="text-sm font-mono">{remitoData.numeroRemito}</div>
                </div>
              </div>
            </div>

            <div className="flex justify-between mb-6">
              <div className="flex-1">
                <div className="text-lg font-bold mb-2"> </div>
                <div className="text-sm text-red-600 font-semibold"> </div>
              </div>
              <div className="text-right">
                <div className="text-sm font-semibold mb-1">Fecha</div>
                <input
                  type="date"
                  value={remitoData.fecha}
                  onChange={(e) => setRemitoData({...remitoData, fecha: e.target.value})}
                  className="border-b-2 border-gray-300 px-2 py-1 text-sm"
                />
              </div>
            </div>

            {/* Datos del Cliente */}
            <div className="border-2 border-gray-300 p-4 mb-6 rounded">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-sm font-semibold mb-1">Sres:</div>
                  <div className="text-sm">{order.customer_name}</div>
                </div>
                <div>
                  <div className="text-sm font-semibold mb-1">CUIT:</div>
                  <div className="text-sm">{order.customer_cuit || 'N/A'}</div>
                </div>
              </div>
              
              <div className="mt-3">
                <div className="text-sm font-semibold mb-1">Dir. de entrega:</div>
                <div className="text-sm">{order.shipping_address || order.customer_address || 'N/A'}</div>
              </div>

              <div className="mt-3">
                <div className="text-sm font-semibold mb-1">Contacto:</div>
                <div className="text-sm">{order.customer_phone || 'N/A'} - {order.customer_email}</div>
              </div>
            </div>

            {/* Tabla de Productos */}
            <table className="w-full border-2 border-gray-300 mb-6">
              <thead className="bg-gray-100">
                <tr>
                  <th className="border border-gray-300 px-2 py-2 text-xs font-bold text-left w-16">Kg</th>
                  <th className="border border-gray-300 px-2 py-2 text-xs font-bold text-left w-24">CÓDIGO</th>
                  <th className="border border-gray-300 px-2 py-2 text-xs font-bold text-left">Descripción</th>
                  <th className="border border-gray-300 px-2 py-2 text-xs font-bold text-center w-20">Cant.</th>
                  <th className="border border-gray-300 px-2 py-2 text-xs font-bold text-right w-28">Importe Unidad</th>
                  <th className="border border-gray-300 px-2 py-2 text-xs font-bold text-right w-28">Importe Total</th>
                </tr>
              </thead>
              <tbody>
                {order.items?.map((item, index) => (
                  <tr key={index}>
                    <td className="border border-gray-300 px-2 py-2 text-xs text-center">
                      {item.weight_kg || '-'}
                    </td>
                    <td className="border border-gray-300 px-2 py-2 text-xs font-mono">
                      {item.sku}
                    </td>
                    <td className="border border-gray-300 px-2 py-2 text-xs">
                      {item.product_name}
                    </td>
                    <td className="border border-gray-300 px-2 py-2 text-xs text-center">
                      {item.quantity}
                    </td>
                    <td className="border border-gray-300 px-2 py-2 text-xs text-right">
                      ${parseFloat(item.unit_price).toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="border border-gray-300 px-2 py-2 text-xs text-right font-semibold">
                      ${parseFloat(item.subtotal).toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                ))}
                {/* Filas vacías para completar */}
                {Array.from({ length: Math.max(0, 6 - (order.items?.length || 0)) }).map((_, i) => (
                  <tr key={`empty-${i}`}>
                    <td className="border border-gray-300 px-2 py-2 text-xs h-8">&nbsp;</td>
                    <td className="border border-gray-300 px-2 py-2 text-xs">&nbsp;</td>
                    <td className="border border-gray-300 px-2 py-2 text-xs">&nbsp;</td>
                    <td className="border border-gray-300 px-2 py-2 text-xs">&nbsp;</td>
                    <td className="border border-gray-300 px-2 py-2 text-xs">&nbsp;</td>
                    <td className="border border-gray-300 px-2 py-2 text-xs">&nbsp;</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Footer con totales */}
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <span className="text-sm font-semibold">Total kilos:</span>
                  <input
                    type="text"
                    value={remitoData.totalKilos}
                    onChange={(e) => setRemitoData({...remitoData, totalKilos: e.target.value})}
                    placeholder="0"
                    className="border-b border-gray-300 px-2 py-1 text-sm w-24"
                  />
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-sm font-semibold">Cantidad de Bultos:</span>
                  <input
                    type="text"
                    value={remitoData.bultos}
                    onChange={(e) => setRemitoData({...remitoData, bultos: e.target.value})}
                    placeholder="0"
                    className="border-b border-gray-300 px-2 py-1 text-sm w-24"
                  />
                </div>
                <div>
                  <div className="text-sm font-semibold mb-1">Observaciones:</div>
                  <textarea
                    value={remitoData.observaciones}
                    onChange={(e) => setRemitoData({...remitoData, observaciones: e.target.value})}
                    placeholder="Escriba aquí sus observaciones..."
                    className="border border-gray-300 rounded px-2 py-1 text-sm w-full"
                    rows="2"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="font-semibold">Subt Total:</span>
                  <span>${totales.subtotal.toLocaleString('es-AR', { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="font-semibold">Descuento:</span>
                  <span>${totales.descuento.toLocaleString('es-AR', { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between text-lg font-bold border-t-2 border-gray-800 pt-2">
                  <span>Total:</span>
                  <span>${totales.total.toLocaleString('es-AR', { minimumFractionDigits: 2 })}</span>
                </div>
              </div>
            </div>

            {/* Firma */}
            <div className="mt-8 border-t-2 border-gray-300 pt-6">
              <div className="text-sm font-semibold mb-4">Recibí conforme</div>
              <div className="grid grid-cols-2 gap-8">
                <div>
                  <div className="text-sm mb-1">Firma:</div>
                  <div className="border-b-2 border-gray-300 h-16"></div>
                </div>
                <div>
                  <div className="text-sm mb-1">Aclaración:</div>
                  <div className="border-b-2 border-gray-300 h-16"></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer con acciones */}
        <div className="bg-gray-50 px-6 py-4 border-t-2 border-gray-200">
          <div className="flex justify-between items-center">
            <button
              onClick={onClose}
              disabled={generating}
              className="px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold transition-all disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              onClick={handleGeneratePDF}
              disabled={generating}
              className="flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white rounded-xl font-semibold shadow-lg transition-all disabled:opacity-50"
            >
              {generating ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                  <span>Generando...</span>
                </>
              ) : (
                <>
                  <Download size={20} />
                  <span>Descargar PDF</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RemitoGenerator;