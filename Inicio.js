/* ================================================================================
     Sección 1: Helpers y almacenamiento (localStorage)
     ================================================================================
     Archivo que centraliza la funcionalidad del dashboard.
     - Proporciona utilidades globales: toasts, modal de confirmación, getters de cache
         (`getProducts`, `getSales`, `getUsers`), y helpers de UI.
     - Contiene inicialización de login y manejo de vistas según rol.
 ================================================================================ */

// Inicializar caché global accesible desde todas partes
window._cache = {
    products: null,
    sales: null,
    users: null,
    lastSync: {
        products: null,
        sales: null,
        users: null
    }
};

// Reparar automáticamente el caché de productos en localStorage
(function(){
    try {
        let raw = localStorage.getItem('mini_pi_products');
        let parsed = raw ? JSON.parse(raw) : [];

        // Si no es un array, lo repara
        if (!Array.isArray(parsed)) {
            console.warn('[CACHE] mini_pi_products corrupto, se reinicia como []');
            parsed = [];
            localStorage.setItem('mini_pi_products', JSON.stringify(parsed));
        }

        // Actualiza el cache global
        window._cache.products = parsed;

    } catch (e) {
        console.error('[CACHE] Error al leer mini_pi_products, se reinicia', e);
        localStorage.setItem('mini_pi_products', JSON.stringify([]));
        window._cache.products = [];
    }
})();

// Safety: convert implicit buttons (no type) into non-submitting buttons at click time
// This prevents accidental full-page form submits caused by <button> elements without a type attribute.
document.addEventListener('click', function(e){
    try{
        var tgt = e.target;
        if(!tgt) return;
        // If a BUTTON element without explicit type is clicked, set it to button to avoid submitting enclosing forms
        if(tgt.tagName === 'BUTTON' && !tgt.hasAttribute('type')){
            tgt.setAttribute('type','button');
        }
        // Prevent anchors with href="#" from causing navigation
        var a = e.target.closest ? e.target.closest('a[href="#"]') : null;
        if(a){ e.preventDefault(); }
    }catch(err){ /* swallow */ }
}, true);

