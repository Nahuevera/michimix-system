import { useState } from 'react';
import { FileText, Download, X } from 'lucide-react';
import { remitoService } from '../../services/api';
import logo from '../../assets/logo.png';

// Fecha en formato argentino DD/MM/YYYY
function fechaArgentinaHoy() {
  return new Date().toLocaleDateString('es-AR', {
    timeZone: 'America/Argentina/Buenos_Aires',
    day: '2-digit', month: '2-digit', year: 'numeric'
  });
}

// Para el input type="date" necesitamos YYYY-MM-DD en zona AR
function fechaInputHoy() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Argentina/Buenos_Aires'
  }).format(new Date());
}

const RemitoGenerator = ({ order, onClose, onSuccess, showToast }) => {
  const [generating, setGenerating] = useState(false);

  // FIX: numeroRemito y fecha vacíos → el backend los genera correctamente
  // Si el usuario los completa, se usan esos valores
  const [remitoData, setRemitoData] = useState({
    numeroRemito: '',          // vacío → backend genera R-{order_number}-{fecha}
    fecha: fechaArgentinaHoy(), // fecha AR mostrada al usuario
    observaciones: '',
    bultos: '',
    totalKilos: ''
  });

  // Número que se muestra en preview (generado localmente para vista)
  const previewNumero = remitoData.numeroRemito
    || `R-${order.order_number?.replace('ORD-', '') || ''}-${fechaInputHoy().replace(/-/g, '')}`;

  const handleGeneratePDF = async () => {
    setGenerating(true);
    try {
      // FIX: pasar order_number para que el filename del fallback sea correcto
      await remitoService.generatePDF(order.id, remitoData, order.order_number);

      if (showToast) showToast('✅ Remito generado y descargado exitosamente', 'success');
      if (onSuccess) onSuccess(); else onClose();
    } catch (error) {
      console.error('Error:', error);
      if (showToast) showToast('❌ Error al generar el PDF del remito', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const totales = {
    subtotal: parseFloat(order.subtotal || 0),
    descuento: 0,
    total: parseFloat(order.total || 0),
  };

  return (
    <div
      className="fixed inset-0 flex items-center justify-center p-4 z-50"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.4)' }}
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-5xl w-full max-h-[95vh] overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-500 to-purple-600 p-6 text-white">
          <div className="flex justify-between items-start">
            <div className="flex items-center space-x-3">
              <FileText size={32} />
              <div>
                <h2 className="text-3xl font-bold">Generar Remito</h2>
                <p className="text-purple-100">
                  Orden: <span className="font-bold">{order.order_number}</span>
                </p>
              </div>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-lg transition-colors">
              <X size={24} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="overflow-y-auto max-h-[calc(95vh-180px)] p-6">
          <div className="bg-white border-2 border-gray-300 rounded-lg p-8 mb-6" style={{ fontFamily: 'Arial, sans-serif' }}>

            {/* Header del Remito */}
            <div className="flex justify-between items-start mb-6">
              <div>
                {logo
                  ? <img src={logo} alt="MichiMix" className="h-14 object-contain" />
                  : <div className="text-2xl font-bold">MICHIMIX</div>
                }
                <p className="text-sm text-gray-600 mt-1">Mejico 529, Avellaneda, BsAs</p>
              </div>
              <div className="text-right">
                <div className="inline-block border-2 border-gray-800 px-4 py-2 text-center min-w-[140px]">
                  <div className="text-3xl font-bold text-red-600">R</div>
                  <div className="text-xs font-bold text-gray-600 mt-1">ORIGINAL</div>
                  <div className="text-xs font-mono text-gray-800 mt-1">{previewNumero}</div>
                </div>
              </div>
            </div>

            {/* Número personalizado y fecha */}
            <div className="flex justify-between items-end mb-4 border-b pb-4">
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase">
                  N° Remito (opcional — se genera automático)
                </label>
                <input
                  type="text"
                  value={remitoData.numeroRemito}
                  onChange={(e) => setRemitoData({...remitoData, numeroRemito: e.target.value})}
                  placeholder={previewNumero}
                  className="block border-b-2 border-gray-300 px-2 py-1 text-sm w-56 mt-1 focus:outline-none focus:border-purple-500"
                />
              </div>
              <div className="text-right">
                <label className="text-xs font-semibold text-gray-500 uppercase">Fecha</label>
                <div className="text-sm font-semibold mt-1">{remitoData.fecha}</div>
              </div>
            </div>

            {/* Datos del Cliente */}
            <div className="border border-gray-300 p-4 mb-6 rounded">
              <div className="grid grid-cols-2 gap-4 mb-3">
                <div>
                  <div className="text-xs font-semibold text-gray-500 uppercase mb-1">Cliente</div>
                  <div className="text-sm font-semibold">{order.customer_name}</div>
                </div>
                <div>
                  <div className="text-xs font-semibold text-gray-500 uppercase mb-1">CUIT</div>
                  <div className="text-sm">{order.customer_cuit || 'N/A'}</div>
                </div>
              </div>
              <div className="mb-3">
                <div className="text-xs font-semibold text-gray-500 uppercase mb-1">Dir. de entrega</div>
                <div className="text-sm">{order.shipping_address || order.customer_address || 'N/A'}</div>
              </div>
              <div>
                <div className="text-xs font-semibold text-gray-500 uppercase mb-1">Contacto</div>
                <div className="text-sm">{order.customer_phone || 'N/A'} — {order.customer_email}</div>
              </div>
            </div>

            {/* Tabla de Productos */}
            <table className="w-full border-collapse border border-gray-300 mb-6 text-sm">
              <thead className="bg-gray-100">
                <tr>
                  <th className="border border-gray-300 px-2 py-2 text-xs text-left w-12">Kg</th>
                  <th className="border border-gray-300 px-2 py-2 text-xs text-left w-28">CÓDIGO</th>
                  <th className="border border-gray-300 px-2 py-2 text-xs text-left">Descripción</th>
                  <th className="border border-gray-300 px-2 py-2 text-xs text-center w-16">Cant.</th>
                  <th className="border border-gray-300 px-2 py-2 text-xs text-right w-28">Imp. Unidad</th>
                  <th className="border border-gray-300 px-2 py-2 text-xs text-right w-28">Imp. Total</th>
                </tr>
              </thead>
              <tbody>
                {order.items?.map((item, index) => (
                  <tr key={index} className="hover:bg-gray-50">
                    <td className="border border-gray-300 px-2 py-2 text-xs text-center">{item.weight_kg || '-'}</td>
                    <td className="border border-gray-300 px-2 py-2 text-xs font-mono">{item.sku}</td>
                    <td className="border border-gray-300 px-2 py-2 text-xs">{item.product_name}</td>
                    <td className="border border-gray-300 px-2 py-2 text-xs text-center font-bold">{item.quantity}</td>
                    <td className="border border-gray-300 px-2 py-2 text-xs text-right">
                      ${parseFloat(item.unit_price).toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="border border-gray-300 px-2 py-2 text-xs text-right font-semibold">
                      ${parseFloat(item.subtotal).toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                ))}
                {Array.from({ length: Math.max(0, 6 - (order.items?.length || 0)) }).map((_, i) => (
                  <tr key={`empty-${i}`}>
                    {[...Array(6)].map((_, j) => (
                      <td key={j} className="border border-gray-300 px-2 py-2 text-xs h-8">&nbsp;</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Totales y Observaciones */}
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold w-36">Total kilos:</span>
                  <input
                    type="text"
                    value={remitoData.totalKilos}
                    onChange={(e) => setRemitoData({...remitoData, totalKilos: e.target.value})}
                    placeholder="0"
                    className="border-b border-gray-300 px-2 py-1 text-sm w-24 focus:outline-none focus:border-purple-500"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold w-36">Cant. Bultos:</span>
                  <input
                    type="text"
                    value={remitoData.bultos}
                    onChange={(e) => setRemitoData({...remitoData, bultos: e.target.value})}
                    placeholder="0"
                    className="border-b border-gray-300 px-2 py-1 text-sm w-24 focus:outline-none focus:border-purple-500"
                  />
                </div>
                <div>
                  <div className="text-sm font-semibold mb-1">Observaciones:</div>
                  <textarea
                    value={remitoData.observaciones}
                    onChange={(e) => setRemitoData({...remitoData, observaciones: e.target.value})}
                    placeholder="Escriba sus observaciones aquí..."
                    className="border border-gray-300 rounded px-2 py-1 text-sm w-full focus:outline-none focus:border-purple-500"
                    rows="3"
                  />
                </div>
              </div>

              <div className="space-y-2 flex flex-col justify-end">
                <div className="flex justify-between text-sm py-1">
                  <span className="font-semibold text-gray-600">Subtotal:</span>
                  <span>${totales.subtotal.toLocaleString('es-AR', { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between text-sm py-1">
                  <span className="font-semibold text-gray-600">Descuento:</span>
                  <span>$0,00</span>
                </div>
                <div className="flex justify-between text-xl font-bold border-t-2 border-gray-800 pt-3">
                  <span>Total:</span>
                  <span className="text-purple-700">
                    ${totales.total.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </div>

            {/* Firma */}
            <div className="mt-8 border-t-2 border-gray-300 pt-6">
              <div className="text-sm font-semibold mb-4 text-gray-600">Recibí conforme</div>
              <div className="grid grid-cols-2 gap-8">
                <div>
                  <div className="text-sm text-gray-500 mb-2">Firma:</div>
                  <div className="border-b-2 border-gray-300 h-16"></div>
                </div>
                <div>
                  <div className="text-sm text-gray-500 mb-2">Aclaración:</div>
                  <div className="border-b-2 border-gray-300 h-16"></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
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
              className="flex items-center space-x-2 px-8 py-3 bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white rounded-xl font-semibold shadow-lg transition-all disabled:opacity-50"
            >
              {generating ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                  <span>Generando PDF...</span>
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