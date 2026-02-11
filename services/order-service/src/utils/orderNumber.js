/**
 * Genera un número de orden único
 * Formato: MX-YYYYMMDD-XXXX
 * Ejemplo: MX-20241106-0001
 */
function generateOrderNumber() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  
  // Generar número secuencial de 4 dígitos
  // En producción, esto debería consultar la BD para obtener el siguiente número
  const random = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
  
  return `MX-${year}${month}${day}-${random}`;
}

/**
 * Valida el formato de un número de orden
 */
function isValidOrderNumber(orderNumber) {
  const regex = /^MX-\d{8}-\d{4}$/;
  return regex.test(orderNumber);
}

module.exports = {
  generateOrderNumber,
  isValidOrderNumber
};