(function(){
    // Selector corto
    window.$ = function(s){ return document.querySelector(s); };

    // Flag de depuración y ayudante (puede activarse configurando localStorage 'mini_pi_debug' = '1')
    window.DEBUG = (localStorage.getItem('mini_pi_debug') === '1') || false;
    window.dlog = function(){ if(window.DEBUG) { try { console.log.apply(console, arguments); } catch(e) { /* safe */ } } };

    // Ayudante pequeño de debounce para eventos de UI
    window.debounce = function(fn, wait){
        var t;
        return function(){
            var args = arguments;
            var ctx = this;
            clearTimeout(t);
            t = setTimeout(function(){ fn.apply(ctx, args); }, wait || 200);
        };
    };

    // ========== TOASTS ==========
    function ensureToastContainer(){
        var c = document.getElementById('toast-container'); if(c) return c;
        c = document.createElement('div'); c.id = 'toast-container'; c.setAttribute('role','status'); c.setAttribute('aria-live','polite');
        c.style.position = 'fixed';
        c.style.right = '16px';
        c.style.bottom = '16px';
        c.style.zIndex = 9999;
        c.style.display = 'flex';
        c.style.flexDirection = 'column';
        c.style.gap = '8px';
        c.style.maxWidth = '360px';
        c.style.alignItems = 'flex-end';
        document.body.appendChild(c);

        // Inyectar CSS responsivo una sola vez y conectar manejador de resize
        if(typeof window._miniPiResponsiveInjected === 'undefined'){
            try{ injectResponsiveStyles(); }catch(e){}
            try{ updateMobileClass(); window.addEventListener('resize', debounce(updateMobileClass, 150)); }catch(e){}
            window._miniPiResponsiveInjected = true;
        }

        return c;
    }
    window.ensureToastContainer = ensureToastContainer;

    // Insertar una hoja de estilos pequeña para mejorar la responsividad móvil en tiempo de ejecución
    function injectResponsiveStyles(){
        if(document.getElementById('mini-pi-responsive')) return;
        var css = '\n/* mini-pi responsive helpers */\n@media (max-width: 768px){\n  .mini-pi-mobile .sidebar{ position:fixed; left:0; top:0; bottom:0; width:260px; transform:translateX(-100%); transition:transform .25s ease; z-index:10000; background:var(--sidebar-bg,#111); padding:12px; overflow:auto; }\n  .mini-pi-mobile .sidebar.open{ transform:translateX(0); }\n  .menu-toggle{ display:inline-block; font-size:20px; padding:8px 10px; margin-right:8px; }\n}\n/* Tables: horizontal scroll on small screens */\n.products-table, .sales-table, .users-table{ width:100%; display:block; overflow:auto; -webkit-overflow-scrolling:touch; }\n.products-table thead, .sales-table thead, .users-table thead{ display:table; width:100%; table-layout:fixed; }\n.products-table tbody, .sales-table tbody, .users-table tbody{ display:block; }\n.toast{ box-sizing:border-box; max-width:100%; padding:10px 12px; }\n.toast .toast-undo{ margin-left:12px; }\n.btn{ touch-action:manipulation; }\n';
        var s = document.createElement('style'); s.id = 'mini-pi-responsive'; s.appendChild(document.createTextNode(css)); document.head.appendChild(s);
    }

    // Añadir/eliminar una clase en body y adaptar contenedor de toast para pantallas pequeñas
    function updateMobileClass(){
        var isMobile = window.innerWidth <= 768;
        document.body.classList.toggle('mini-pi-mobile', isMobile);
        var c = document.getElementById('toast-container');
        if(c){
            if(isMobile){
                c.style.left = '50%';
                c.style.right = 'auto';
                c.style.transform = 'translateX(-50%)';
                c.style.width = 'calc(100% - 32px)';
                c.style.maxWidth = '600px';
                c.style.alignItems = 'center';
            } else {
                c.style.left = '';
                c.style.right = '16px';
                c.style.transform = '';
                c.style.width = '';
                c.style.maxWidth = '';
                c.style.alignItems = 'flex-end';
            }
        }
    }

    window.showToast = function(msg, type, options){
        options = options || {};
        var container = ensureToastContainer();
        var t = document.createElement('div');
        t.style.borderRadius = '4px';
        t.style.color = '#fff';
        t.style.minWidth = '80px';
        t.style.boxShadow = '0 2px 8px rgba(0,0,0,0.2)';
        t.style.animation = 'slideIn 0.2s ease-out';
        if(type === 'error'){
            t.style.background = '#e74c3c';
        } else if(type === 'warn'){
            t.style.background = '#f39c12';
        } else if(type === 'info'){
            t.style.background = '#17a2b8';
        } else {
            t.style.background = '#27ae60';
        }
        // Sanitizar mensaje para prevenir XSS
        t.textContent = window.escapeHtml(msg);
        
        // Si hay undo callback, agregar botón
        if(options.onUndo){
            var undoBtn = document.createElement('button');
            undoBtn.type = 'button';
            undoBtn.className = 'toast-undo';
            undoBtn.textContent = 'Deshacer';
            undoBtn.style.background = 'rgba(255,255,255,0.25)';
            undoBtn.style.border = 'none';
            undoBtn.style.color = '#fff';
            undoBtn.style.cursor = 'pointer';
            undoBtn.style.padding = '4px 8px';
            undoBtn.style.borderRadius = '4px';
            undoBtn.style.marginLeft = '12px';
            undoBtn.style.fontSize = '12px';
            undoBtn.addEventListener('click', function(e){
                e.stopPropagation();
                options.onUndo();
                try{ container.removeChild(t); }catch(e){}
            });
            t.appendChild(undoBtn);
        }
        
        container.appendChild(t);
        var timeout = options.timeout || 3500;
        setTimeout(function(){ 
            t.style.animation = 'slideOut 0.25s ease-in forwards';
            setTimeout(function(){ try{ container.removeChild(t); }catch(e){} }, 250); 
        }, timeout);
    };

    // ========== CONFIRM MODAL (NO BLOQUEANTE) ==========
    window.showConfirm = function(message, onOk, onCancel){
        var overlay = document.createElement('div'); overlay.className = 'confirm-overlay';
        overlay.style.position = 'fixed'; overlay.style.left = 0; overlay.style.top = 0; overlay.style.right = 0; overlay.style.bottom = 0;
        overlay.style.background = 'rgba(0,0,0,0.4)'; overlay.style.display = 'flex'; overlay.style.alignItems = 'center'; overlay.style.justifyContent = 'center'; overlay.style.zIndex = 10000;
        var box = document.createElement('div'); box.className = 'confirm-box';
        box.style.background = '#fff'; box.style.padding = '16px'; box.style.borderRadius = '6px'; box.style.maxWidth = '420px'; box.style.boxShadow = '0 6px 18px rgba(0,0,0,0.15)';
        var msg = document.createElement('div'); msg.style.marginBottom = '12px'; msg.textContent = message;
            var actions = document.createElement('div'); actions.style.textAlign = 'right'; actions.style.marginTop = '16px';
            var btnCancel = document.createElement('button'); btnCancel.className = 'btn ghost'; btnCancel.textContent = 'Cancelar'; btnCancel.type = 'button'; btnCancel.style.marginRight = '8px';
            var btnOk = document.createElement('button'); btnOk.className = 'btn danger'; btnOk.textContent = 'Confirmar'; btnOk.type = 'button';
            actions.appendChild(btnCancel); actions.appendChild(btnOk);
        box.appendChild(msg); box.appendChild(actions); overlay.appendChild(box); document.body.appendChild(overlay);
        function cleanup(){ try{ document.body.removeChild(overlay); }catch(e){} }
        btnCancel.addEventListener('click', function(){ cleanup(); if(typeof onCancel === 'function') onCancel(); });
        btnOk.addEventListener('click', function(){ cleanup(); if(typeof onOk === 'function') onOk(); });
    };

    // ============================================================
    // SECTION: UTILIDADES GENERALES
    // ============================================================
    // Helpers para manipulación de DOM, escape de HTML, etc.

    window.createEl = function(tag, text){ var e = document.createElement(tag); if(text) e.textContent = text; return e; };

    function escapeHtml(s){
        return String(s).replace(/[&<>"'`]/g, function(m){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;",'`':'&#96;'}[m] || m; });
    }
    window.escapeHtml = escapeHtml;

    // ============================================================
    // SECTION: TOOLTIPS
    // ============================================================
    // Muestra información adicional en hover

    window.addTooltip = function(element, text){
        element.setAttribute('data-tooltip', text);
        element.style.position = 'relative';
        element.style.cursor = 'help';
        element.setAttribute('title', text);
    };

    // ============================================================
    // SECTION: LOADING STATES (Overlays, botones cargando, etc)
    // ============================================================
    // Manejo de estado visual durante operaciones async


    var loadingState = {
        buttons: {},
        fields: {}
    };

    window.setButtonLoading = function(button, isLoading, originalText){
        if(!button) return;
        
        if(isLoading){
            originalText = originalText || button.textContent;
            loadingState.buttons[button.id || 'btn-' + Date.now()] = originalText;
            button.classList.add('loading');
            button.disabled = true;
            button.setAttribute('aria-busy', 'true');
            button.textContent = '';
            button.dataset.originalText = originalText;
        } else {
            button.classList.remove('loading');
            button.disabled = false;
            button.removeAttribute('aria-busy');
            var text = button.dataset.originalText || 'Guardar';
            button.textContent = text;
        }
    };

    window.setFormLoading = function(form, isLoading){
        if(!form) return;
        
        var inputs = form.querySelectorAll('input, select, textarea, button');
        var saveButtons = form.querySelectorAll('button[type="submit"], .btn.primary, .btn:not(.ghost)');
        
        inputs.forEach(function(input){
            if(isLoading){
                input.disabled = true;
                input.setAttribute('aria-disabled', 'true');
                loadingState.fields[input.id || 'field-' + Date.now()] = true;
            } else {
                input.disabled = false;
                input.removeAttribute('aria-disabled');
            }
        });
        
        saveButtons.forEach(function(btn){
            window.setButtonLoading(btn, isLoading);
        });
    };

    window.showLoadingOverlay = function(message){
        var overlay = document.createElement('div');
        overlay.id = 'loadingOverlay';
        overlay.className = 'loading-overlay';
        overlay.innerHTML = '<div class="loading-message"><div class="spinner"></div><p>' + (message || 'Cargando...') + '</p></div>';
        document.body.appendChild(overlay);
        return overlay;
    };

    window.hideLoadingOverlay = function(){
        var overlay = document.getElementById('loadingOverlay');
        if(overlay){
            overlay.classList.add('hidden');
            setTimeout(function(){
                try { overlay.parentNode.removeChild(overlay); } catch(e){}
            }, 300);
        }
    };

    window.withLoading = function(fn, button, message){
        return function(){
            var args = arguments;
            if(button) window.setButtonLoading(button, true);
            if(message) window.showLoadingOverlay(message);
            
            try {
                var result = fn.apply(this, args);
                
                if(result && typeof result.then === 'function'){
                    return result.finally(function(){
                        if(button) window.setButtonLoading(button, false);
                        window.hideLoadingOverlay();
                    });
                } else {
                    if(button) window.setButtonLoading(button, false);
                    window.hideLoadingOverlay();
                    return result;
                }
            } catch(e){
                if(button) window.setButtonLoading(button, false);
                window.hideLoadingOverlay();
                throw e;
            }
        };
    };


    // ============================================================
    // SECTION: INPUT SANITIZATION (Sanitización defensiva)
    // ============================================================
    // Prevenir XSS básico y validar entrada
    window.sanitizeInput = function(str){
        if(typeof str !== 'string') return str;
        return str
            .replace(/[<>"']/g, function(match){
                var map = {'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#x27;'};
                return map[match];
            })
            .trim();
    };
    
    window.sanitizeSearch = function(str){
        if(typeof str !== 'string') return '';
        return str.replace(/[<>"]/g, '').trim().toLowerCase();
    };

    // ============================================================
    // SECTION: INPUT VALIDATION (Validación en tiempo real)
    // ============================================================
    // Setup de validación automática en inputs
    window.setupInputValidation = function(input, validator, errorMsg){
        input.addEventListener('blur', function(){
            if(!validator(input.value)){
                input.style.borderColor = '#e74c3c';
                input.style.background = 'rgba(231, 76, 60, 0.08)';
                if(errorMsg && !input.nextElementSibling){
                    var err = document.createElement('div');
                    err.className = 'input-error';
                    err.style.color = '#e74c3c';
                    err.style.fontSize = '12px';
                    err.style.marginTop = '4px';
                    err.textContent = errorMsg;
                    input.parentNode.insertBefore(err, input.nextSibling);
                }
            } else {
                input.style.borderColor = '';
                input.style.background = '';
                if(input.nextElementSibling && input.nextElementSibling.className === 'input-error'){
                    input.parentNode.removeChild(input.nextElementSibling);
                }
            }
        });
        input.addEventListener('input', function(){
            if(input.style.borderColor === 'rgb(231, 76, 60)'){
                if(validator(input.value)){
                    input.style.borderColor = '#27ae60';
                    if(input.nextElementSibling && input.nextElementSibling.className === 'input-error'){
                        input.parentNode.removeChild(input.nextElementSibling);
                    }
                }
            }
        });
    };
    // ============================================================
    // SECTION: CSV EXPORT HELPERS (Exportación de datos)
    // ============================================================
    // Funciones para convertir datos a CSV y descargar
    window.escapeCsvField = function(val){
        if(val === null || val === undefined) return '';
        var s = String(val);
        if(s.indexOf('"') !== -1 || s.indexOf(',') !== -1 || s.indexOf('\n') !== -1){
            return '"' + s.replace(/"/g,'""') + '"';
        }
        return s;
    };
    window.toCSV = function(arr, fields, headers){
        var out = '';
        if(headers && headers.length) out += headers.map(window.escapeCsvField).join(',') + '\n';
        arr.forEach(function(item){ var row = fields.map(function(f){ return window.escapeCsvField(item[f]); }).join(','); out += row + '\n'; });
        return out;
    };
    window.downloadCSV = function(filename, csvContent){
        var blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        if(window.navigator && window.navigator.msSaveOrOpenBlob){ window.navigator.msSaveOrOpenBlob(blob, filename); }
        else { var link = document.createElement('a'); if(link.download !== undefined){ var url = URL.createObjectURL(blob); link.setAttribute('href', url); link.setAttribute('download', filename); link.style.visibility = 'hidden'; document.body.appendChild(link); link.click(); document.body.removeChild(link); setTimeout(function(){ URL.revokeObjectURL(url); }, 1000); } }
    };

    // ============================================================
    // SECTION: CACHE MANAGEMENT (Almacenamiento local + API)
    // ============================================================
    // Gestión de caché con sincronización a API
    // Concepto:
    // - api-client.js proporciona getProducts/getSales/getUsers (ASYNC - fetcha de API)
    // - Inicio.js necesita versiones SÍNCRONAS para renderizar UI
    // - Solución: cache local + reload functions para actualizar async
    
    // Usar caché global (definido al inicio del archivo)
    // window._cache está disponible globalmente
    
    // Cargar caché inicial desde localStorage
    (function() {
        ['products', 'sales', 'users'].forEach(function(key) {
            try {
                var raw = localStorage.getItem('mini_pi_' + key);
                if(raw) window._cache[key] = JSON.parse(raw);
                // Cargar también timestamps de sincronización
                var sync = localStorage.getItem('mini_pi_' + key + '_sync');
                if(sync) window._cache.lastSync[key] = sync;
            } catch(e) {
                console.warn('[CACHE] Error loading ' + key, e);
            }
        });
    })();
    
    // Versión síncrona que retorna caché (para uso en renderizado)
    window.getProducts = function() {
        return window._cache.products || [];
    };
    
    window.getSales = function() {
        return window._cache.sales || [];
    };
    
    window.getUsers = function() {
        return window._cache.users || [];
    };
    
    // Guardar en caché + localStorage
    window.saveProducts = function(list) {
        window._cache.products = list;
        window._cache.lastSync.products = new Date().toISOString();
        localStorage.setItem('mini_pi_products', JSON.stringify(list));
        localStorage.setItem('mini_pi_products_sync', window._cache.lastSync.products);
        // Notify dashboard metrics / other UI that products changed
        try {
            if(typeof window.renderDashboardMetrics === 'function'){
                // Only refresh dashboard metrics immediately when the user is viewing the dashboard.
                // If the user is on another view (e.g. 'productos'), avoid injecting metrics into the current viewRoot.
                try{
                    var active = document.querySelector('.nav-item.active');
                    var currentView = active && active.dataset ? active.dataset.view : '';
                }catch(e){ var currentView = ''; }

                if(currentView === 'dash' || !currentView){
                    // debounce a short time to avoid too many re-renders
                    if(window._renderDashboardMetricsTimeout) clearTimeout(window._renderDashboardMetricsTimeout);
                    window._renderDashboardMetricsTimeout = setTimeout(function(){ window.renderDashboardMetrics(); }, 200);
                } else {
                    // Defer metric refresh: mark a flag so that when user opens dashboard it will refresh.
                    try{ window._dashboardMetricsStale = true; }catch(e){}
                }
            }
        } catch(e){ /* ignore */ }
    };
    
    window.saveSales = function(list) {
        window._cache.sales = list;
        window._cache.lastSync.sales = new Date().toISOString();
        localStorage.setItem('mini_pi_sales', JSON.stringify(list));
        localStorage.setItem('mini_pi_sales_sync', window._cache.lastSync.sales);
    };

    // Notify dashboard metrics when sales change (debounced to avoid thrashing)
    try{
        if(typeof window.renderDashboardMetrics === 'function'){
            if(window._renderDashboardMetricsTimeout) clearTimeout(window._renderDashboardMetricsTimeout);
            window._renderDashboardMetricsTimeout = setTimeout(function(){ try{ window.renderDashboardMetrics(); }catch(e){} }, 200);
        }
    }catch(e){ /* ignore */ }
    
    window.saveUsers = function(list) {
        window._cache.users = list;
        window._cache.lastSync.users = new Date().toISOString();
        localStorage.setItem('mini_pi_users', JSON.stringify(list));
        localStorage.setItem('mini_pi_users_sync', window._cache.lastSync.users);
    };
    
    // Helper para mostrar estado de caché
    window.getCacheStatus = function(type){
        var sync = window._cache.lastSync[type];
        if(!sync) return ' No sincronizado';
        var date = new Date(sync);
        var mins = Math.floor((Date.now() - date.getTime()) / 60000);
        if(mins < 1) return ' Sincronizado hace poco';
        if(mins < 60) return ' Hace ' + mins + ' min';
        return ' Hace horas';
    };
    
    // Funciones async para recargar desde API (se llaman cuando se abre una vista)
    window.reloadProducts = async function() {
        try {
            // Usar apiFetch directamente (definido en api-client.js)
            if(!window.apiFetch) {
                console.log('[RELOAD] apiFetch no disponible, usando cache');
                return window._cache.products || [];
            }
            
            console.log('[RELOAD] reloadProducts: calling apiFetch...');
            var data = await window.apiFetch('/products.php');
            console.log('[RELOAD] reloadProducts: received', data && data.length ? (data.length + ' items') : data);
            
            // Registrar timestamp de sincronización
            window._cache.lastSync.products = new Date().toISOString();
            
            if(Array.isArray(data) && data.length > 0) {
                // Preserve local edits
                var cachedProducts = window._cache.products || [];
                console.log('[RELOAD] reloadProducts: current cache has', cachedProducts.length, 'items');
                
                // Merge: keep API data but preserve local edits
                data = data.map(function(p){
                    var localVersion = cachedProducts.find(function(cp){ return String(cp.id) === String(p.id); });
                    if(localVersion) {
                        console.log('[RELOAD] Merging local edits for product id=' + p.id);
                        p.qty = localVersion.qty !== undefined ? localVersion.qty : p.qty;
                        p.price = localVersion.price !== undefined ? localVersion.price : p.price;
                        p.name = localVersion.name !== undefined ? localVersion.name : p.name;
                        p.sku = localVersion.sku !== undefined ? localVersion.sku : p.sku;
                    }
                    return p;
                });
                
                // Add local-only products
                cachedProducts.forEach(function(local) {
                    var existsInAPI = data.find(function(api){ return String(api.id) === String(local.id); });
                    if(!existsInAPI) {
                        console.log('[RELOAD] Keeping local-only product id=' + local.id);
                        data.push(local);
                    }
                });
                
                window._cache.products = data;
                localStorage.setItem('mini_pi_products', JSON.stringify(data));
                localStorage.setItem('mini_pi_products_sync', window._cache.lastSync.products);
                console.log('[RELOAD] reloadProducts: final merged result has', data.length, 'items');
            }
            return window._cache.products || [];
        } catch(err) {
            console.error('[RELOAD] Error reloading products:', err);
            // Mostrar advertencia de conexión pero permitir usar caché local
            var msg = err.message || 'Error desconocido';
            if(msg.includes('HTTP')) window.showToast('  Servidor no responde: usando caché local', 'warn');
            return window._cache.products || [];
        }
    };
    
    window.reloadSales = async function() {
        try {
            if(!window.apiFetch) {
                console.log('[RELOAD] apiFetch no disponible, usando cache');
                return window._cache.sales || [];
            }
            
            console.log('[RELOAD] reloadSales: calling apiFetch...');
            var data = await window.apiFetch('/sales.php');
            console.log('[RELOAD] reloadSales: received', data && data.length ? (data.length + ' items') : data);
            
            // Registrar timestamp de sincronización
            window._cache.lastSync.sales = new Date().toISOString();
            
            if(Array.isArray(data) && data.length > 0) {
                var products = window.getProducts() || [];
                var cachedSales = window._cache.sales || [];
                console.log('[RELOAD] reloadSales: current cache has', cachedSales.length, 'items');
                
                data = data.map(function(s){
                    var prod = products.find(function(p){ return String(p.id) === String(s.product_id); });
                    var sku = prod ? (prod.sku || '') : (s.sku || '');
                    
                    var normalized = {
                        id: s.id,
                        product_id: s.product_id,
                        productId: s.product_id,
                        productName: s.productName || s.product_name || '',
                        product_name: s.product_name || s.productName || '',
                        sku: sku,
                        qty: s.qty,
                        price: s.price,
                        unitPrice: s.unitPrice || s.price,
                        total: s.total,
                        user_id: s.user_id,
                        username: s.username || s.user,
                        user: s.user || s.username || '',
                        date: s.date
                    };
                    
                    var localVersion = cachedSales.find(function(cs){ return String(cs.id) === String(s.id); });
                    if(localVersion) {
                        console.log('[RELOAD] Merging local edits for sale id=' + s.id);
                        normalized.qty = localVersion.qty !== undefined ? localVersion.qty : normalized.qty;
                        normalized.unitPrice = localVersion.unitPrice !== undefined ? localVersion.unitPrice : normalized.unitPrice;
                        normalized.total = localVersion.total !== undefined ? localVersion.total : normalized.total;
                        normalized.user = localVersion.user !== undefined ? localVersion.user : normalized.user;
                        normalized.productId = localVersion.productId !== undefined ? localVersion.productId : normalized.productId;
                        normalized.productName = localVersion.productName !== undefined ? localVersion.productName : normalized.productName;
                    }
                    
                    return normalized;
                });
                
                var merged = data.slice();
                cachedSales.forEach(function(local) {
                    var existsInAPI = data.find(function(api){ return String(api.id) === String(local.id); });
                    if(!existsInAPI) {
                        console.log('[RELOAD] Keeping local-only sale id=' + local.id);
                        merged.push(local);
                    }
                });
                
                window._cache.sales = merged;
                localStorage.setItem('mini_pi_sales', JSON.stringify(merged));
                localStorage.setItem('mini_pi_sales_sync', window._cache.lastSync.sales);
                console.log('[RELOAD] reloadSales: final merged result has', merged.length, 'items');
            }
            return window._cache.sales || [];
        } catch(err) {
            console.error('[RELOAD] Error reloading sales:', err);
            var msg = err.message || 'Error desconocido';
            if(msg.includes('HTTP')) window.showToast('  Servidor no responde: usando caché local', 'warn');
            return window._cache.sales || [];
        }
    };
    
    window.reloadUsers = async function() {
        try {
            if(!window.apiFetch) {
                console.log('[RELOAD] apiFetch no disponible, usando cache');
                return window._cache.users || [];
            }
            
            console.log('[RELOAD] reloadUsers: calling apiFetch...');
            var data = await window.apiFetch('/users.php');
            console.log('[RELOAD] reloadUsers: initial response', data);
            
            // Registrar timestamp de sincronización
            window._cache.lastSync.users = new Date().toISOString();
            
            // Si no es array, intentar fallbacks
            if(!Array.isArray(data) || data.length === 0){
                try {
                    console.log('[RELOAD] reloadUsers: attempting fallback endpoints');
                    var fb;
                    try {
                        fb = await window.apiFetch('/backend/obtener-usuarios.php');
                    } catch(e) {
                        fb = null;
                    }
                    if(!fb || (!Array.isArray(fb) && !(fb && fb.usuarios && Array.isArray(fb.usuarios)))){
                        try {
                            fb = await window.apiFetch('/obtener-usuarios.php');
                        } catch(e) {
                            fb = null;
                        }
                    }
                    if(fb && Array.isArray(fb)){
                        data = fb;
                    } else if(fb && fb.usuarios && Array.isArray(fb.usuarios)){
                        data = fb.usuarios;
                    }
                    console.log('[RELOAD] reloadUsers: fallback response', data);
                } catch(ferr){ 
                    console.warn('[RELOAD] reloadUsers: fallback failed', ferr); 
                }
            }

            if(Array.isArray(data) && data.length > 0) {
                var cachedUsers = window._cache.users || [];
                console.log('[RELOAD] reloadUsers: current cache has', cachedUsers.length, 'items');
                
                data = data.map(function(u){
                    var localVersion = cachedUsers.find(function(cu){ return String(cu.id) === String(u.id); });
                    if(localVersion) {
                        console.log('[RELOAD] Merging local edits for user id=' + u.id);
                        u.username = localVersion.username !== undefined ? localVersion.username : u.username;
                        u.email = localVersion.email !== undefined ? localVersion.email : u.email;
                        u.role = localVersion.role !== undefined ? localVersion.role : u.role;
                        u.active = localVersion.active !== undefined ? localVersion.active : u.active;
                    }
                    return u;
                });
                
                cachedUsers.forEach(function(local) {
                    var existsInAPI = data.find(function(api){ return String(api.id) === String(local.id); });
                    if(!existsInAPI) {
                        console.log('[RELOAD] Keeping local-only user id=' + local.id);
                        data.push(local);
                    }
                });
                
                window._cache.users = data;
                localStorage.setItem('mini_pi_users', JSON.stringify(data));
                localStorage.setItem('mini_pi_users_sync', window._cache.lastSync.users);
                console.log('[RELOAD] reloadUsers: final merged result has', data.length, 'items');
            }
            return window._cache.users || [];
        } catch(err) {
            console.error('[RELOAD] Error reloading users:', err);
            var msg = err.message || 'Error desconocido';
            if(msg.includes('HTTP')) window.showToast('  Servidor no responde: usando caché local', 'warn');
            return window._cache.users || [];
        }
    };
    
    // ============================================================
    // SECTION: PRODUCT STOCK MANAGEMENT (Ajuste de inventario)
    // ============================================================
    // Funciones para modificar cantidad de productos
    window.adjustProductStockForSale = function(productIdOrSku, deltaQty){
        var products = window.getProducts();
        var p = products.find(function(x){ return x.id===productIdOrSku || x.sku===productIdOrSku });
        if(!p) return false;
        p.qty = Math.max(0, (p.qty||0) + deltaQty);
        window.saveProducts(products);
        return true;
    };

    // ============================================================
    // SECTION: LOGIN INITIALIZATION (Autenticación)
    // ============================================================
    // Manejo del formulario de login en index.php
function performLogin(){
    var userEl = document.getElementById('username');
    var passEl = document.getElementById('password');
    var user = userEl ? userEl.value.trim() : '';
    var pass = passEl ? passEl.value.trim() : '';
    
    if(!user || !pass){ 
        window.showToast('Introduce usuario y contraseña','error'); 
        return; 
    }
    
    if(typeof window.loginUser !== 'function') {
        window.showToast(' Cargando...', 'warn');
        setTimeout(performLogin, 300);
        return;
    }
    
    // Sanitizar entrada
    user = window.sanitizeInput(user);
    
    // Mostrar estado de carga
    var loginBtn = document.getElementById('loginBtn');
    if(loginBtn){
        loginBtn.disabled = true;
        loginBtn.textContent = ' Iniciando...';
    }

    window.loginUser(user, pass).then(function(result){
        if(result && result.success){
            localStorage.setItem('mini_pi_role', result.role);
            localStorage.setItem('mini_pi_user', result.user);
            window.showToast('¡Sesión iniciada!', 'success');
            setTimeout(function(){ window.location.href = 'dashboard.php'; }, 500);
        } else {
            var msg = result && result.error ? result.error : 'Usuario o contraseña incorrectos';
            window.showToast(msg,'error');
            if(loginBtn){
                loginBtn.disabled = false;
                loginBtn.textContent = 'Iniciar sesión';
            }
        }
    }).catch(function(error){
        var msg = error && error.message ? error.message : 'Error de conexión';
        window.showToast(msg, 'error');
        if(loginBtn){
            loginBtn.disabled = false;
            loginBtn.textContent = 'Iniciar sesión';
        }
    });

}
var loginBtn = document.getElementById('loginBtn');
if(loginBtn){ 
    loginBtn.addEventListener('click', performLogin);
}

})();


/* ================================================================================
     Sección 2: Lógica y vistas para administradores
     ================================================================================
     Define `window.initAdmin()` para inicializar la interfaz y las funcionalidades
     del panel de administración. Depende de utilidades y cache definidas en la
     Sección 1.
 ================================================================================ */

(function(){
    function initAdmin(){
        // Obtener elementos del dashboard
        var sidebar = window.$('#sidebar');
        var viewRoot = window.$('#viewRoot');
        var topTitle = window.$('#top-title');
        var roleLabel = window.$('#roleLabel');
        var logoutBtn = window.$('#logoutBtn');
        var changePasswordBtn = window.$('#changePasswordBtn');
        var role = localStorage.getItem('mini_pi_role');
        var user = localStorage.getItem('mini_pi_user') || 'Usuario';
        if(!role){ window.location.href = './index.php'; return; }
        
        // Mostrar perfil con estado de sincronización
        function updateUserProfile(){
            var lastSync = window._cache.lastSync.products ? new Date(window._cache.lastSync.products).toLocaleTimeString() : 'Nunca';
            roleLabel.textContent = user + ' · Administrador · ' + lastSync;
            roleLabel.setAttribute('title', 'Último sync: ' + lastSync);
        }
        updateUserProfile();
        setInterval(updateUserProfile, 30000); // Actualizar cada 30s
        
        // Hamburger menu para mobile
        if(window.innerWidth <= 768 || true){ // Siempre agregar el botón (mejor dar soporte en móviles)
            var topActionsContainer = window.$('#logoutBtn') && window.$('#logoutBtn').parentElement;
            if(topActionsContainer){
                // Evitar duplicar el botón si ya existe (reinicios/auto-init)
                if(!document.querySelector('.menu-toggle')){
                        try { if(sidebar && !sidebar.getAttribute('role')) sidebar.setAttribute('role','navigation'); } catch(e){}
                        sidebar.innerHTML = ''; 
                        var ul = document.createElement('ul'); 
                        ul.className='nav-list nav-hierarchical';
                        ul.setAttribute('role','menu');
                        if(!ul.id) ul.id = 'main-menu';
                        var currentCategory = null;
                        var categoryGroup = null;
                        var menuToggle = document.createElement('button');
                        menuToggle.className = 'menu-toggle';
                        menuToggle.setAttribute('type','button');
                        menuToggle.innerHTML = '☰';
                        menuToggle.setAttribute('aria-label','Alternar menú');
                        menuToggle.setAttribute('aria-expanded','false');
                        menuToggle.addEventListener('click', function(){
                            var isOpen = sidebar.classList.toggle('open');
                            try{ menuToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false'); }catch(e){}
                        });
                        topActionsContainer.insertBefore(menuToggle, topActionsContainer.firstChild);
                }

                // Cerrar menú si el usuario hace clic fuera del sidebar o del toggle
                document.addEventListener('click', function(e){
                    if(!e.target.closest('.sidebar') && !e.target.closest('.menu-toggle')){
                        sidebar.classList.remove('open');
                        var t = document.querySelector('.menu-toggle'); if(t) t.setAttribute('aria-expanded','false');
                    }
                });
            }
        }
        
        // ============================================================
        // ADMIN: SESSION HANDLERS (Cerrar sesión, cambiar contraseña)
        // ============================================================
        if(changePasswordBtn){
            changePasswordBtn.addEventListener('click', function(){
                showChangePasswordForm();
            });
        }
        
        if(logoutBtn){
            logoutBtn.addEventListener('click', function(){
                localStorage.removeItem('mini_pi_role');
                localStorage.removeItem('mini_pi_user');
                // Intentar cerrar sesión en servidor si la API está disponible
                if(typeof window.logoutUser === 'function'){
                    window.logoutUser().finally(function(){ window.location.href = './index.php'; });
                } else {
                    window.location.href = './index.php';
                }
            });
        }

        // ========== FUNCIÓN CAMBIAR CONTRASEÑA ==========
        function showChangePasswordForm(){
            var modal = window.createEl('div', '');
            modal.id = 'changePasswordModal';
            modal.className = 'modal';
            modal.innerHTML = `
                <div class="modal-content">
                    <h3>Cambiar contraseña</h3>
                    <form id="changePasswordForm">
                        <label>Contraseña actual</label>
                        <input type="password" id="oldPassword" required placeholder="Contraseña actual" />
                        <label>Nueva contraseña</label>
                        <input type="password" id="newPassword" required placeholder="Nueva contraseña" />
                        <label>Confirmar nueva contraseña</label>
                        <input type="password" id="confirmPassword" required placeholder="Confirmar contraseña" />
                        <div style="margin-top:16px; display:flex; gap:8px">
                            <button type="submit" class="btn">Cambiar</button>
                            <button type="button" class="btn ghost" id="cancelChangePassword">Cancelar</button>
                        </div>
                    </form>
                </div>
            `;
            document.body.appendChild(modal);
            
            var form = window.$('#changePasswordForm');
            var oldPwd = window.$('#oldPassword');
            var newPwd = window.$('#newPassword');
            var confirmPwd = window.$('#confirmPassword');
            var cancelBtn = window.$('#cancelChangePassword');
            
            form.addEventListener('submit', async function(e){
                e.preventDefault();
                
                if(!oldPwd.value || !newPwd.value || !confirmPwd.value){
                    window.showToast('Completa todos los campos', 'error');
                    return;
                }
                
                if(newPwd.value !== confirmPwd.value){
                    window.showToast('Las contraseñas no coinciden', 'error');
                    return;
                }
                
                if(newPwd.value.length < 4){
                    window.showToast('La contraseña debe tener al menos 4 caracteres', 'error');
                    return;
                }
                
                try {
                    var result = await window.changePassword(oldPwd.value, newPwd.value);
                    if(result.success){
                        window.showToast('Contraseña actualizada correctamente', 'success');
                        modal.remove();
                    } else {
                        window.showToast(result.error || 'Error al cambiar contraseña', 'error');
                    }
                } catch(err){
                    window.showToast('Error: ' + (err.message || 'Error desconocido'), 'error');
                    console.error('Change password error:', err);
                }
            });
            
            cancelBtn.addEventListener('click', function(){
                modal.remove();
            });
            
            modal.addEventListener('click', function(e){
                if(e.target === modal) modal.remove();
            });
        }

        // ========== MENÚ JERÁRQUICO CON GRUPOS ==========
        // ============================================================
        // ADMIN: MENU STRUCTURE (Estructura del menú)
        // ============================================================
        // Definición de opciones del menú y su renderizado
        var menus = [
            {category: null, id:'dash', label:'Dashboard', icon:'📊'},
            {category: 'Inventario', id:'inventario', label:'Resumen', icon:'📦'},
            {category: 'Inventario', id:'productos', label:'Gestión productos', icon:'🛍️'},
            {category: 'Inventario', id:'inactivos', label:'Artículos inactivos', icon:'❌'},
            {category: 'Operaciones', id:'agregar', label:'Agregar producto', icon:'➕'},
            {category: 'Operaciones', id:'editar', label:'Editar/Eliminar', icon:'✏️'},
            {category: 'Reportes', id:'reporte', label:'Exportar datos', icon:'📥'},
            {category: 'Reportes', id:'historial', label:'Historial', icon:'📜'},
            {category: 'Administración', id:'usuarios', label:'Gestión usuarios', icon:'👥'}
        ];

        // Render sidebar jerárquico
        // Añadir roles ARIA: el contenedor principal actúa como navegación y la lista como menu
        try { if(sidebar && !sidebar.getAttribute('role')) sidebar.setAttribute('role','navigation'); } catch(e){}
        try { if(sidebar && !sidebar.getAttribute('aria-label')) sidebar.setAttribute('aria-label','Menú de navegación'); } catch(e){}
        sidebar.innerHTML = ''; 
        var ul = document.createElement('ul'); 
        ul.className='nav-list nav-hierarchical';
        if(!ul.id) ul.id = 'main-menu';
        // Accessibility: menuitems must be contained in a menu or menubar
        try { ul.setAttribute('role','menu'); ul.setAttribute('aria-label','Menú principal'); } catch(e){}
        var currentCategory = null;
        var categoryGroup = null;
        
        menus.forEach(function(item, idx){ 
            if(item.category && item.category !== currentCategory){
                if(categoryGroup && categoryGroup.parentNode){
                    // Cerrar grupo anterior si existe
                }
                currentCategory = item.category;
                var catHeader = document.createElement('li');
                catHeader.className = 'nav-category';
                catHeader.textContent = currentCategory;
                catHeader.style.fontWeight = '700';
                catHeader.style.fontSize = '12px';
                catHeader.style.color = '#9ca3af';
                catHeader.style.marginTop = '12px';
                catHeader.style.marginBottom = '6px';
                catHeader.style.paddingLeft = '12px';
                ul.appendChild(catHeader);
                categoryGroup = document.createElement('ul');
                categoryGroup.className = 'nav-sublist';
                // Sublistas deben estar dentro de un role=group para ARIA
                categoryGroup.setAttribute('role','group');
                categoryGroup.setAttribute('aria-label', currentCategory);
                categoryGroup.style.margin = '0';
                categoryGroup.style.paddingLeft = '0';
                ul.appendChild(categoryGroup);
            }
            
            var li = document.createElement('li'); 
            li.className='nav-item'; 
            li.dataset.view = item.id;
            li.setAttribute('role','menuitem');
            li.setAttribute('tabindex','0');
            li.style.display = 'flex';
            li.style.alignItems = 'center';
            li.style.gap = '8px';
            li.style.padding = item.category ? '8px 12px' : '10px 12px';
            li.style.borderRadius = '6px';
            li.style.marginBottom = '4px';
            li.style.cursor = 'pointer';
            li.style.transition = 'all 0.2s';
            var icon = document.createElement('span');
            icon.textContent = item.icon || '•';
            icon.style.fontSize = '16px';
            icon.style.minWidth = '20px';
            li.appendChild(icon);
            var label = document.createElement('span');
            label.textContent = item.label;
            li.appendChild(label);
            
            li.addEventListener('click', function(){ 
                document.querySelectorAll('.nav-item').forEach(function(n){n.classList.remove('active')}); 
                li.classList.add('active'); 
                renderView(item.id, item.label); 
                // Update URL without adding a history entry so back-button history stays clean
                try{
                    if(window.history && typeof window.history.replaceState === 'function'){
                        var cleanUrl = window.location.pathname;
                        var sep = cleanUrl.indexOf('?') === -1 ? '?' : '&';
                        var nextUrl = cleanUrl + sep + 'view=' + encodeURIComponent(item.id);
                        window.history.replaceState({view: item.id}, item.label || '', nextUrl);
                    }
                }catch(e){ /* ignore history errors */ }
                // On mobile, close the sidebar to reveal content
                try { if(window.innerWidth <= 768){ sidebar.classList.remove('open'); var t = document.querySelector('.menu-toggle'); if(t) t.setAttribute('aria-expanded','false'); } } catch(e){}
            });
            li.addEventListener('keydown', function(e){
                if(e.key === 'Enter' || e.key === ' '){
                    e.preventDefault();
                    li.click();
                }
            });
            li.addEventListener('mouseenter', function(){
                if(!li.classList.contains('active')){
                    li.style.background = 'rgba(255,255,255,0.08)';
                }
            });
            li.addEventListener('mouseleave', function(){
                if(!li.classList.contains('active')){
                    li.style.background = '';
                }
            });
            
            if(categoryGroup){
                // Cada elemento de menu dentro de una sublista debe mantener role=menuitem
                li.setAttribute('role','menuitem');
                categoryGroup.appendChild(li);
            } else {
                li.setAttribute('role','menuitem');
                ul.appendChild(li);
            }
        }); 
        
        sidebar.appendChild(ul);
        // Si existe un botón toggle, apuntarlo al menú para accesibilidad
        try { var tbtn = document.querySelector('.menu-toggle'); if(tbtn) tbtn.setAttribute('aria-controls', ul.id); } catch(e){}
        var first = sidebar.querySelector('.nav-item'); 
        // NOTA: El primer click se ejecutará DESPUÉS de que se expongan todas las funciones a window

        function renderView(viewId,label){ if(topTitle) topTitle.textContent = label; viewRoot.innerHTML = ''; var h = document.createElement('h3'); h.textContent = label; viewRoot.appendChild(h);
            if(viewId === 'dash'){
                if(window.renderDashboardMetrics) window.renderDashboardMetrics(); else viewRoot.appendChild(window.createEl('div','Panel (métricas no disponibles)'));
            } else if(viewId === 'inventario'){
                if(window.renderInventoryView) window.renderInventoryView(); else console.error('[renderView] renderInventoryView not available');
            } else if(viewId === 'reporte'){
                if(window.renderReportView) window.renderReportView(); else console.error('[renderView] renderReportView not available');
            } else if(viewId === 'productos'){
                // Recargar productos desde API antes de renderizar (mantener consistencia con vista vendedor)
                if(window.reloadProducts) {
                    window.reloadProducts().then(function(){ if(window.renderProductsTable) window.renderProductsTable(); }).catch(function(err){
                        console.error('[renderView admin] Error reloading products:', err);
                        if(window.renderProductsTable) window.renderProductsTable();
                    });
                } else {
                    if(window.renderProductsTable) window.renderProductsTable();
                }
            } else if(viewId === 'agregar'){
                if(window.showAddForm) window.showAddForm(); else console.error('[renderView] showAddForm not available');
            } else if(viewId === 'editar'){
                if(window.renderProductsTable) window.renderProductsTable(); else console.error('[renderView] renderProductsTable not available');
            } else if(viewId === 'inactivos'){
                if(window.renderInactiveProducts) window.renderInactiveProducts(); else console.error('[renderView] renderInactiveProducts not available');
            } else if(viewId === 'usuarios'){
                if(window.renderUsersManagement) window.renderUsersManagement(); else console.error('[renderView] renderUsersManagement not available');
            } else if(viewId === 'historial'){
                if(window.renderHistoryView) window.renderHistoryView(); else console.error('[renderView] renderHistoryView not available');
            } else { viewRoot.appendChild(window.createEl('div','Vista: '+viewId)); }
        }

        // ============================================================
        // ADMIN: PRODUCT TABLE
        // Muestra tabla de productos con búsqueda, filtros y acciones
        // ============================================================
        
        function renderProductsTable(){
            viewRoot.innerHTML = '';
            var wrap = document.createElement('div'); wrap.className='products-wrap';
            var tools = document.createElement('div'); tools.className='tools'; tools.style.display = 'flex'; tools.style.gap = '12px'; tools.style.flexWrap = 'wrap'; tools.style.alignItems = 'center'; tools.style.marginBottom = '12px';
            
            var addBtn = document.createElement('button'); 
            addBtn.className='btn'; 
            addBtn.textContent='+ Agregar'; 
            addBtn.type = 'button';
            addBtn.setAttribute('aria-label','Agregar nuevo producto');
            window.addTooltip(addBtn, 'Crear un nuevo producto');
            addBtn.addEventListener('click', function(){ var node = document.querySelector('.nav-item[data-view="agregar"]'); if(node) node.click(); else showAddForm(); });
            
            var search = document.createElement('input'); 
            search.placeholder='  Buscar por nombre o SKU'; 
            search.className='search';
            search.setAttribute('aria-label','Buscar productos');
            search.style.minWidth = '250px';
            //: Ctrl+K para buscar
            window._globalSearchShortcut = function(e){
                if((e.ctrlKey || e.metaKey) && e.key === 'k'){
                    e.preventDefault();
                    search.focus();
                }
            };
            if(!window._searchShortcutAdded){
                document.addEventListener('keydown', window._globalSearchShortcut);
                window._searchShortcutAdded = true;
            }
            
            var filterStatus = document.createElement('select');
            filterStatus.className = 'filter-select';
            filterStatus.innerHTML = '<option value="">Todos los estados</option><option value="active">Activos</option><option value="inactive">Inactivos</option>';
            filterStatus.setAttribute('aria-label','Filtrar por estado');
            
            var filterLowStock = document.createElement('button');
            filterLowStock.className = 'btn ghost small';
            filterLowStock.type = 'button';
            filterLowStock.textContent = '  Stock bajo (< 5)';
            filterLowStock.style.whiteSpace = 'nowrap';
            filterLowStock.style.fontSize = '13px';
            filterLowStock.setAttribute('aria-label','Filtrar productos con stock bajo');
            
            tools.appendChild(addBtn); 
            tools.appendChild(search); 
            tools.appendChild(filterStatus);
            tools.appendChild(filterLowStock);
            wrap.appendChild(tools);
            
            var table = document.createElement('table'); 
            table.className='products-table'; 
            table.setAttribute('role','table');
            table.innerHTML = '<thead><tr><th role="columnheader" aria-sort="none">Nombre</th><th role="columnheader" aria-sort="none">SKU</th><th role="columnheader" aria-sort="none">Cantidad</th><th role="columnheader" aria-sort="none">Precio</th><th role="columnheader">Estado</th><th role="columnheader">Acciones</th></tr></thead>';
            var tbody = document.createElement('tbody'); 
            table.appendChild(tbody);
            
            var allProducts = window.getProducts();
            var currentFilter = '';
            var currentStatus = '';
            var sortKey = null;
            var sortAsc = true;
            
            function refresh(searchTerm, status, lowStock){ 
                var products = allProducts.slice();
                
                if(searchTerm){
                    searchTerm = window.sanitizeSearch(searchTerm);
                    products = products.filter(function(p){
                        var name = (p.name || '').toLowerCase();
                        var sku = (p.sku || '').toLowerCase();
                        return name.includes(searchTerm) || sku.includes(searchTerm);
                    });
                }
                
                if(status === 'active'){
                    products = products.filter(function(p){ return p.active !== false; });
                } else if(status === 'inactive'){
                    products = products.filter(function(p){ return p.active === false; });
                }
                
                if(lowStock){
                    products = products.filter(function(p){ return (p.qty || 0) < 5; });
                }
                
                if(sortKey){
                    products.sort(function(a, b){
                        var aVal = a[sortKey];
                        var bVal = b[sortKey];
                        if(typeof aVal === 'string') aVal = aVal.toLowerCase();
                        if(typeof bVal === 'string') bVal = bVal.toLowerCase();
                        if(aVal < bVal) return sortAsc ? -1 : 1;
                        if(aVal > bVal) return sortAsc ? 1 : -1;
                        return 0;
                    });
                }
                
                tbody.innerHTML=''; 
                products.forEach(function(p){ 
                    var tr = document.createElement('tr');
                    tr.setAttribute('role','row');
                    tr.innerHTML = '<td role="cell">'+window.escapeHtml(p.name)+'</td><td role="cell">'+window.escapeHtml(p.sku||'')+'</td><td role="cell" style="text-align:center;font-weight:500">'+(p.qty||0)+'</td><td role="cell">'+((p.price!=null)?('$'+p.price.toFixed(2)):'—')+'</td><td role="cell"><span class="badge '+(p.active?'success':'muted')+'">'+(p.active? '✓ Activo':'⊘ Inactivo')+'</span></td>'; 
                    var actions = document.createElement('td');
                    actions.setAttribute('role','cell');
                    actions.style.whiteSpace = 'nowrap';
                    var edit = document.createElement('button'); 
                    edit.className='btn small'; 
                    edit.textContent=' Editar'; 
                    edit.type = 'button';
                    edit.setAttribute('aria-label','Editar '+p.name);
                    edit.addEventListener('click', function(){ showEditForm(p.id); }); 
                    var del = document.createElement('button'); 
                    del.className='btn small danger'; 
                    del.textContent=' Borrar'; 
                    del.type = 'button';
                    del.setAttribute('aria-label','Eliminar '+p.name);
                    del.addEventListener('click', function(){ 
                       window.showConfirm('¿Eliminar producto "'+p.name+'"?', function(){ 
                            removeProduct(p.id); 
                            allProducts = window.getProducts();
                            var searchVal = search && search.value ? search.value : '';
                            var statusVal = filterStatus && filterStatus.value ? filterStatus.value : '';
                            var lowStockActive = filterLowStock && filterLowStock.classList ? filterLowStock.classList.contains('active') : false;
                            refresh(searchVal, statusVal, lowStockActive); 
                        }); 
                    }); 
                    actions.appendChild(edit); 
                    actions.appendChild(del); 
                    tr.appendChild(actions); 
                    tbody.appendChild(tr); 
                }); 
            }
            
            var headers = table.querySelectorAll('thead th');
            headers.forEach(function(th, idx){
                if(idx < 4){
                    th.style.cursor = 'pointer';
                    th.style.userSelect = 'none';
                    var keys = ['name','sku','qty','price'];
                    var key = keys[idx];
                    th.addEventListener('click', function(){
                        if(sortKey === key){
                            sortAsc = !sortAsc;
                        } else {
                            sortKey = key;
                            sortAsc = true;
                        }
                        th.setAttribute('aria-sort', sortAsc ? 'ascending' : 'descending');
                        var searchVal = search && search.value ? search.value : '';
                        var statusVal = filterStatus && filterStatus.value ? filterStatus.value : '';
                        var lowStockActive = filterLowStock && filterLowStock.classList ? filterLowStock.classList.contains('active') : false;
                        refresh(searchVal, statusVal, lowStockActive);
                    });
                }
            });
            
            if(search) {
                // Debounce búsqueda para no filtrar en cada keystroke
                search.addEventListener('input', window.debounce(function(){ 
                    var statusVal = filterStatus && filterStatus.value ? filterStatus.value : '';
                    var lowStockActive = filterLowStock && filterLowStock.classList ? filterLowStock.classList.contains('active') : false;
                    var sanitized = window.sanitizeSearch(search.value);
                    refresh(sanitized, statusVal, lowStockActive); 
                }, 300));
            }
            
            if(filterStatus) {
                filterStatus.addEventListener('change', function(){
                    var searchVal = search && search.value ? search.value : '';
                    var lowStockActive = filterLowStock && filterLowStock.classList ? filterLowStock.classList.contains('active') : false;
                    refresh(searchVal, filterStatus.value, lowStockActive);
                });
            }
            
            if(filterLowStock) {
                filterLowStock.addEventListener('click', function(){
                    filterLowStock.classList.toggle('active');
                    if(filterLowStock.classList.contains('active')){
                        filterLowStock.style.background = '#f39c12';
                        filterLowStock.style.color = '#fff';
                    } else {
                        filterLowStock.style.background = '';
                        filterLowStock.style.color = '';
                    }
                    var searchVal = search && search.value ? search.value : '';
                    var statusVal = filterStatus && filterStatus.value ? filterStatus.value : '';
                    refresh(searchVal, statusVal, filterLowStock.classList.contains('active'));
                });
            }
            
            refresh('', '', false); 
            wrap.appendChild(table); 
            viewRoot.appendChild(wrap);
        }

        // ============================================================
        // ADMIN: ADD PRODUCT FORM
        // Formulario para agregar un nuevo producto
        // ============================================================
        
        function showAddForm(){
            viewRoot.innerHTML=''; 
            var form = document.createElement('form'); 
            form.className='product-form';
            form.setAttribute('novalidate','');
            
            var container = document.createElement('div');
            container.style.maxWidth = '600px';
            
            var nameLabel = document.createElement('label');
            nameLabel.textContent = 'Nombre del producto *';
            nameLabel.style.display = 'block';
            nameLabel.style.marginBottom = '4px';
            nameLabel.style.fontWeight = '500';
            
            var nameInput = document.createElement('input'); 
            nameInput.name = 'name';
            nameInput.setAttribute('required','');
            nameInput.setAttribute('aria-label','Nombre del producto');
            nameInput.placeholder = 'Ej: Laptop Dell XPS 13';
            nameInput.style.width = '100%';
            nameInput.style.padding = '10px';
            nameInput.style.marginBottom = '16px';
            nameInput.style.border = '2px solid #ddd';
            nameInput.style.borderRadius = '6px';
            nameInput.addEventListener('blur', function(){
                nameInput.value = window.sanitizeInput(nameInput.value);
            });
            window.setupInputValidation(nameInput, function(v){ return v.trim().length > 2; }, 'Mínimo 3 caracteres');
            
            var skuLabel = document.createElement('label');
            skuLabel.textContent = 'SKU / Código';
            skuLabel.style.display = 'block';
            skuLabel.style.marginBottom = '4px';
            skuLabel.style.fontWeight = '500';
            
            var skuInput = document.createElement('input'); 
            skuInput.name = 'sku';
            skuInput.placeholder = 'Ej: DELL-XPS-001';
            skuInput.setAttribute('aria-label','SKU del producto');
            skuInput.style.width = '100%';
            skuInput.style.padding = '10px';
            skuInput.style.marginBottom = '16px';
            skuInput.style.border = '2px solid #ddd';
            skuInput.style.borderRadius = '6px';
            
            var qtyLabel = document.createElement('label');
            qtyLabel.textContent = 'Cantidad inicial';
            qtyLabel.style.display = 'block';
            qtyLabel.style.marginBottom = '4px';
            qtyLabel.style.fontWeight = '500';
            
            var qtyInput = document.createElement('input'); 
            qtyInput.name = 'qty';
            qtyInput.type = 'number';
            qtyInput.min = '0';
            qtyInput.value = '0';
            qtyInput.setAttribute('aria-label','Cantidad inicial');
            qtyInput.style.width = '100%';
            qtyInput.style.padding = '10px';
            qtyInput.style.marginBottom = '16px';
            qtyInput.style.border = '2px solid #ddd';
            qtyInput.style.borderRadius = '6px';
            
            var priceLabel = document.createElement('label');
            priceLabel.textContent = 'Precio unitario ($)';
            priceLabel.style.display = 'block';
            priceLabel.style.marginBottom = '4px';
            priceLabel.style.fontWeight = '500';
            
            var priceInput = document.createElement('input'); 
            priceInput.name = 'price';
            priceInput.type = 'number';
            priceInput.step = '0.01';
            priceInput.min = '0';
            priceInput.placeholder = '0.00';
            priceInput.setAttribute('aria-label','Precio unitario');
            priceInput.style.width = '100%';
            priceInput.style.padding = '10px';
            priceInput.style.marginBottom = '16px';
            priceInput.style.border = '2px solid #ddd';
            priceInput.style.borderRadius = '6px';
            window.setupInputValidation(priceInput, function(v){ return !v || parseFloat(v) >= 0; }, 'Precio debe ser positivo');
            
            var activeLabel = document.createElement('label');
            activeLabel.style.display = 'flex';
            activeLabel.style.alignItems = 'center';
            activeLabel.style.gap = '8px';
            activeLabel.style.marginBottom = '16px';
            activeLabel.style.cursor = 'pointer';
            activeLabel.style.fontWeight = '500';
            
            var activeCheckbox = document.createElement('input'); 
            activeCheckbox.name = 'active';
            activeCheckbox.type = 'checkbox';
            activeCheckbox.checked = true;
            activeCheckbox.setAttribute('aria-label','Marcar como activo');
            activeCheckbox.style.cursor = 'pointer';
            
            activeLabel.appendChild(activeCheckbox);
            activeLabel.appendChild(document.createTextNode('✓ Producto activo'));
            
            var actions = document.createElement('div'); 
            actions.style.marginTop = '20px';
            actions.style.display = 'flex';
            actions.style.gap = '8px';
            
            var submitBtn = document.createElement('button');
            submitBtn.className = 'btn';
            submitBtn.type = 'submit';
            submitBtn.textContent = 'Guardar producto';
            submitBtn.setAttribute('aria-label','Guardar nuevo producto');
            
            var anotherBtn = document.createElement('button');
            anotherBtn.className = 'btn primary';
            anotherBtn.type = 'button';
            anotherBtn.textContent = '+ Guardar y agregar otro';
            anotherBtn.setAttribute('aria-label','Guardar y crear otro producto');
            anotherBtn.style.background = '#27ae60';
            
            var cancelBtn = document.createElement('button');
            cancelBtn.className = 'btn ghost';
            cancelBtn.type = 'button';
            cancelBtn.id = 'cancelAdd';
            cancelBtn.textContent = 'Cancelar';
            
            actions.appendChild(submitBtn);
            actions.appendChild(anotherBtn);
            actions.appendChild(cancelBtn);
            
            container.appendChild(nameLabel);
            container.appendChild(nameInput);
            container.appendChild(skuLabel);
            container.appendChild(skuInput);
            container.appendChild(qtyLabel);
            container.appendChild(qtyInput);
            container.appendChild(priceLabel);
            container.appendChild(priceInput);
            container.appendChild(activeLabel);
            container.appendChild(actions);
            form.appendChild(container);
            
            var saveProduct = function(clearForm){
                var p = { 
                    id: Date.now(), 
                    name: (nameInput.value||'').trim(), 
                    sku: (skuInput.value||'').trim(), 
                    qty: parseInt(qtyInput.value||0,10), 
                    price: priceInput.value? parseFloat(priceInput.value):null, 
                    active: !!activeCheckbox.checked 
                }; 
                if(!p.name || p.name.length < 3){
                    window.showToast('El nombre debe tener al menos 3 caracteres','error');
                    return false;
                }
                
                // Validar SKU único
                if(p.sku){
                    var list = window.getProducts();
                    var skuExists = list.some(function(product){
                        return product.sku.toLowerCase() === p.sku.toLowerCase();
                    });
                    if(skuExists){
                        window.showToast(' El SKU "' + p.sku + '" ya existe. Usa otro código único.','error');
                        skuInput.focus();
                        skuInput.style.borderColor = '#e74c3c';
                        setTimeout(function(){ skuInput.style.borderColor = ''; }, 2000);
                        return false;
                    }
                }
                
                var list = window.getProducts(); 
                list.push(p); 
                window.saveProducts(list); 
                window.showToast('✓ Producto agregado','success');
                if(clearForm){
                    nameInput.value = '';
                    skuInput.value = '';
                    qtyInput.value = '0';
                    priceInput.value = '';
                    activeCheckbox.checked = true;
                    nameInput.focus();
                } else {
                    var node = document.querySelector('.nav-item[data-view="productos"]'); 
                    if(node) node.click(); 
                    else renderProductsTable();
                }
                return true;
            };
            
            form.addEventListener('submit', function(e){ 
                e.preventDefault(); 
                window.setFormLoading(form, true);
                submitBtn.textContent = 'Guardando...';
                
                // Simular operación async (pequeño delay para UX)
                setTimeout(function(){
                    var success = saveProduct(false);
                    window.setFormLoading(form, false);
                    submitBtn.textContent = 'Guardar producto';
                }, 300);
            }); 
            
            anotherBtn.addEventListener('click', function(){
                window.setFormLoading(form, true);
                anotherBtn.textContent = 'Guardando...';
                
                setTimeout(function(){
                    saveProduct(true);
                    window.setFormLoading(form, false);
                    anotherBtn.textContent = '+ Guardar y agregar otro';
                }, 300);
            });
            
            viewRoot.appendChild(form); 
            var cancel = document.getElementById('cancelAdd'); 
            if(cancel) cancel.addEventListener('click', function(){ 
                var node = document.querySelector('.nav-item[data-view="productos"]'); 
                if(node) node.click(); 
                else renderProductsTable(); 
            });
            
            nameInput.focus();
        }

        // ============================================================
        // ADMIN: EDIT PRODUCT FORM
        // Formulario para editar un producto existente
        // ============================================================
        
        function showEditForm(id){
            var products = window.getProducts(); 
            var p = products.find(function(x){ return x.id===id }); 
            if(!p){ 
                window.showToast('Producto no encontrado','error'); 
                return; 
            } 
            
            viewRoot.innerHTML=''; 
            var form = document.createElement('form'); 
            form.className='product-form'; 
            form.innerHTML = '\n\t\t\t<label>Nombre</label><input name="name" required />\n\t\t\t<label>SKU</label><input name="sku" />\n\t\t\t<label>Cantidad</label><input name="qty" type="number" min="0" value="0" />\n\t\t\t<label>Precio</label><input name="price" type="number" step="0.01" />\n\t\t\t<label>Activo</label><input name="active" type="checkbox" />\n\t\t\t<div style="margin-top:8px"><button class="btn" type="submit">Actualizar</button> <button class="btn ghost" type="button" id="cancelEdit">Cancelar</button></div>';
            
            var originalSku = p.sku || '';
            
            setTimeout(function(){ 
                form.querySelector('[name="name"]').value = p.name; 
                form.querySelector('[name="sku"]').value = p.sku || ''; 
                form.querySelector('[name="qty"]').value = p.qty || 0; 
                form.querySelector('[name="price"]').value = p.price!=null? p.price : ''; 
                form.querySelector('[name="active"]').checked = !!p.active; 
            },0);
            
            form.addEventListener('submit', function(e){ 
                e.preventDefault();
                var submitBtn = form.querySelector('button[type="submit"]');
                window.setFormLoading(form, true);
                if(submitBtn) submitBtn.textContent = ' Actualizando...';
                
                setTimeout(function(){
                    var fd = new FormData(form);
                    var newSku = (fd.get('sku')||'').trim();
                    
                    // Validar SKU único (excepto el actual)
                    if(newSku && newSku.toLowerCase() !== originalSku.toLowerCase()){
                        var skuExists = products.some(function(product){
                            return product.id !== p.id && product.sku && product.sku.toLowerCase() === newSku.toLowerCase();
                        });
                        if(skuExists){
                            window.showToast(' El SKU "' + newSku + '" ya existe. Usa otro código único.','error');
                            form.querySelector('[name="sku"]').focus();
                            form.querySelector('[name="sku"]').style.borderColor = '#e74c3c';
                            setTimeout(function(){ form.querySelector('[name="sku"]').style.borderColor = ''; }, 2000);
                            window.setFormLoading(form, false);
                            if(submitBtn) submitBtn.textContent = 'Actualizar';
                            return;
                        }
                    }
                    
                    p.name = (fd.get('name')||'').trim(); 
                    p.sku = newSku;
                    p.qty = parseInt(fd.get('qty')||0,10); 
                    p.price = fd.get('price')? parseFloat(fd.get('price')):null; 
                    p.active = !!fd.get('active'); 
                    window.saveProducts(products); 
                    window.showToast('Producto actualizado','success');
                    window.setFormLoading(form, false);
                    var node = document.querySelector('.nav-item[data-view="productos"]'); 
                    if(node) node.click(); 
                    else renderProductsTable();
                }, 300);
            }); 
            
            viewRoot.appendChild(form); 
            var cancel = document.getElementById('cancelEdit'); 
            if(cancel) cancel.addEventListener('click', function(){ 
                var node = document.querySelector('.nav-item[data-view="productos"]'); 
                if(node) node.click(); 
                else renderProductsTable(); 
            }); 
        }

        // ============================================================
        // ADMIN: DELETE PRODUCT
        // Elimina un producto de la lista
        // ============================================================
        
        function removeProduct(id){ var list = window.getProducts(); list = list.filter(function(p){ return p.id!==id }); window.saveProducts(list); }

        // ============================================================
        // ADMIN: INVENTORY SUMMARY
        // Muestra resumen del inventario (totales, valores, etc)
        // ============================================================
        
        function renderInventoryView(){
            viewRoot.innerHTML = ''; 
            var title = document.createElement('h3'); 
            title.textContent = 'Resumen de inventario'; 
            viewRoot.appendChild(title);
        
            var products = window.getProducts() || [];
            var totalItems = products.length; 
            var totalUnits = products.reduce(function(sum,p){ return sum + (p.qty||0); }, 0); 
            var totalValue = products.reduce(function(sum,p){ return sum + ((p.price||0) * (p.qty||0)); }, 0); 
            
            var stats = document.createElement('div'); 
            stats.className='stats'; 
            stats.innerHTML = '<div>Total productos: <strong>'+totalItems+'</strong></div><div>Total unidades: <strong>'+totalUnits+'</strong></div><div>Valor total: <strong>$'+totalValue.toFixed(2)+'</strong></div>'; 
            viewRoot.appendChild(stats); 
            
            var table = document.createElement('table'); 
            table.className='products-table'; 
            table.innerHTML = '<thead><tr><th>Nombre</th><th>SKU</th><th>Cantidad</th><th>Precio</th><th>Acciones</th></tr></thead>'; 
            var tbody = document.createElement('tbody'); 
            
            products.forEach(function(p){ 
                var tr = document.createElement('tr'); 
                tr.innerHTML = '<td>'+window.escapeHtml(p.name)+'</td><td>'+window.escapeHtml(p.sku||'')+'</td><td>'+(p.qty||0)+'</td><td>'+(p.price!=null?('$'+p.price):'')+'</td>'; 
                var actions = document.createElement('td'); 
                
                var inc = document.createElement('button'); inc.type = 'button';
                inc.className='btn small'; 
                inc.textContent='+1'; 
                inc.addEventListener('click', function(){ 
                    p.qty = (p.qty||0)+1; 
                    var currentList = window.getProducts() || [];
                    var idx = currentList.findIndex(function(x){ return String(x.id) === String(p.id); });
                    if(idx !== -1) currentList[idx] = p;
                    window.saveProducts(currentList); 
                    renderInventoryView();
                });
                
                var dec = document.createElement('button'); dec.type = 'button';
                dec.className='btn small danger'; 
                dec.textContent='-1'; 
                dec.addEventListener('click', function(){ 
                    p.qty = Math.max(0,(p.qty||0)-1); 
                    var currentList = window.getProducts() || [];
                    var idx = currentList.findIndex(function(x){ return String(x.id) === String(p.id); });
                    if(idx !== -1) currentList[idx] = p;
                    window.saveProducts(currentList); 
                    renderInventoryView(); 
                }); 
                
                actions.appendChild(inc); 
                actions.appendChild(dec); 
                tr.appendChild(actions); 
                tbody.appendChild(tr); 
            }); 
            
            table.appendChild(tbody); 
            viewRoot.appendChild(table); 
        }

        // ============================================================
        // ADMIN: INACTIVE PRODUCTS
        // Muestra productos inactivos y opción para reactivarlos
        // ============================================================
        
        function renderInactiveProducts(){ viewRoot.innerHTML = ''; var products = window.getProducts().filter(function(p){ return !p.active }); var h = document.createElement('h3'); h.textContent = 'Artículos inactivos'; viewRoot.appendChild(h); if(!products.length){ viewRoot.appendChild(window.createEl('div','No hay artículos inactivos')); return; } var table = document.createElement('table'); table.className='products-table'; table.innerHTML = '<thead><tr><th>Nombre</th><th>SKU</th><th>Cantidad</th><th>Precio</th><th>Acciones</th></tr></thead>'; var tbody = document.createElement('tbody'); products.forEach(function(p){ var tr = document.createElement('tr'); tr.innerHTML = '<td>'+window.escapeHtml(p.name)+'</td><td>'+window.escapeHtml(p.sku||'')+'</td><td>'+(p.qty||0)+'</td><td>'+(p.price!=null?('$'+p.price):'')+'</td>'; var actions = document.createElement('td'); var reactBtn = document.createElement('button'); reactBtn.className='btn'; reactBtn.textContent='Reactivar'; reactBtn.addEventListener('click', function(){ p.active = true; window.saveProducts(window.getProducts().map(function(x){ return x.id===p.id? p:x })); window.showToast('Producto reactivado','success'); renderInactiveProducts(); }); actions.appendChild(reactBtn); tr.appendChild(actions); tbody.appendChild(tr); }); table.appendChild(tbody); viewRoot.appendChild(table); }

        // ============================================================
        // ADMIN: USER MANAGEMENT (Gestión de usuarios)
        // ============================================================
        // Gestión de usuarios del sistema
        
        function renderUsersManagement(){
            viewRoot.innerHTML = '';
            var h = document.createElement('h3'); h.textContent = 'Gestión de usuarios'; viewRoot.appendChild(h);
            var add = document.createElement('button'); add.className = 'btn'; add.type = 'button'; add.textContent = 'Crear usuario'; add.addEventListener('click', showCreateUserForm); viewRoot.appendChild(add);

            // Mostrar indicador de carga mientras intentamos obtener usuarios desde el API
            var loading = window.createEl('div', 'Cargando usuarios...');
            viewRoot.appendChild(loading);

            // Función auxiliar para renderizar la tabla desde una lista de usuarios
            function renderFromUsers(users){
                // Limpiar cualquier indicador previo
                var existingTable = viewRoot.querySelector('.users-table');
                if(existingTable) existingTable.remove();
                var existingMsg = viewRoot.querySelector('.muted-msg');
                if(existingMsg) existingMsg.remove();

                if(!Array.isArray(users) || users.length === 0){
                    var msg = window.createEl('div', 'No hay usuarios');
                    msg.className = 'muted-msg';
                    viewRoot.appendChild(msg);
                    return;
                }

                var table = document.createElement('table'); table.className = 'users-table'; table.innerHTML = '<thead><tr><th>Usuario</th><th>Rol</th><th>Acciones</th></tr></thead>';
                var tbody = document.createElement('tbody');

                users.forEach(function(u){
                    var tr = document.createElement('tr');
                    tr.innerHTML = '<td>'+window.escapeHtml(u.username)+'</td><td>'+window.escapeHtml(u.role||'usuario')+'</td>';
                    var actions = document.createElement('td');

                    var chgPwd = document.createElement('button');
                    chgPwd.className = 'btn small';
                    chgPwd.type = 'button';
                    chgPwd.textContent = 'Cambiar';
                    chgPwd.addEventListener('click', function(){ showChangeUserPasswordForm(u); });
                    actions.appendChild(chgPwd);

                    var del = document.createElement('button');
                    del.className = 'btn small danger';
                    del.type = 'button';
                    del.textContent = 'Eliminar';
                    del.addEventListener('click', function(){
                        window.showConfirm('Eliminar usuario '+u.username+'?', function(){
                            // Intentar eliminar en el servidor si la función existe
                            if(typeof window.deleteUser === 'function'){
                                window.deleteUser(u.id).then(function(resp){
                                    if(resp && resp.success){
                                        window.showToast('Usuario eliminado','success');
                                        // Actualizar cache local y re-render
                                        var updated = (window.getUsers() || []).filter(function(x){ return x.username !== u.username; });
                                        if(typeof window.saveUsers === 'function') window.saveUsers(updated);
                                        renderFromUsers(updated);
                                    } else {
                                        var msg = (resp && resp.error) ? resp.error : 'Error al eliminar usuario';
                                        window.showToast(msg, 'error');
                                    }
                                }).catch(function(err){
                                    console.error('deleteUser error:', err);
                                    window.showToast('Error al eliminar usuario', 'error');
                                });
                            } else {
                                var updated = (window.getUsers() || []).filter(function(x){ return x.username !== u.username; });
                                if(typeof window.saveUsers === 'function') window.saveUsers(updated);
                                renderFromUsers(updated);
                            }
                        });
                    });
                    actions.appendChild(del);

                    tr.appendChild(actions);
                    tbody.appendChild(tr);
                });

                table.appendChild(tbody);
                viewRoot.appendChild(table);
            }

            // Intentar obtener la lista desde el servidor y sincronizar la cache local
            if(typeof window._apiAsyncGetUsers === 'function'){
                window._apiAsyncGetUsers().then(function(serverUsers){
                    try { if(loading && loading.parentNode) loading.parentNode.removeChild(loading); } catch(e){}
                    if(Array.isArray(serverUsers) && serverUsers.length){
                        // Guardar/normalizar usuarios recibidos
                        if(typeof window.saveUsers === 'function'){
                            try { window.saveUsers(serverUsers); } catch(e){ console.warn('saveUsers failed', e); }
                        }
                        renderFromUsers(serverUsers);
                    } else {
                        // Si el servidor responde vacío, fallback a cache local
                        var cached = window.getUsers() || [];
                        renderFromUsers(cached);
                    }
                }).catch(function(err){
                    console.error('Error loading users from API:', err);
                    try { if(loading && loading.parentNode) loading.parentNode.removeChild(loading); } catch(e){}
                    window.showToast('No se pudo cargar usuarios: usando cache local', 'warn');
                    var cached = window.getUsers() || [];
                    renderFromUsers(cached);
                });
            } else {
                // No hay cliente API disponible: usar cache local
                try { if(loading && loading.parentNode) loading.parentNode.removeChild(loading); } catch(e){}
                var cached = window.getUsers() || [];
                renderFromUsers(cached);
            }
        }

        // ============================================================
        // ADMIN: CREATE USER FORM
        // Formulario para crear un nuevo usuario
        // ============================================================
        
        function showCreateUserForm(){
            viewRoot.innerHTML=''; 
            var form = document.createElement('form'); 
            // Mostrar solo roles permitidos desde el panel admin: vendedor y administrador
            // Construir el formulario con labels asociados e placeholders para accesibilidad
            form.innerHTML = '';
            var fHtml = '';
            fHtml += '<label for="create-username">Usuario</label>';
            fHtml += '<input id="create-username" name="username" required placeholder="nombre de usuario" title="nombre de usuario" />';
            fHtml += '<label for="create-password">Contraseña</label>';
            fHtml += '<input id="create-password" name="password" type="password" required placeholder="min 6 caracteres" title="contraseña" />';
            fHtml += '<label for="create-role">Rol</label>';
            fHtml += '<select id="create-role" name="role" title="Selecciona rol">';
            fHtml += '<option value="vendedor">Vendedor</option>';
            fHtml += '<option value="administrador">Administrador</option>';
            fHtml += '</select>';
            fHtml += '<div style="margin-top:8px"><button class="btn" type="submit">Crear</button> <button class="btn ghost" type="button" id="cancelUser">Cancelar</button></div>';
            form.innerHTML = fHtml;
            
            form.addEventListener('submit', function(e){ 
                e.preventDefault(); 
                var fd = new FormData(form); 
                var username = (fd.get('username')||'').trim(); 
                var pass = (fd.get('password')||'').trim(); 
                var roleSel = fd.get('role')||'usuario'; 
                
                if(!username || !pass){ 
                    window.showToast('Usuario y contraseña requeridos','error'); 
                    return; 
                }
                
                // Validar longitud mínima
                if(username.length < 3){
                    window.showToast('Usuario debe tener al menos 3 caracteres','error');
                    return;
                }
                if(pass.length < 6){
                    window.showToast('Contraseña debe tener al menos 6 caracteres','error');
                    return;
                }
                
                // Llamar a la API para crear usuario en la base de datos
                if(typeof window.createUser === 'function') {
                    window.createUser(username, pass, roleSel).then(function(result){
                        if(result && result.success) {
                            window.showToast(' Usuario creado en la base de datos','success');
                            renderUsersManagement();
                        } else {
                            var msg = result && result.error ? result.error : 'Error desconocido';
                            window.showToast(' Error: ' + msg, 'error');
                        }
                    }).catch(function(error){
                        window.showToast('Error de conexión: ' + (error.message || error), 'error');
                    });
                } else {
                    window.showToast('API no disponible','error');
                }
            }); 
            
            viewRoot.appendChild(form); 
            var cancel = document.getElementById('cancelUser'); 
            if(cancel) cancel.addEventListener('click', renderUsersManagement); 
        }

        // ============================================================
        // ADMIN: CHANGE USER PASSWORD
        // Formulario para cambiar la contraseña de otro usuario
        // ============================================================
        
        function showChangeUserPasswordForm(user){
            viewRoot.innerHTML = '';
            var h = document.createElement('h3');
            h.textContent = 'Cambiar contraseña: ' + window.escapeHtml(user.username);
            viewRoot.appendChild(h);
            
            var form = document.createElement('form');
            form.innerHTML = `
                <label>Nueva contraseña</label>
                <input type="password" name="new_password" required placeholder="Nueva contraseña" />
                <label>Confirmar contraseña</label>
                <input type="password" name="confirm_password" required placeholder="Confirmar contraseña" />
                <div style="margin-top:12px; display:flex; gap:8px;">
                    <button class="btn" type="submit">Cambiar</button>
                    <button class="btn ghost" type="button" id="cancelPwdChange">Cancelar</button>
                </div>
            `;
            
            form.addEventListener('submit', async function(e){
                e.preventDefault();
                var fd = new FormData(form);
                var newPwd = (fd.get('new_password') || '').trim();
                var confirmPwd = (fd.get('confirm_password') || '').trim();
                
                if(!newPwd || !confirmPwd){
                    window.showToast('Completa ambos campos', 'error');
                    return;
                }
                
                if(newPwd !== confirmPwd){
                    window.showToast('Las contraseñas no coinciden', 'error');
                    return;
                }
                
                if(newPwd.length < 4){
                    window.showToast('La contraseña debe tener al menos 4 caracteres', 'error');
                    return;
                }
                
                // Persistir en servidor (si la API está disponible). Fall back a local cache.
                var users = window.getUsers();
                var userIdx = users.findIndex(function(u){ return String(u.id) === String(user.id) || u.username === user.username; });
                if(userIdx === -1){
                    window.showToast('Usuario no encontrado', 'error');
                    return;
                }

                var userObj = Object.assign({}, users[userIdx]);
                userObj.password = newPwd; // send plaintext; server will hash

                if(typeof window._apiAsyncSaveUsers === 'function'){
                    try {
                        var resp = await window._apiAsyncSaveUsers(userObj);
                        if(resp && (resp.success || resp.message)){
                            // Update local cache with the new password (if desired)
                            users[userIdx] = userObj;
                            window.saveUsers(users);
                            window.showToast('Contraseña de ' + userObj.username + ' actualizada en la base de datos', 'success');
                            renderUsersManagement();
                        } else {
                            // If API returned structured error
                            var msg = (resp && resp.error) ? resp.error : 'Error al actualizar contraseña';
                            window.showToast(msg, 'error');
                        }
                    } catch(err){
                        console.error('Error updating user password via API:', err);
                        window.showToast('Error de conexión al actualizar contraseña, guardando localmente', 'warn');
                        users[userIdx] = userObj;
                        window.saveUsers(users);
                        renderUsersManagement();
                    }
                } else {
                    // API no disponible: actualizar solo en local cache
                    users[userIdx] = userObj;
                    window.saveUsers(users);
                    window.showToast('Contraseña actualizada en cache local', 'warn');
                    renderUsersManagement();
                }
            });
            
            viewRoot.appendChild(form);
            var cancelBtn = document.getElementById('cancelPwdChange');
            if(cancelBtn) cancelBtn.addEventListener('click', renderUsersManagement);
        }

        // ============================================================
        // ADMIN: SALES HISTORY
        // Muestra el historial de movimientos/ventas
        // ============================================================
        
        function renderHistoryView(){
            viewRoot.innerHTML = ''; 
            var h = document.createElement('h3'); 
            h.textContent = 'Historial de movimientos'; 
            viewRoot.appendChild(h); 
            var sales = window.getSales(); 
            if(!sales.length){ 
                viewRoot.appendChild(window.createEl('div','Sin movimientos')); 
                return; 
            } 
            var table = document.createElement('table'); 
            table.className='sales-table'; 
            table.innerHTML = '<thead><tr><th>Fecha</th><th>Producto</th><th>SKU</th><th>Cantidad</th><th>Precio unit.</th><th>Total</th><th>Usuario</th></tr></thead>'; 
            var tbody = document.createElement('tbody'); 
            sales.forEach(function(s){ 
                var tr = document.createElement('tr'); 
                var productName = s.productName || s.product_name || '';
                var sku = s.sku || '';
                var qty = s.qty || 0;
                var unitPrice = s.unitPrice || s.price || 0;
                var total = s.total || 0;
                var user = s.user || s.username || '';
                var date = new Date(s.date).toLocaleString();
                
                tr.innerHTML = '<td>'+window.escapeHtml(date)+'</td><td>'+window.escapeHtml(productName)+'</td><td>'+window.escapeHtml(sku)+'</td><td>'+qty+'</td><td>$'+(unitPrice).toFixed(2)+'</td><td>$'+(total).toFixed(2)+'</td><td>'+window.escapeHtml(user)+'</td>'; 
                tbody.appendChild(tr); 
            }); 
            table.appendChild(tbody); 
            viewRoot.appendChild(table); 
        }

        // ============================================================
        // ADMIN: REPORTS & EXPORT
        // Exportar datos a CSV (productos y ventas)
        // ============================================================
        
        function renderReportView(){ viewRoot.innerHTML = ''; var h = document.createElement('h3'); h.textContent = 'Reporte de inventario'; viewRoot.appendChild(h); var desc = document.createElement('div'); desc.className='muted'; desc.style.marginBottom='8px'; desc.textContent = 'Exportar los datos actuales de productos o ventas a CSV.'; viewRoot.appendChild(desc); var btnProducts = document.createElement('button'); btnProducts.className='btn'; btnProducts.textContent = 'Exportar productos (CSV)'; btnProducts.addEventListener('click', function(){ var products = window.getProducts();
        
        if(!products.length){ window.showToast('No hay productos para exportar','warn'); return; } var fields = ['id','name','sku','qty','price','active']; var csv = window.toCSV(products, fields, ['ID','Nombre','SKU','Cantidad','Precio','Activo']); 
        
        window.downloadCSV('productos_'+(new Date().toISOString().slice(0,10))+'.csv', csv); });
        
        var btnSales = document.createElement('button'); btnSales.className='btn'; btnSales.textContent = 'Exportar ventas (CSV)';
        
        btnSales.addEventListener('click', function(){ var sales = window.getSales(); if(!sales.length){ window.showToast('No hay ventas para exportar','warn'); return; } var fields = ['id','date','productName','sku','qty','unitPrice','total','user']; var data = sales.map(function(s){ return Object.assign({}, s, { date: new Date(s.date).toISOString() }); }); var csv = window.toCSV(data, fields, ['ID','Fecha','Producto','SKU','Cantidad','Precio unit.','Total','Usuario']); window.downloadCSV('ventas_'+(new Date().toISOString().slice(0,10))+'.csv', csv); }); 
        var tools = document.createElement('div'); 
        tools.className='tools'; 
        tools.appendChild(btnProducts); 
        tools.appendChild(btnSales); 
        viewRoot.appendChild(tools); 
        }

        // Exposición de funciones al window scope (DENTRO de initAdmin)
        window.renderInventoryView = renderInventoryView;
        window.renderProductsTable = renderProductsTable;
        window.renderInactiveProducts = renderInactiveProducts;
        window.renderUsersManagement = renderUsersManagement;
        window.renderReportView = renderReportView;
        window.renderHistoryView = renderHistoryView;
        window.showAddForm = showAddForm;

        var firstMenuItem = sidebar.querySelector('.nav-item');
        if(firstMenuItem) firstMenuItem.click();
    }

    window.initAdmin = initAdmin;
})();

// ============================================================
// HELPER: Create pagination controls
// ============================================================
window.createPaginationControls = function(options){
    var container = document.createElement('div');
    container.style.display = 'flex';
    container.style.gap = '8px';
    container.style.justifyContent = 'center';
    container.style.marginTop = '16px';
    container.style.alignItems = 'center';
    container.style.flexWrap = 'wrap';

    var currentPage = options.currentPage || 1;
    var totalPages = options.totalPages || 1;
    var onPageChange = options.onPageChange || function(){};

    // Previous button
    if(currentPage > 1){
        var prevBtn = document.createElement('button');
        prevBtn.className = 'btn small';
        prevBtn.type = 'button';
        prevBtn.textContent = '← Anterior';
        prevBtn.addEventListener('click', function(){
            onPageChange(currentPage - 1);
        });
        container.appendChild(prevBtn);
    }

    // Page info
    var info = document.createElement('span');
    info.style.margin = '0 12px';
    info.style.fontSize = '14px';
    info.style.color = '#666';
    info.textContent = 'Página ' + currentPage + ' de ' + totalPages;
    container.appendChild(info);

    // Next button
    if(currentPage < totalPages){
        var nextBtn = document.createElement('button');
        nextBtn.className = 'btn small';
        nextBtn.type = 'button';
        nextBtn.textContent = 'Siguiente →';
        nextBtn.addEventListener('click', function(){
            onPageChange(currentPage + 1);
        });
        container.appendChild(nextBtn);
    }

    return container;
};

/* ================================================================================
     Sección 3: Lógica y vistas para usuarios (vendedor)
     ================================================================================
     Define `window.initUser()` para inicializar la interfaz y las funciones del
     panel de vendedor. Usa las utilidades y el cache provistos en la Sección 1.
     
     ESTRUCTURA DE FUNCIONES EN initUser():
     - Session handlers (logout, change password)
     - Menu structure (menú jerárquico)
     - View renderer (renderView)
     - Product listing (renderProductsTable)
     - Sales table (renderSalesTable)
     - Add sale form (showAddSaleForm)
     - Edit sale form (showEditSaleForm)
     - Remove sale (removeSale)
 ================================================================================ */

(function(){
    function initUser(){
        var sidebar = window.$('#sidebar');
        var viewRoot = window.$('#viewRoot');
        var topTitle = window.$('#top-title');
        var roleLabel = window.$('#roleLabel');
        var logoutBtn = window.$('#logoutBtn');
        var changePasswordBtn = window.$('#changePasswordBtn');
        var role = localStorage.getItem('mini_pi_role');
        var user = localStorage.getItem('mini_pi_user') || 'Usuario';
        if(!role){ window.location.href = './index.php'; return; }
        
        // Mostrar perfil con estado de sincronización
        function updateUserProfile(){
            var lastSync = window._cache.lastSync.products ? new Date(window._cache.lastSync.products).toLocaleTimeString() : 'Nunca';
            roleLabel.textContent = user + ' · Vendedor · ' + lastSync;
            roleLabel.setAttribute('title', 'Último sync: ' + lastSync);
        }
        updateUserProfile();
        setInterval(updateUserProfile, 30000); // Actualizar cada 30s
        
        // Hamburger menu para mobile
        if(window.innerWidth <= 768 || true){ // Siempre agregar el botón
            var topActionsContainer = window.$('#logoutBtn') && window.$('#logoutBtn').parentElement;
            if(topActionsContainer){
                if(!document.querySelector('.menu-toggle')){
                    var menuToggle = document.createElement('button');
                    menuToggle.className = 'menu-toggle';
                    menuToggle.innerHTML = '☰';
                    menuToggle.setAttribute('aria-label','Alternar menú');
                    menuToggle.setAttribute('aria-expanded','false');
                    menuToggle.addEventListener('click', function(){
                        var isOpen = sidebar.classList.toggle('open');
                        try{ menuToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false'); }catch(e){}
                    });
                    topActionsContainer.insertBefore(menuToggle, topActionsContainer.firstChild);
                }
                
                // Cerrar menú al seleccionar un item
                document.addEventListener('click', function(e){
                    if(!e.target.closest('.sidebar') && !e.target.closest('.menu-toggle')){
                        sidebar.classList.remove('open');
                        var t = document.querySelector('.menu-toggle'); if(t) t.setAttribute('aria-expanded','false');
                    }
                });
            }
        }
        
        // Ocultar botón de cambiar contraseña (solo para admin)
        if(changePasswordBtn){
            changePasswordBtn.style.display = 'none';
        }
        
        if(logoutBtn){
            logoutBtn.addEventListener('click', function(){
                localStorage.removeItem('mini_pi_role');
                localStorage.removeItem('mini_pi_user');
                if(typeof window.logoutUser === 'function'){
                    window.logoutUser().finally(function(){ window.location.href = './index.php'; });
                } else {
                    window.location.href = './index.php';
                }
            });
        }

        // ========== FUNCIÓN CAMBIAR CONTRASEÑA ==========
        function showChangePasswordForm(){
            var modal = window.createEl('div', '');
            modal.id = 'changePasswordModal';
            modal.className = 'modal';
            modal.innerHTML = `
                <div class="modal-content">
                    <h3>Cambiar contraseña</h3>
                    <form id="changePasswordForm">
                        <label>Contraseña actual</label>
                        <input type="password" id="oldPassword" required placeholder="Contraseña actual" />
                        <label>Nueva contraseña</label>
                        <input type="password" id="newPassword" required placeholder="Nueva contraseña" />
                        <label>Confirmar nueva contraseña</label>
                        <input type="password" id="confirmPassword" required placeholder="Confirmar contraseña" />
                        <div style="margin-top:16px; display:flex; gap:8px">
                            <button type="submit" class="btn">Cambiar</button>
                            <button type="button" class="btn ghost" id="cancelChangePassword">Cancelar</button>
                        </div>
                    </form>
                </div>
            `;
            document.body.appendChild(modal);
            
            var form = window.$('#changePasswordForm');
            var oldPwd = window.$('#oldPassword');
            var newPwd = window.$('#newPassword');
            var confirmPwd = window.$('#confirmPassword');
            var cancelBtn = window.$('#cancelChangePassword');
            
            form.addEventListener('submit', async function(e){
                e.preventDefault();
                
                if(!oldPwd.value || !newPwd.value || !confirmPwd.value){
                    window.showToast('Completa todos los campos', 'error');
                    return;
                }
                
                if(newPwd.value !== confirmPwd.value){
                    window.showToast('Las contraseñas no coinciden', 'error');
                    return;
                }
                
                if(newPwd.value.length < 4){
                    window.showToast('La contraseña debe tener al menos 4 caracteres', 'error');
                    return;
                }
                
                try {
                    var result = await window.changePassword(oldPwd.value, newPwd.value);
                    if(result.success){
                        window.showToast('Contraseña actualizada correctamente', 'success');
                        modal.remove();
                    } else {
                        window.showToast(result.error || 'Error al cambiar contraseña', 'error');
                    }
                } catch(err){
                    window.showToast('Error: ' + (err.message || 'Error desconocido'), 'error');
                    console.error('Change password error:', err);
                }
            });
            
            cancelBtn.addEventListener('click', function(){
                modal.remove();
            });
            
            modal.addEventListener('click', function(e){
                if(e.target === modal) modal.remove();
            });
        }

        // ========== MENÚ JERÁRQUICO PARA VENDEDOR ==========
        var menus = [
            {category: null, id:'dash', label:'Dashboard', icon:'📊'},
            {category: 'Inventario', id:'inventario', label:'Resumen de stock', icon:'📦'},
            {category: 'Inventario', id:'productos', label:'Ver productos', icon:'🛍️'},
            {category: 'Ventas', id:'agregar', label:'Registrar venta', icon:'💳'},
            {category: 'Ventas', id:'editar', label:'Historial de ventas', icon:'📋'}
        ];

        sidebar.innerHTML = ''; 
        var ul = document.createElement('ul'); 
        ul.className='nav-list nav-hierarchical';
        // Accessibility: contain menuitem children inside a menu
        try { ul.setAttribute('role','menu'); ul.setAttribute('aria-label','Menú principal'); } catch(e){}
        var currentCategory = null;
        var categoryGroup = null;
        
        menus.forEach(function(item){ 
            if(item.category && item.category !== currentCategory){
                currentCategory = item.category;
                var catHeader = document.createElement('li');
                catHeader.className = 'nav-category';
                catHeader.textContent = currentCategory;
                ul.appendChild(catHeader);
                categoryGroup = document.createElement('ul');
                categoryGroup.className = 'nav-sublist';
                categoryGroup.setAttribute('role','group');
                categoryGroup.setAttribute('aria-label', currentCategory);
                ul.appendChild(categoryGroup);
            }
            
            var li = document.createElement('li'); 
            li.className='nav-item'; 
            li.dataset.view = item.id;
            li.setAttribute('role','menuitem');
            li.setAttribute('tabindex','0');
            li.style.display = 'flex';
            li.style.alignItems = 'center';
            li.style.gap = '8px';
            li.style.padding = item.category ? '8px 12px' : '10px 12px';
            var icon = document.createElement('span');
            icon.textContent = item.icon || '•';
            icon.style.fontSize = '16px';
            li.appendChild(icon);
            var label = document.createElement('span');
            label.textContent = item.label;
            li.appendChild(label);
            
            li.addEventListener('click', function(){ 
                document.querySelectorAll('.nav-item').forEach(function(n){n.classList.remove('active')}); 
                li.classList.add('active'); 
                renderView(item.id, item.label);
                // Update URL without adding a history entry so back-button history stays clean
                try{
                    if(window.history && typeof window.history.replaceState === 'function'){
                        var cleanUrl = window.location.pathname;
                        // prefer a hash-free query param to show current view but avoid stacking history entries
                        var sep = cleanUrl.indexOf('?') === -1 ? '?' : '&';
                        var nextUrl = cleanUrl + sep + 'view=' + encodeURIComponent(item.id);
                        window.history.replaceState({view: item.id}, item.label || '', nextUrl);
                    }
                }catch(e){ /* ignore history errors */ }
                // close sidebar on mobile after selecting a view
                try { if(window.innerWidth <= 768){ sidebar.classList.remove('open'); var t = document.querySelector('.menu-toggle'); if(t) t.setAttribute('aria-expanded','false'); } } catch(e){}
            });
            li.addEventListener('keydown', function(e){
                if(e.key === 'Enter' || e.key === ' '){
                    e.preventDefault();
                    li.click();
                }
            });
            
            if(categoryGroup){
                categoryGroup.appendChild(li);
            } else {
                ul.appendChild(li);
            }
        }); 
        
        sidebar.appendChild(ul);
        try { var tb = document.querySelector('.menu-toggle'); if(tb) tb.setAttribute('aria-controls', ul.id); } catch(e){}
        var first = sidebar.querySelector('.nav-item'); 
        // Only auto-select the first menu item on initial load (avoid hijacking user's current view)
        try{
            var hasActive = sidebar.querySelector('.nav-item.active');
            var params = new URLSearchParams(window.location.search || '');
            var desiredView = params.get('view');
            if(!window._menuInitialized && !hasActive){
                var toClick = desiredView ? sidebar.querySelector('.nav-item[data-view="' + desiredView + '"]') : null;
                if(!toClick) toClick = first;
                if(toClick) toClick.click();
                window._menuInitialized = true;
            }
        }catch(e){ if(first) first.click(); }

        function renderView(viewId,label){ if(topTitle) topTitle.textContent = label; viewRoot.innerHTML = ''; var h = document.createElement('h3'); h.textContent = label; viewRoot.appendChild(h);
            if(viewId === 'dash'){
                if(window.renderDashboardMetrics) window.renderDashboardMetrics(); else viewRoot.appendChild(window.createEl('div','Panel (métricas no disponibles)'));
            } else if(viewId === 'inventario'){
                if(typeof renderInventoryView === 'function'){
                    try { renderInventoryView(); } catch(e){ console.error('[renderView] error in local renderInventoryView', e); }
                } else if(window.renderInventoryView){
                    try { window.renderInventoryView(); } catch(e){ console.error('[renderView] error in window.renderInventoryView', e); }
                } else {
                    // Fallback: mostrar tabla de productos (resumen básico)
                    try { renderProductsTable(); } catch(e){ console.error('[renderView] renderInventoryView and fallback not available'); }
                }
            } else if(viewId === 'productos'){
                // Recargar productos desde API antes de renderizar
                if(window.reloadProducts) {
                    window.reloadProducts().then(function(){ renderProductsTable(); }).catch(function(err){ 
                        console.error('[renderView] Error reloading products:', err);
                        renderProductsTable(); // Fallback a localStorage
                    });
                } else {
                    renderProductsTable();
                }
            } else if(viewId === 'agregar'){
                showAddSaleForm();
            } else if(viewId === 'editar'){
                renderSalesTable();
            } else { viewRoot.appendChild(window.createEl('div','Vista: '+viewId)); }
        }

        // ========== VISTAS Y FUNCIONES USUARIO ==========

        function renderInventoryView(){
            viewRoot.innerHTML = ''; 
            var title = document.createElement('h3'); 
            title.textContent = 'Resumen de inventario'; 
            viewRoot.appendChild(title);
        
            var products = window.getProducts() || [];
            var totalItems = products.length; 
            var totalUnits = products.reduce(function(sum,p){ return sum + (p.qty||0); }, 0); 
            var totalValue = products.reduce(function(sum,p){ return sum + ((p.price||0) * (p.qty||0)); }, 0); 
            
            var stats = document.createElement('div'); 
            stats.className='stats'; 
            stats.innerHTML = '<div>Total productos: <strong>'+totalItems+'</strong></div><div>Total unidades: <strong>'+totalUnits+'</strong></div><div>Valor total: <strong>$'+totalValue.toFixed(2)+'</strong></div>'; 
            viewRoot.appendChild(stats); 
            
            var table = document.createElement('table'); 
            table.className='products-table'; 
            table.innerHTML = '<thead><tr><th>Nombre</th><th>SKU</th><th>Cantidad</th><th>Precio</th></tr></thead>'; 
            var tbody = document.createElement('tbody'); 
            
            products.forEach(function(p){ 
                var tr = document.createElement('tr'); 
                tr.innerHTML = '<td>'+window.escapeHtml(p.name)+'</td><td>'+window.escapeHtml(p.sku||'')+'</td><td>'+(p.qty||0)+'</td><td>'+(p.price!=null?('$'+p.price):'')+'</td>'; 
                tbody.appendChild(tr); 
            }); 
            
            table.appendChild(tbody); 
            viewRoot.appendChild(table); 
        }

        function renderProductsTable(){ 
            viewRoot.innerHTML=''; 
            var wrap = document.createElement('div'); 
            wrap.className='products-wrap'; 
            var tools = document.createElement('div'); 
            tools.className='tools'; 
            var search = document.createElement('input'); 
            search.placeholder='Buscar por nombre o SKU'; 
            search.className='search'; 
            tools.appendChild(search); 
            wrap.appendChild(tools); 
            
            var table = document.createElement('table'); 
            table.className='products-table'; 
            table.innerHTML = '<thead><tr><th>Nombre</th><th>SKU</th><th>Cantidad</th><th>Precio</th></tr></thead>'; 
            var tbody = document.createElement('tbody'); 
            table.appendChild(tbody); 
            
            var perPage = 10;
            var currentPage = 1;
            var allProducts = window.getProducts();
            var paginationContainer = document.createElement('div');
            
            function refresh(filter){ 
                var products = allProducts.slice();
                if(filter){ 
                    filter = filter.toLowerCase(); 
                    products = products.filter(function(p){ 
                        return p.name.toLowerCase().includes(filter) || (p.sku||'').toLowerCase().includes(filter) 
                    }); 
                } 
                
                var totalPages = Math.ceil(products.length / perPage) || 1;
                var start = (currentPage - 1) * perPage;
                var end = start + perPage;
                var pageProducts = products.slice(start, end);
                
                tbody.innerHTML=''; 
                if(pageProducts.length === 0){
                    var tr = document.createElement('tr');
                    tr.innerHTML = '<td colspan="4" style="text-align:center;color:#999;padding:20px">No se encontraron productos</td>';
                    tbody.appendChild(tr);
                } else {
                    pageProducts.forEach(function(p){ 
                        var tr = document.createElement('tr'); 
                        tr.innerHTML = '<td>'+window.escapeHtml(p.name)+'</td><td>'+window.escapeHtml(p.sku||'')+'</td><td>'+(p.qty||0)+'</td><td>'+(p.price!=null?('$'+p.price):'')+'</td>'; 
                        tbody.appendChild(tr); 
                    }); 
                }
                
                // Update pagination controls
                paginationContainer.innerHTML = '';
                if(totalPages > 1){
                    var pagination = window.createPaginationControls({
                        currentPage: currentPage,
                        totalPages: totalPages,
                        onPageChange: function(page){
                            currentPage = page;
                            refresh(search.value);
                        }
                    });
                    paginationContainer.appendChild(pagination);
                }
            } 
            
            search.addEventListener('input', function(){ 
                currentPage = 1;
                refresh(search.value); 
            }); 
            refresh(''); 
            wrap.appendChild(table); 
            wrap.appendChild(paginationContainer);
            viewRoot.appendChild(wrap); 
        }

        function renderSalesTable(){ 
            viewRoot.innerHTML = ''; 
            var wrap = document.createElement('div'); 
            wrap.className='sales-wrap';
            var tools = document.createElement('div'); 
            tools.className='tools'; 
            tools.style.display = 'flex'; 
            tools.style.gap = '12px'; 
            tools.style.flexWrap = 'wrap'; 
            tools.style.alignItems = 'center'; 
            tools.style.marginBottom = '12px';
            
            var addBtn = document.createElement('button'); 
            addBtn.className='btn'; 
            addBtn.textContent='+ Registrar venta'; 
            addBtn.setAttribute('aria-label','Registrar nueva venta');
            addBtn.style.whiteSpace = 'nowrap';
            addBtn.addEventListener('click', function(){ var node = document.querySelector('.nav-item[data-view="agregar"]'); if(node) node.click(); else showAddSaleForm(); });
            
            var search = document.createElement('input'); 
            search.placeholder=' Buscar por producto o usuario'; 
            search.className='search';
            search.setAttribute('aria-label','Buscar ventas');
            search.style.minWidth = '250px';
            // Keyboard shortcut: Ctrl+K para buscar
            if(!window._searchShortcutAdded){
                window.addEventListener('keydown', window._globalSearchShortcut || function(){});
                window._searchShortcutAdded = true;
            }
            
            var filterToday = document.createElement('button');
            filterToday.className = 'btn ghost small';
            filterToday.textContent = ' Hoy';
            filterToday.setAttribute('aria-label','Filtrar ventas de hoy');
            
            tools.appendChild(addBtn); 
            tools.appendChild(search); 
            tools.appendChild(filterToday);
            wrap.appendChild(tools);
            
            var table = document.createElement('table'); 
            table.className='sales-table'; 
            table.setAttribute('role','table');
            // Construir encabezado condicional: mostrar columna 'Acciones' solo para administradores
            var theadHtml = '<thead><tr><th role="columnheader" aria-sort="none">Fecha</th><th role="columnheader" aria-sort="none">Producto</th><th role="columnheader">SKU</th><th role="columnheader" aria-sort="none">Cantidad</th><th role="columnheader" aria-sort="none">Precio unit.</th><th role="columnheader" aria-sort="none">Total</th><th role="columnheader">Usuario</th>';
            if(role === 'administrador') theadHtml += '<th role="columnheader">Acciones</th>';
            theadHtml += '</tr></thead>';
            table.innerHTML = theadHtml;
            var tbody = document.createElement('tbody'); 
            table.appendChild(tbody);
            
            var allSales = window.getSales();
            var sortKey = null;
            var sortAsc = true;
            var perPage = 15;
            var currentPage = 1;
            var paginationContainer = document.createElement('div');
            
            function refresh(searchTerm, todayOnly){ 
                var sales = allSales.slice();
                
                if(searchTerm){
                    searchTerm = window.sanitizeSearch(searchTerm);
                    sales = sales.filter(function(s){
                        var productName = (s.productName || '').toLowerCase();
                        var sku = (s.sku || '').toLowerCase();
                        var saleUser = (s.user || '').toLowerCase();
                        return productName.includes(searchTerm) || sku.includes(searchTerm) || saleUser.includes(searchTerm);
                    });
                }
                
                if(todayOnly){
                    var today = new Date();
                    today.setHours(0,0,0,0);
                    var tomorrow = new Date(today);
                    tomorrow.setDate(tomorrow.getDate()+1);
                    sales = sales.filter(function(s){
                        var saleDate = new Date(s.date);
                        return saleDate >= today && saleDate < tomorrow;
                    });
                }
                
                if(sortKey){
                    sales.sort(function(a, b){
                        var aVal = a[sortKey];
                        var bVal = b[sortKey];
                        if(typeof aVal === 'string') aVal = aVal.toLowerCase();
                        if(typeof bVal === 'string') bVal = bVal.toLowerCase();
                        if(aVal < bVal) return sortAsc ? -1 : 1;
                        if(aVal > bVal) return sortAsc ? 1 : -1;
                        return 0;
                    });
                }
                
                var totalPages = Math.ceil(sales.length / perPage) || 1;
                if(currentPage > totalPages) currentPage = totalPages;
                var start = (currentPage - 1) * perPage;
                var end = start + perPage;
                var pageSales = sales.slice(start, end);
                
                tbody.innerHTML=''; 
                if(sales.length === 0){
                    var tr = document.createElement('tr');
                    tr.innerHTML = '<td colspan="8" style="text-align:center;color:#999;padding:20px">Sin ventas registradas</td>';
                    tbody.appendChild(tr);
                } else {
                    pageSales.forEach(function(s){ 
                        var tr = document.createElement('tr');
                        tr.setAttribute('role','row');
                        var dateStr = new Date(s.date).toLocaleString();
                        var productName = (s.productName !== undefined ? s.productName : (s.product_name || ''));
                        var sku = s.sku || '';
                        var qty = s.qty || 0;
                        var unitPrice = (s.unitPrice !== undefined ? s.unitPrice : (s.price || 0));
                        var total = s.total || 0;
                        var user = s.user || s.username || '';
                        
                        tr.innerHTML = '<td role="cell">'+window.escapeHtml(dateStr)+'</td>' +
                                      '<td role="cell">'+window.escapeHtml(productName)+'</td>' +
                                      '<td role="cell">'+window.escapeHtml(sku)+'</td>' +
                                      '<td role="cell" style="text-align:center">'+qty+'</td>' +
                                      '<td role="cell" style="text-align:right">$'+(parseFloat(unitPrice).toFixed(2))+'</td>' +
                                      '<td role="cell" style="text-align:right;font-weight:600">$'+(parseFloat(total).toFixed(2))+'</td>' +
                                      '<td role="cell">'+window.escapeHtml(user)+'</td>'; 
                        var actions = document.createElement('td');
                        actions.setAttribute('role','cell');
                        actions.style.whiteSpace = 'nowrap';
                        // Solo administradores pueden editar/anular ventas
                        if(role === 'administrador'){
                            var edit = document.createElement('button'); 
                            edit.className='btn small'; 
                            edit.textContent=' Editar'; 
                            edit.setAttribute('aria-label','Editar venta');
                            edit.addEventListener('click', function(){ showEditSaleForm(s.id); }); 
                            var del = document.createElement('button'); 
                            del.className='btn small danger'; 
                            del.textContent=' Anular'; 
                            del.setAttribute('aria-label','Anular venta');
                            del.addEventListener('click', function(){ 
                                var productDisplay = (s.productName !== undefined ? s.productName : (s.product_name || 'esta venta'));
                                window.showConfirm('¿Anular venta de "'+productDisplay+'"?', function(){ 
                                    removeSale(s.id); 
                                    allSales = window.getSales();
                                    refresh(search.value, filterToday.classList.contains('active')); 
                                }); 
                            }); 
                            actions.appendChild(edit); 
                            actions.appendChild(del); 
                        } else {
                            // Vendedores no tienen acciones; dejar celda vacía
                            actions.textContent = '';
                        }
                        tr.appendChild(actions); 
                        tbody.appendChild(tr); 
                    });
                }
                
                paginationContainer.innerHTML = '';
                if(totalPages > 1){
                    var pagination = window.createPaginationControls({
                        currentPage: currentPage,
                        totalPages: totalPages,
                        onPageChange: function(page){
                            currentPage = page;
                            refresh(search.value, filterToday.classList.contains('active'));
                        }
                    });
                    paginationContainer.appendChild(pagination);
                }
            }
            
            var headers = table.querySelectorAll('thead th');
            headers.forEach(function(th, idx){
                if([0,1,3,4,5].includes(idx)){
                    th.style.cursor = 'pointer';
                    th.style.userSelect = 'none';
                    var keys = ['date','productName','qty','unitPrice','total'];
                    var key = keys[[0,1,3,4,5].indexOf(idx)];
                    th.addEventListener('click', function(){
                        if(sortKey === key){
                            sortAsc = !sortAsc;
                        } else {
                            sortKey = key;
                            sortAsc = true;
                        }
                        th.setAttribute('aria-sort', sortAsc ? 'ascending' : 'descending');
                        currentPage = 1;
                        refresh(search.value, filterToday.classList.contains('active'));
                    });
                }
            });
            
            // Debounce búsqueda
            search.addEventListener('input', window.debounce(function(){ 
                currentPage = 1;
                var sanitized = window.sanitizeSearch(search.value);
                refresh(sanitized, filterToday.classList.contains('active')); 
            }, 300));
            
            filterToday.addEventListener('click', function(){
                filterToday.classList.toggle('active');
                if(filterToday.classList.contains('active')){
                    filterToday.style.background = '#f39c12';
                    filterToday.style.color = '#fff';
                } else {
                    filterToday.style.background = '';
                    filterToday.style.color = '';
                }
                currentPage = 1;
                refresh(search.value, filterToday.classList.contains('active'));
            });
            
            refresh('', false); 
            wrap.appendChild(table); 
            wrap.appendChild(paginationContainer);
            viewRoot.appendChild(wrap);
        }

        function showAddSaleForm(){ viewRoot.innerHTML='';
        
        var form = document.createElement('form');
        
        form.className='sale-form';
        
        var products = window.getProducts();
         
        var sel = document.createElement('select'); sel.name = 'product'; sel.title = 'Selecciona un producto para registrar la venta'; sel.setAttribute('aria-label','Producto a vender'); sel.id = 'sale-product'; if(products.length === 0){ var opt = document.createElement('option'); opt.value=''; opt.textContent='(sin productos)'; sel.appendChild(opt); } products.forEach(function(p){ var opt = document.createElement('option'); opt.value = p.id||p.sku; opt.textContent = p.name + ' (' + (p.sku||'') + ')'; opt.dataset.stock = p.qty || 0; opt.dataset.price = p.price!=null? p.price : ''; sel.appendChild(opt); }); var qtyInput = document.createElement('input'); qtyInput.name='qty'; qtyInput.type='number'; qtyInput.min='1'; qtyInput.value='1'; qtyInput.required = true; qtyInput.id = 'sale-qty'; qtyInput.setAttribute('placeholder','Cantidad a vender'); qtyInput.title = 'Cantidad'; qtyInput.setAttribute('aria-label','Cantidad'); var priceInput = document.createElement('input'); priceInput.name='unitPrice'; priceInput.type='number'; priceInput.step='0.01'; priceInput.id = 'sale-unitPrice'; priceInput.setAttribute('placeholder','Precio unitario'); priceInput.title = 'Precio unitario'; priceInput.setAttribute('aria-label','Precio unitario'); var userInput = document.createElement('input'); userInput.name='user'; userInput.value = user; userInput.id = 'sale-user'; userInput.setAttribute('placeholder','Vendedor'); userInput.title = 'Usuario (vendedor)'; userInput.setAttribute('aria-label','Usuario (vendedor)'); var stockHint = document.createElement('div'); stockHint.className='muted'; stockHint.style.marginTop='6px'; var submitBtn = document.createElement('button'); submitBtn.className='btn'; submitBtn.type='submit'; submitBtn.textContent='Registrar venta'; var cancelBtn = document.createElement('button'); cancelBtn.className='btn ghost'; cancelBtn.type='button'; cancelBtn.id='cancelSale'; cancelBtn.textContent='Cancelar'; var wrapper = document.createElement('div'); var labelProd = window.createEl('label','Producto'); labelProd.htmlFor = sel.id; wrapper.appendChild(labelProd); wrapper.appendChild(sel); var labelQty = window.createEl('label','Cantidad'); labelQty.htmlFor = qtyInput.id; wrapper.appendChild(labelQty); wrapper.appendChild(qtyInput); var labelPrice = window.createEl('label','Precio unitario'); labelPrice.htmlFor = priceInput.id; wrapper.appendChild(labelPrice); wrapper.appendChild(priceInput); var labelUser = window.createEl('label','Usuario (vendedor)'); labelUser.htmlFor = userInput.id; wrapper.appendChild(labelUser); wrapper.appendChild(userInput); wrapper.appendChild(stockHint); var actions = document.createElement('div'); actions.style.marginTop='8px'; actions.appendChild(submitBtn); actions.appendChild(cancelBtn); wrapper.appendChild(actions); form.appendChild(wrapper);

        function updateAddFormHints(){ var opt = sel.options[sel.selectedIndex]; var available = opt && opt.dataset ? parseInt(opt.dataset.stock||0,10) : 0; var defaultPrice = opt && opt.dataset ? opt.dataset.price : ''; stockHint.textContent = 'Stock disponible: ' + available; if(defaultPrice !== '') priceInput.value = defaultPrice; var reqQty = parseInt(qtyInput.value||0,10); if(available < reqQty){ stockHint.style.color = '#e74c3c'; submitBtn.disabled = true; } else { stockHint.style.color = ''; submitBtn.disabled = false; } }
        sel.addEventListener('change', updateAddFormHints); qtyInput.addEventListener('input', updateAddFormHints); updateAddFormHints(); form.addEventListener('submit', async function(e){
            e.preventDefault();
            var productRef = sel.value;
            var qty = parseInt(qtyInput.value||0,10);
            var unitPrice = priceInput.value? parseFloat(priceInput.value): null;
            var saleUser = (userInput.value||user||'').trim();
            var prod = products.find(function(p){ return String(p.id)===String(productRef) || p.sku===productRef });
            if(prod && (prod.qty || 0) < qty){ window.showToast('Stock insuficiente. Solo '+(prod.qty||0)+' disponibles','error'); return; }

            var sale = { id: Date.now(), date: Date.now(), productId: prod? prod.id:null, productName: prod? prod.name:(productRef||''), sku: prod? prod.sku:productRef, qty: qty, unitPrice: unitPrice, total: unitPrice!=null? (unitPrice*qty): null, user: saleUser };

            // optimistic local save + UI update
            var list = window.getSales();
            list.push(sale);
            window.saveSales(list);
            if(prod){ window.adjustProductStockForSale(prod.id, -qty); }

            // Attempt to persist to API if available
            var savedToServer = false;
            try {
                if(typeof window._apiAsyncSaveSales === 'function'){
                    // show saving state
                    if(submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Guardando...'; }
                    var resp = await window._apiAsyncSaveSales(sale);
                    // Accept several possible response shapes
                    var newId = null;
                    var isSuccess = false;
                    
                    if(resp){
                        // Check if response indicates success
                        if(resp.success === true || resp.success === 'true'){ 
                            isSuccess = true; 
                        } else if(resp.id || (resp.sale && resp.sale.id)) { 
                            isSuccess = true; 
                        } else if(resp.error || resp.message === 'error') {
                            isSuccess = false;
                        }
                        
                        if(isSuccess){
                            if(resp.id) newId = resp.id;
                            else if(resp.sale && resp.sale.id) newId = resp.sale.id;
                        }
                    }
                    
                    // If server returned an id, update local saved sale id to server id
                    if(newId){
                        var oldId = sale.id;
                        sale.id = newId;
                        // replace temp id in local list
                        var idx = list.findIndex(function(x){ return String(x.id) === String(oldId); });
                        if(idx === -1){ // try to find by timestamp
                            idx = list.findIndex(function(x){ return x.date === sale.date && x.sku === sale.sku && x.qty === sale.qty; });
                        }
                        if(idx !== -1){ list[idx] = sale; }
                        window.saveSales(list);
                    }
                    
                    savedToServer = isSuccess;
                    
                    if(!isSuccess && resp && resp.error){
                        console.warn('Server error saving sale:', resp.error);
                        window.showToast('  Servidor: ' + resp.error, 'warn');
                    }
                }
            } catch(apiErr){
                console.warn('API save sale failed, falling back to local cache', apiErr);
                window.showToast('Guardado localmente (sin conexión al servidor)', 'warn');
            } finally {
                if(submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Registrar venta'; }
            }

            if(savedToServer){ window.showToast('✓ Venta sincronizada al servidor', 'success'); }
            else { window.showToast('  Venta guardada localmente (revisar sincronización)', 'warn'); }

            if(window._navReplaceState) window._navReplaceState('editar','Historial de ventas');
            var node2 = document.querySelector('.nav-item[data-view="editar"]'); if(node2) node2.click(); else renderSalesTable();
        }); viewRoot.appendChild(form); var cancel = document.getElementById('cancelSale'); if(cancel) cancel.addEventListener('click', function(){ if(window._navReplaceState) window._navReplaceState('editar','Historial de ventas'); var node = document.querySelector('.nav-item[data-view="editar"]'); if(node) node.click(); else renderSalesTable(); }); }

        function showEditSaleForm(id){ 
            var sales = window.getSales(); 
            var s = sales.find(function(x){ return x.id===id }); 
            if(!s){ 
                window.showToast('Venta no encontrada','error'); 
                return; 
            } 
            
            var products = window.getProducts(); 
            viewRoot.innerHTML = ''; 
            
            var form = document.createElement('form'); 
            form.className='sale-form'; 
            
            var sel = document.createElement('select'); 
            sel.name='product'; 
            if(products.length === 0){ 
                var opt0 = document.createElement('option'); 
                opt0.value=''; 
                opt0.textContent='(sin productos)'; 
                sel.appendChild(opt0); 
            }
            
            products.forEach(function(p){ 
                var opt = document.createElement('option'); 
                opt.value = p.id||p.sku; 
                opt.textContent = p.name + ' (' + (p.sku||'') + ')'; 
                opt.dataset.stock = p.qty || 0; 
                opt.dataset.price = p.price!=null? p.price : ''; 
                if(String(p.id)===String(s.productId) || p.sku===s.sku) opt.selected = true; 
                sel.appendChild(opt); 
            }); 
            
            var qtyInput = document.createElement('input'); 
            qtyInput.name='qty'; 
            qtyInput.type='number'; 
            qtyInput.min='1'; 
            qtyInput.value = (s.qty||1); 
            qtyInput.required = true; 
            
            var priceInput = document.createElement('input'); 
            priceInput.name='unitPrice'; 
            priceInput.type='number'; 
            priceInput.step='0.01'; 
            priceInput.value = (s.unitPrice!=null? s.unitPrice : ''); 
            
            var userInput = document.createElement('input'); 
            userInput.name='user'; 
            userInput.value = (s.user||user||''); 
            
            var stockHint = document.createElement('div'); 
            stockHint.className='muted'; 
            stockHint.style.marginTop='6px'; 
            
            var submitBtn = document.createElement('button'); 
            submitBtn.className='btn'; 
            submitBtn.type='submit'; 
            submitBtn.textContent='Actualizar venta'; 
            
            var cancelBtn = document.createElement('button'); 
            cancelBtn.className='btn ghost'; 
            cancelBtn.type='button'; 
            cancelBtn.id='cancelSaleEdit'; 
            cancelBtn.textContent='Cancelar'; 
            
            var wrapper = document.createElement('div'); 
            wrapper.appendChild(window.createEl('label','Producto')); 
            wrapper.appendChild(sel); 
            wrapper.appendChild(window.createEl('label','Cantidad')); 
            wrapper.appendChild(qtyInput); 
            wrapper.appendChild(window.createEl('label','Precio unitario')); 
            wrapper.appendChild(priceInput); 
            wrapper.appendChild(window.createEl('label','Usuario (vendedor)')); 
            wrapper.appendChild(userInput); 
            wrapper.appendChild(stockHint); 
            
            var actions = document.createElement('div'); 
            actions.style.marginTop='8px'; 
            actions.appendChild(submitBtn); 
            actions.appendChild(cancelBtn); 
            wrapper.appendChild(actions); 
            form.appendChild(wrapper);

            function updateEditHints(){ 
                var opt = sel.options[sel.selectedIndex]; 
                var baseAvailable = opt && opt.dataset ? parseInt(opt.dataset.stock||0,10) : 0; 
                var available = baseAvailable; 
                var selectedVal = sel.value; 
                if(s.productId && String(s.productId) === String(selectedVal)) available = baseAvailable + (s.qty||0); 
                stockHint.textContent = 'Stock disponible: ' + available; 
                var reqQty = parseInt(qtyInput.value||0,10); 
                if(available < reqQty){ 
                    stockHint.style.color = '#e74c3c'; 
                    submitBtn.disabled = true; 
                } else { 
                    stockHint.style.color = ''; 
                    submitBtn.disabled = false; 
                } 
                var defaultPrice = opt && opt.dataset ? opt.dataset.price : ''; 
                if(defaultPrice !== '' && !priceInput.value) priceInput.value = defaultPrice; 
            }
            
            sel.addEventListener('change', updateEditHints); 
            qtyInput.addEventListener('input', updateEditHints); 
            updateEditHints(); 
            
            form.addEventListener('submit', function(e){ 
                e.preventDefault(); 
                var productRef = sel.value; 
                var newQty = parseInt(qtyInput.value||0,10); 
                var newUnit = priceInput.value? parseFloat(priceInput.value): null; 
                var newUser = (userInput.value||'').trim(); 
                var prod = products.find(function(p){ return String(p.id)===String(productRef) || p.sku===productRef }); 
                var baseAvailable = prod ? (prod.qty||0) : 0; 
                var available = baseAvailable; 
                // If editing same product, add back original quantity for stock check
                var oldProductId = s.productId || null;
                if(oldProductId && prod && String(oldProductId) === String(prod.id)) available = baseAvailable + (s.qty||0); 
                if(prod && newQty > available){ 
                    window.showToast('Stock insuficiente. Disponibles: '+available,'error'); 
                    return; 
                } 
                
                // Restore old product stock first (use actual product ID, not SKU)
                if(oldProductId){
                    var oldProd = products.find(function(p){ return String(p.id)===String(oldProductId) });
                    if(oldProd) window.adjustProductStockForSale(oldProd.id, +s.qty);
                }
                // Then adjust new product stock
                if(prod){ 
                    window.adjustProductStockForSale(prod.id, -newQty); 
                } 
                
                s.productId = prod? prod.id : null; 
                s.productName = prod? prod.name : (productRef||''); 
                s.sku = prod? prod.sku : productRef; 
                s.qty = newQty; 
                s.unitPrice = newUnit; 
                s.total = newUnit!=null? (newUnit*newQty): null; 
                s.user = newUser; 
                window.saveSales(sales); 
                window.showToast('Venta actualizada','success'); 
                
                var node = document.querySelector('.nav-item[data-view="editar"]'); 
                if(node) node.click(); 
                else renderSalesTable(); 
            }); 
            
            viewRoot.appendChild(form); 
            var cancel = document.getElementById('cancelSaleEdit'); 
            if(cancel) cancel.addEventListener('click', function(){ 
                var node = document.querySelector('.nav-item[data-view="editar"]'); 
                if(node) node.click(); 
                else renderSalesTable(); 
            }); 
        }

        function removeSale(id){ 
            var list = window.getSales(); 
            var s = list.find(function(x){ return x.id===id }); 
            if(!s) return; 
            // Restore product stock using actual product ID (not SKU)
            var products = window.getProducts();
            var oldProductId = s.productId || null;
            if(oldProductId){
                var oldProd = products.find(function(p){ return String(p.id)===String(oldProductId) });
                if(oldProd) window.adjustProductStockForSale(oldProd.id, +s.qty);
            }
            list = list.filter(function(x){ return x.id!==id }); 
            window.saveSales(list); 
        }
    }

    window.initUser = initUser;
})();

/*================================================================================
  AUTO-INIT: Detecta el rol y llama a initAdmin() o initUser() automáticamente
================================================================================*/
(function(){
    function boot(){
        // Solo ejecutar en la página del dashboard, no en login
        if(!document.body.classList.contains('dashboard-page')){
            console.log('[AUTO-INIT] No es página dashboard, saltando AUTO-INIT');
            return;
        }
        
        var role = localStorage.getItem('mini_pi_role');
        console.log('[AUTO-INIT] Role:', role);
        console.log('[AUTO-INIT] window.initAdmin existe:', !!window.initAdmin);
        console.log('[AUTO-INIT] window.initUser existe:', !!window.initUser);
        
        if(!role){
            console.warn('[AUTO-INIT] No hay rol en localStorage, redirigiendo a login');
            window.location.href = './index.php';
            return;
        }

        // Antes de inicializar vistas, intentar recargar datos desde la API
        var reloaders = [];
        // DISABLED: No recargar datos automáticamente al iniciar - preservar cambios locales
        // if(typeof window.reloadProducts === 'function') reloaders.push(window.reloadProducts());
        // if(typeof window.reloadUsers === 'function') reloaders.push(window.reloadUsers());
        // if(typeof window.reloadSales === 'function') reloaders.push(window.reloadSales());

        function doInit(){
            if(role === 'administrador'){
                if(window.initAdmin){
                    console.log('[AUTO-INIT] Llamando window.initAdmin()');
                    window.initAdmin();
                } else {
                    console.error('[AUTO-INIT] window.initAdmin no existe');
                }
            } else {
                if(window.initUser){
                    console.log('[AUTO-INIT] Llamando window.initUser()');
                    window.initUser();
                } else {
                    console.error('[AUTO-INIT] window.initUser no existe');
                }
            }
        }

        if(reloaders && reloaders.length > 0){
            Promise.allSettled(reloaders).then(function(){
                // Ignorar errores individuales, inicializar UI de todos modos
                doInit();
            }).catch(function(){ doInit(); });
        } else {
            doInit();
        }
    }
    
    if(document.readyState === 'loading'){
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();
