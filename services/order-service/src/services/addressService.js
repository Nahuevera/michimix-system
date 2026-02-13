const axios = require('axios');

class AddressService {
  constructor() {
    // Google Places API
    this.googleApiKey = process.env.GOOGLE_PLACES_API_KEY;
    this.googlePlacesUrl = 'https://maps.googleapis.com/maps/api/place';
    this.googleGeocodingUrl = 'https://maps.googleapis.com/maps/api/geocode/json';
    
    // Nominatim (fallback gratuito)
    this.nominatimUrl = 'https://nominatim.openstreetmap.org';
    
    // Usar Google si hay API key
    this.useGoogle = !!this.googleApiKey;
    
    console.log(this.useGoogle 
      ? '✅ Address Service: Usando Google Places API' 
      : '⚠️ Address Service: Usando Nominatim (fallback gratuito)'
    );
  }

  /**
   * Autocomplete de direcciones
   */
  async autocomplete(input) {
    if (this.useGoogle) {
      return this.googleAutocomplete(input);
    } else {
      return this.nominatimSearch(input);
    }
  }

  /**
   * Google Places Autocomplete (PRINCIPAL)
   */
  async googleAutocomplete(input) {
    try {
      console.log(`🔍 Google Places autocomplete: "${input}"`);
      
      const response = await axios.get(
        `${this.googlePlacesUrl}/autocomplete/json`,
        {
          params: {
            input: input,
            key: this.googleApiKey,
            components: 'country:ar', // Solo Argentina
            types: 'address', // Solo direcciones con numeración
            language: 'es',
            // Sesgo para Buenos Aires
            location: '-34.6037,-58.3816',
            radius: 50000 // 50km de radio
          },
          timeout: 5000
        }
      );

      if (response.data.status !== 'OK' && response.data.status !== 'ZERO_RESULTS') {
        throw new Error(`Google API error: ${response.data.status}`);
      }

      const predictions = response.data.predictions || [];
      
      const suggestions = predictions.map(prediction => ({
        place_id: prediction.place_id,
        description: prediction.description,
        main_text: prediction.structured_formatting.main_text,
        secondary_text: prediction.structured_formatting.secondary_text || '',
        provider: 'google'
      }));

      console.log(`✅ Google Places: ${suggestions.length} resultados`);
      return suggestions;

    } catch (error) {
      console.error('❌ Error en Google Places:', error.message);
      console.log('⚠️ Fallback a Nominatim...');
      return this.nominatimSearch(input);
    }
  }

  /**
   * Nominatim Search (FALLBACK GRATUITO)
   */
  async nominatimSearch(input) {
    try {
      console.log(`🔍 Nominatim search: "${input}"`);
      
      const response = await axios.get(`${this.nominatimUrl}/search`, {
        params: {
          q: `${input}, Argentina`,
          format: 'json',
          addressdetails: 1,
          limit: 5,
          countrycodes: 'ar'
        },
        headers: {
          'User-Agent': 'MichiMix-System/1.0'
        },
        timeout: 5000
      });

      const suggestions = response.data.map(place => ({
        place_id: place.place_id.toString(),
        description: place.display_name,
        main_text: place.address?.road || place.address?.city || place.name,
        secondary_text: [
          place.address?.city,
          place.address?.state
        ].filter(Boolean).join(', '),
        coordinates: [parseFloat(place.lon), parseFloat(place.lat)],
        provider: 'nominatim'
      }));

      console.log(`✅ Nominatim: ${suggestions.length} resultados`);
      return suggestions;

    } catch (error) {
      console.error('❌ Error en Nominatim:', error.message);
      throw new Error('Error al buscar direcciones');
    }
  }

  /**
   * Obtener detalles completos de una dirección
   */
  async getPlaceDetails(placeId, coordinates = null) {
    if (this.useGoogle) {
      return this.googlePlaceDetails(placeId);
    } else {
      return this.nominatimReverse(coordinates);
    }
  }

  /**
   * Google Place Details
   */
  async googlePlaceDetails(placeId) {
    try {
      console.log(`📍 Google Place Details: ${placeId}`);

      const response = await axios.get(
        `${this.googlePlacesUrl}/details/json`,
        {
          params: {
            place_id: placeId,
            key: this.googleApiKey,
            fields: 'address_components,formatted_address,geometry',
            language: 'es'
          },
          timeout: 5000
        }
      );

      if (response.data.status !== 'OK') {
        throw new Error(`Google API error: ${response.data.status}`);
      }

      const result = response.data.result;
      const address = this.parseGoogleAddressComponents(result.address_components);

      return {
        formatted_address: result.formatted_address,
        street: address.street,
        street_number: address.street_number,
        city: address.city,
        province: address.province,
        postal_code: address.postal_code,
        country: 'Argentina',
        latitude: result.geometry.location.lat,
        longitude: result.geometry.location.lng
      };

    } catch (error) {
      console.error('❌ Error en Google Place Details:', error.message);
      throw new Error('Error al obtener detalles de la dirección');
    }
  }

  /**
   * Nominatim Reverse Geocoding
   */
  async nominatimReverse(coordinates) {
    try {
      const [lng, lat] = coordinates;
      
      console.log(`📍 Nominatim reverse geocoding: [${lng}, ${lat}]`);

      const response = await axios.get(`${this.nominatimUrl}/reverse`, {
        params: {
          lat,
          lon: lng,
          format: 'json',
          addressdetails: 1
        },
        headers: {
          'User-Agent': 'MichiMix-System/1.0'
        },
        timeout: 5000
      });

      const addr = response.data.address || {};

      return {
        formatted_address: response.data.display_name,
        street: addr.road || '',
        street_number: addr.house_number || '',
        city: addr.city || addr.town || addr.village || '',
        province: addr.state || '',
        postal_code: addr.postcode || '',
        country: 'Argentina',
        latitude: lat,
        longitude: lng
      };

    } catch (error) {
      console.error('❌ Error en Nominatim reverse:', error.message);
      throw new Error('Error al obtener detalles de la dirección');
    }
  }

  /**
   * Parsear componentes de dirección de Google
   */
  parseGoogleAddressComponents(components) {
    const result = {
      street: '',
      street_number: '',
      city: '',
      province: '',
      postal_code: ''
    };

    components.forEach(component => {
      const types = component.types;

      if (types.includes('street_number')) {
        result.street_number = component.long_name;
      }
      if (types.includes('route')) {
        result.street = component.long_name;
      }
      if (types.includes('locality')) {
        result.city = component.long_name;
      }
      if (types.includes('administrative_area_level_1')) {
        result.province = component.long_name;
      }
      if (types.includes('postal_code')) {
        result.postal_code = component.long_name;
      }
    });

    return result;
  }

  /**
   * Validar una dirección completa
   */
  async validateAddress(address) {
    try {
      console.log(`✓ Validando dirección: "${address}"`);
      
      const suggestions = await this.autocomplete(address);
      
      if (suggestions.length === 0) {
        return {
          valid: false,
          message: 'Dirección no encontrada'
        };
      }

      const firstResult = suggestions[0];
      const details = await this.getPlaceDetails(
        firstResult.place_id,
        firstResult.coordinates
      );

      return {
        valid: true,
        ...details
      };

    } catch (error) {
      console.error('❌ Error validando dirección:', error);
      return {
        valid: false,
        message: error.message
      };
    }
  }
}

module.exports = new AddressService();