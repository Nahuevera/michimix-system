require('dotenv').config();

const axios = require('axios');

async function testMapbox() {
  const token = process.env.MAPBOX_TOKEN;
  
  console.log('Token:', token ? `${token.substring(0, 20)}...` : 'NO CONFIGURADO');
  
  try {
    const response = await axios.get(
      'https://api.mapbox.com/geocoding/v5/mapbox.places/corrientes 1234.json',
      {
        params: {
          access_token: token,
          country: 'ar',
          types: 'address',
          language: 'es',
          limit: 5
        }
      }
    );
    
    console.log('✅ Mapbox funciona!');
    console.log('Resultados:', response.data.features.length);
    console.log('Primer resultado:', response.data.features[0]?.place_name);
  } catch (error) {
    console.error('❌ Error:', error.response?.status, error.response?.data || error.message);
  }
}

testMapbox();