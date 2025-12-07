/**
 * api-client.js
 * Cliente HTTP para integrar la interfaz con los endpoints PHP.
 * Proporciona: detección de base API, funciones de fetch con manejo de errores,
 * y wrappers para autenticación y operaciones de productos/ventas/usuarios.
 */

(async function() {
    'use strict';

    // ========== Configuración ==========
    // Auto-detección de API base: intenta backend local y cae a remoto si no responde
    // Define variables iniciales
    let currentPath = window.location.pathname;
    const remoteBase = 'https://paginaprueba0.kesug.com/backend';
    let API_URL = '/backend'; // default fallback

    // Construir candidate para backend local según ruta
    const localCandidate = currentPath.includes('/mini_pi/')
        ? window.location.origin + '/mini_pi/backend'
        : window.location.origin + '/backend';

    // ping function with timeout using AbortController
    async function ping(url, timeout = 1000) {
        try {
            const controller = new AbortController();
            const id = setTimeout(() => controller.abort(), timeout);
            const res = await fetch(url.replace(/\/$/, '') + '/ping.php', {
                method: 'GET',
                credentials: 'include',
                signal: controller.signal
            });
            clearTimeout(id);
            return res.ok;
        } catch (e) {
            return false;
        }
    }

    // Intentar local primero, si responde usarlo, sino usar remoto
    try {
        const okLocal = await ping(localCandidate, 1200);
        if (okLocal) {
            API_URL = localCandidate.replace(window.location.origin, ''); // keep path form like '/backend' or '/mini_pi/backend'
        } else {
            // fallback al remoto
            const okRemote = await ping(remoteBase, 1500);
            API_URL = okRemote ? remoteBase.replace(window.location.origin, '') || remoteBase : remoteBase;
        }
    } catch (e) {
        API_URL = remoteBase;
    }

    // Hacer API_URL disponible globalmente
    window.API_BASE = API_URL;
    console.log('[API-CLIENT] Initialized - API URL: ' + (window.location.origin + API_URL));

    // ========== Funciones auxiliares ==========
async function apiFetch(endpoint, options = {}) {
    const url = API_URL + endpoint;
    const defaultOptions = {
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        ...options
    };

    try {
        const response = await fetch(url, defaultOptions);

        // CLAVE: manejar errores HTTP antes de tocar el body
        if (!response.ok) {
            let errorMsg = `HTTP ${response.status}`;
            try {
                const text = await response.text();
                errorMsg = text || errorMsg;
            } catch (e) {
                // si no puede leer el body, da igual
            }
            throw new Error(errorMsg);
        }

        // Solo si está OK, intentar parsear JSON
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
            return await response.json();
        } else {
            // si el backend devuelve texto plano o HTML
            return await response.text();
        }

    } catch (error) {
        console.error('[API-CLIENT] Fetch error:', error);
        throw error; // importante para que loginUser lo capture
    }
}
    // Exponer `apiFetch` globalmente para compatibilidad con código existente
    window.apiFetch = apiFetch;

    // ========== Autenticación ==========
window.loginUser = async function(username, password) {
    try {
        const params = new URLSearchParams();
        params.append("username", username);
        params.append("password", password);

        const data = await apiFetch('/auth.php?action=login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: params.toString()
        });

        if (data && data.success) {
            localStorage.setItem('mini_pi_role', data.role);
            localStorage.setItem('mini_pi_user', data.user);
            return data;
        } else {
            // Mostrar mensaje real del backend
            throw new Error(data && data.error ? data.error : 'Login failed');
        }
    } catch (error) {
        // Return a structured failure so callers can handle UI messaging
        // Avoid rethrowing to prevent duplicate console.error logs at caller level
        return { success: false, error: (error && error.message) ? error.message : 'Error de conexión' };
    }
};



  window.logoutUser = async function() {
    try {
        // Enviar como formulario vacío
        const data = await apiFetch('/auth.php?action=logout', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: '' // no se necesitan parámetros
        });

        // Limpiar datos locales
        localStorage.removeItem('mini_pi_role');
        localStorage.removeItem('mini_pi_user');

        return data;
    } catch (error) {
        console.error('[API-CLIENT] Logout error:', error.message);
        throw error;
    }
};

    window.checkSession = async function() {
    try {
        const data = await apiFetch('/auth.php?action=check', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: '' // no se necesitan parámetros
        });

        return data.authenticated ? data : null;
    } catch (error) {
        console.error('[API-CLIENT] Session check error:', error.message);
        return null;
    }
};


    // ========== Productos ==========
    // Getter asíncrono de productos (no sobrescribir los getters síncronos usados por `Inicio.js`)
    window._apiAsyncGetProducts = async function() {
        try {
            const data = await apiFetch('/products.php');
            var remote = Array.isArray(data) ? data : [];
            // Merge local stored products to preserve local-only items and edits
            var local = [];
            try { if(typeof window.getStoredProducts === 'function') local = window.getStoredProducts(); else if(typeof window.getProducts === 'function') local = window.getProducts(); else local = localStorage.getItem('mini_pi_products') ? JSON.parse(localStorage.getItem('mini_pi_products')) : []; } catch(e){ local = []; }
            if(Array.isArray(local) && local.length){
                var remoteById = {};
                remote.forEach(function(r){ if(r && r.id) remoteById[String(r.id)] = r; });
                // preserve local edits for matching ids
                remote = remote.map(function(r){
                    try{
                        var loc = local.find(function(l){ return l && (String(l.id) === String(r.id)); });
                        if(loc){
                            // preserve qty/price/name if present in local
                            r.qty = loc.qty !== undefined ? loc.qty : r.qty;
                            r.price = loc.price !== undefined ? loc.price : r.price;
                            r.name = loc.name !== undefined ? loc.name : r.name;
                            r.sku = loc.sku !== undefined ? loc.sku : r.sku;
                        }
                    }catch(e){ }
                    return r;
                });
                // include local-only products
                local.forEach(function(l){
                    try{
                        if(l && l.id && !remoteById[String(l.id)]) remote.push(l);
                    }catch(e){}
                });
            }
            return remote;
        } catch (error) {
            console.error('[API-CLIENT] Get products error:', error);
            return [];
        }
    };

    window._apiAsyncSaveProducts = async function(productsOrProduct) {
        try {
            // Soporte para ambos: array de productos o un producto individual
            if (Array.isArray(productsOrProduct)) {
                // Si es array, reemplaza todos los productos
                // NOTA: La API no tiene bulk update, así que guardamos en localStorage como fallback
                localStorage.setItem('mini_pi_products', JSON.stringify(productsOrProduct));
                return { success: true, message: 'Products saved' };
            } else {
                // Un producto individual
                const product = productsOrProduct;
                if (product.id) {
                    // Actualizar
                    return await apiFetch('/products.php?id=' + product.id, {
                        method: 'PUT',
                        body: JSON.stringify(product)
                    });
                } else {
                    // Crear
                    return await apiFetch('/products.php', {
                        method: 'POST',
                        body: JSON.stringify(product)
                    });
                }
            }
        } catch (error) {
            console.error('[API-CLIENT] Save product error:', error);
            throw error;
        }
    };

    window.deleteProduct = async function(productId) {
        try {
            return await apiFetch('/products.php?id=' + productId, {
                method: 'DELETE'
            });
        } catch (error) {
            console.error('[API-CLIENT] Delete product error:', error);
            throw error;
        }
    };

    // ========== Ventas ==========
    window._apiAsyncGetSales = async function() {
        try {
            const data = await apiFetch('/sales.php');
            var remote = Array.isArray(data) ? data : [];
            // Merge local stored sales so offline/new sales show up in UI
            var local = [];
            try { if(typeof window.getStoredSales === 'function') local = window.getStoredSales(); else if(typeof window.getSales === 'function') local = window.getSales(); else local = localStorage.getItem('mini_pi_sales') ? JSON.parse(localStorage.getItem('mini_pi_sales')) : []; } catch(e){ local = []; }
            if(Array.isArray(local) && local.length){
                var remoteIds = {};
                remote.forEach(function(r){ if(r && r.id) remoteIds[String(r.id)] = true; });
                local.forEach(function(l){ try{ if(l && l.id && !remoteIds[String(l.id)]) remote.push(l); }catch(e){} });
            }
            return remote;
        } catch (error) {
            console.error('[API-CLIENT] Get sales error:', error);
            return [];
        }
    };

    window._apiAsyncSaveSales = async function(sale) {
        try {
            if (sale.id) {
                // Actualizar (si existe PUT en sales.php)
                return await apiFetch('/sales.php?id=' + sale.id, {
                    method: 'PUT',
                    body: JSON.stringify(sale)
                });
            } else {
                // Crear
                return await apiFetch('/sales.php', {
                    method: 'POST',
                    body: JSON.stringify(sale)
                });
            }
        } catch (error) {
            console.error('[API-CLIENT] Save sale error:', error);
            throw error;
        }
    };

    window.deleteSale = async function(saleId) {
        try {
            return await apiFetch('/sales.php?id=' + saleId, {
                method: 'DELETE'
            });
        } catch (error) {
            console.error('[API-CLIENT] Delete sale error:', error);
            throw error;
        }
    };

    // ========== Usuarios ==========
    window._apiAsyncGetUsers = async function() {
        try {
            const data = await apiFetch('/users.php');
            // El backend devuelve { success: true, usuarios: [...] }
            var remote = [];
            if (Array.isArray(data)) remote = data;
            else if (data && Array.isArray(data.usuarios)) remote = data.usuarios;
            else if (data && Array.isArray(data.users)) remote = data.users;

            // Merge local cached users
            var local = [];
            try { local = window.getUsers ? window.getUsers() : (localStorage.getItem('mini_pi_users') ? JSON.parse(localStorage.getItem('mini_pi_users')) : []); } catch(e){ local = []; }
            if(Array.isArray(local) && local.length){
                var remoteByIdOrName = {};
                remote.forEach(function(r){ if(r){ if(r.id) remoteByIdOrName[String(r.id)] = true; if(r.username) remoteByIdOrName[String(r.username)] = true; } });
                local.forEach(function(l){ try{ if(l){ if((l.id && !remoteByIdOrName[String(l.id)]) || (l.username && !remoteByIdOrName[String(l.username)])) remote.push(l); } }catch(e){} });
            }
            return remote;
        } catch (error) {
            console.error('[API-CLIENT] Get users error:', error);
            return [];
        }
    };

    window._apiAsyncSaveUsers = async function(usersOrUser) {
        try {
            // Soporte para ambos: array de usuarios o un usuario individual
            if (Array.isArray(usersOrUser)) {
                // Si es array, guardar en localStorage como fallback
                localStorage.setItem('mini_pi_users', JSON.stringify(usersOrUser));
                return { success: true, message: 'Users saved' };
            } else {
                // Un usuario individual
                const user = usersOrUser;
                       if (user.id) {
                           // Algunos hosts bloquean PUT/DELETE; enviar como POST con override
                           return await apiFetch('/users.php?id=' + user.id, {
                               method: 'POST',
                               headers: { 'Content-Type': 'application/json', 'X-HTTP-Method-Override': 'PUT' },
                               body: JSON.stringify(user)
                           });
                       } else {
                           return await apiFetch('/users.php', {
                               method: 'POST',
                               body: JSON.stringify(user)
                           });
                       }
            }
        } catch (error) {
            console.error('[API-CLIENT] Save user error:', error);
            throw error;
        }
    };

    window.deleteUser = async function(userId) {
        try {
            // Enviar como POST con override para compatibilidad con hosting
            return await apiFetch('/users.php?id=' + userId, {
                method: 'POST',
                headers: { 'X-HTTP-Method-Override': 'DELETE' }
            });
        } catch (error) {
            console.error('[API-CLIENT] Delete user error:', error);
            throw error;
        }
    };

    // ========== Compatibilidad con localStorage ==========
    // Mantener helpers que usan localStorage para compatibilidad con código existente
    window.getStoredProducts = function() {
        return localStorage.getItem('mini_pi_products') ? JSON.parse(localStorage.getItem('mini_pi_products')) : [];
    };
    
    window.saveStoredProducts = function(data) {
        localStorage.setItem('mini_pi_products', JSON.stringify(data));
    };

    window.getStoredSales = function() {
        return localStorage.getItem('mini_pi_sales') ? JSON.parse(localStorage.getItem('mini_pi_sales')) : [];
    };
    
    window.saveStoredSales = function(data) {
        localStorage.setItem('mini_pi_sales', JSON.stringify(data));
    };

    // ========== Crear usuario (API) ==========
    window.createUser = function(username, password, role){
        return fetch(window.API_BASE + '/users.php', {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                username: username,
                password: password,
                role: role || 'usuario'
            })
        })
        .then(async function(r){
            // Leer siempre el body como texto para poder parsear JSON incluso en errores
            const text = await r.text();
            try {
                const parsed = text ? JSON.parse(text) : null;
                return parsed || { success: false, error: text || ('HTTP ' + r.status) };
            } catch(e){
                // No es JSON
                return { success: false, error: text || ('HTTP ' + r.status) };
            }
        })
        .catch(function(error){
            return { success: false, error: error.message || 'Error creating user' };
        });
    };

    // ========== Cambiar contraseña ==========
    window.changePassword = (oldPassword, newPassword) => {
        return apiFetch('/change-password.php', {
            method: 'POST',
            body: JSON.stringify({
                old_password: oldPassword,
                new_password: newPassword
            })
        });
    };

    // ========== GUARDAR REFERENCIAS A FUNCIONES ASYNC ==========
    // Antes de que Inicio.js sobrescriba estas funciones,
    // guardar referencias para que puedan ser llamadas async después
    // NOTE: keep the async implementations defined above. Do not overwrite them with
    // synchronous localStorage getters (that would break reload logic).

})();