import { API_CONFIG } from './configuracion.js';

export function extraerLista(respuesta) {
    if (Array.isArray(respuesta)) return respuesta;
    if (respuesta && typeof respuesta === 'object') {
        if (Array.isArray(respuesta.datos)) return respuesta.datos;
        if (Array.isArray(respuesta.data)) return respuesta.data;
        if (Array.isArray(respuesta.items)) return respuesta.items;
        if (Array.isArray(respuesta.resultado)) return respuesta.resultado;
        if (Array.isArray(respuesta.result)) return respuesta.result;
        const arregloEncontrado = Object.values(respuesta).find(v => Array.isArray(v));
        if (arregloEncontrado) return arregloEncontrado;
    }
    return [];
}

export async function apiFetch(endpoint, options = {}) {
    const token = localStorage.getItem('token');

    const headers = {
        'Content-Type': 'application/json',
        ...options.headers
    };

    if (token) {
        headers['Authorization'] = 'Bearer ' + token;
    }

    try {
        const response = await fetch(API_CONFIG.BASE_URL + endpoint, {
            ...options,
            headers
        });

        if (response.status === 401 && endpoint !== '/api/sesion') {
            localStorage.removeItem('token');
            localStorage.removeItem('usuario');
            alert('Tu sesión ha expirado. Por favor, inicia sesión nuevamente.');
            window.location.href = '/index.html';
            return null;
        }

        const text = await response.text();
        const data = text ? JSON.parse(text) : null;

        if (!response.ok) {
            const errorMsg = data?.message || data?.mensaje || data?.title || 'Error en la operación con el servidor.';
            throw new Error(errorMsg);
        }

        return data;
    } catch (error) {
        console.error('Error en apiFetch:', error);
        throw error;
    }
}
