// dashboard-metrics.js
// Métricas en tiempo real con filtros de período y alertas de stock bajo
(function(){
    window.renderDashboardMetrics = async function(){
        var viewRoot = document.getElementById('viewRoot');
        if(!viewRoot) return;
        viewRoot.innerHTML = '';

        // Obtener datos async
        var products = [];
        var sales = [];
        try {
            if(window._apiAsyncGetProducts && typeof window._apiAsyncGetProducts === 'function'){
                products = await window._apiAsyncGetProducts();
            } else if(window.apiFetch){
                products = await window.apiFetch('/products.php');
            } else if(window.getProducts && typeof window.getProducts === 'function'){
                products = getProducts();
            }
        } catch(e){ 
            console.warn('[METRICS] Failed to load products async', e); 
            products = (window.getProducts && typeof window.getProducts === 'function') ? getProducts() : []; 
        }

        try {
            if(window._apiAsyncGetSales && typeof window._apiAsyncGetSales === 'function'){
                sales = await window._apiAsyncGetSales();
            } else if(window.apiFetch){
                sales = await window.apiFetch('/sales.php');
            } else if(window.getSales && typeof window.getSales === 'function'){
                sales = getSales();
            }
        } catch(e){ 
            console.warn('[METRICS] Failed to load sales async', e); 
            sales = (window.getSales && typeof window.getSales === 'function') ? getSales() : []; 
        }

        // Merge local (client-only) sales saved in localStorage/cache so metrics reflect offline/local actions
        try {
            if(window.getSales && typeof window.getSales === 'function'){
                var localSales = window.getSales() || [];
                if(Array.isArray(localSales) && localSales.length){
                    // Build index of remote sales by id (if present) for quick dedupe
                    var remoteById = {};
                    sales.forEach(function(rs){ if(rs && rs.id) remoteById[String(rs.id)] = true; });
                    // Add local-only sales (not present in remote) to the sales array
                    localSales.forEach(function(ls){
                        try{
                            if(ls && ls.id && !remoteById[String(ls.id)]){
                                sales.push(ls);
                            }
                        }catch(e2){ /* ignore malformed local sale */ }
                    });
                }
            }
        } catch(e){ /* ignore merge errors */ }

        // ========== FILTRO DE PERÍODO ==========
        var periodWrap = document.createElement('div');
        periodWrap.style.cssText = 'margin-bottom:20px; padding:12px; background:#f8f9fa; border-radius:6px; display:flex; gap:12px; align-items:center;';
        
        var label = document.createElement('label');
        label.textContent = 'Filtrar por: ';
        label.style.cssText = 'font-weight:bold; margin:0;';
        
        var sel = document.createElement('select');
        sel.title = 'Selecciona un período para filtrar las ventas';
        sel.setAttribute('aria-label','Filtrar ventas por período');
        sel.innerHTML = `
            <option value="1">Hoy</option>
            <option value="7">Últimos 7 días</option>
            <option value="30">Últimos 30 días</option>
            <option value="90">Últimos 90 días</option>
            <option value="all">Todos los tiempos</option>
        `;
        // Preserve previously selected period across re-renders and sessions
        var currentPeriod = localStorage.getItem('mini_pi_dashboard_period') || '7';
        // After adding options, set the select's value
        sel.value = currentPeriod;
        sel.style.cssText = 'padding:6px 10px; border:1px solid #ccc; border-radius:4px; cursor:pointer;';
        
        periodWrap.appendChild(label);
        periodWrap.appendChild(sel);
        viewRoot.appendChild(periodWrap);

        // Función para filtrar ventas por período
        function getFilteredSales(){
            var period = sel.value;
            if(period === 'all') return sales.slice();
            
            var days = parseInt(period, 10) || 7;
            var now = new Date();
            var since = new Date(now.getTime() - (days * 24 * 60 * 60 * 1000));
            
            return sales.filter(function(s){
                if(!s.date) return false;
                var saleDate = new Date(s.date);
                return saleDate >= since;
            });
        }

        sel.addEventListener('change', window.debounce(function(){
            // Save selection so subsequent renders keep the chosen period (persist across sessions)
            try { localStorage.setItem('mini_pi_dashboard_period', sel.value); } catch(e) { }
            // re-render dashboard (debounced)
            window.renderDashboardMetrics();
        }, 200));

        var filteredSales = getFilteredSales();

        // ========== CÁLCULOS DE MÉTRICAS ==========
        
        // Productos
        var totalProducts = products.length;
        var activeProducts = products.filter(function(p){ return p.active !== false; }).length;
        var inactiveProducts = totalProducts - activeProducts;
        
        // Stock
        var totalUnits = products.reduce(function(s,p){ return s + (p.qty||0); }, 0);
        var totalValue = products.reduce(function(s,p){ return s + ((p.price||0)*(p.qty||0)); }, 0);
        var avgPrice = totalProducts > 0 ? (products.reduce(function(s,p){ return s + (p.price||0); }, 0) / totalProducts) : 0;
        
        // Stock bajo (umbral: <= 5)
        var lowStockThreshold = 5;
        var lowStock = products.filter(function(p){ return (p.qty||0) <= lowStockThreshold && p.active !== false; });
        
        // Stock crítico (umbral: == 0)
        var criticalStock = products.filter(function(p){ return (p.qty||0) === 0 && p.active !== false; });
        
        // Ventas
        var totalSales = filteredSales.length;
        var totalRevenue = filteredSales.reduce(function(s,sv){ 
            return s + ((sv.total != null) ? sv.total : ((sv.price||0)*(sv.qty||0))); 
        }, 0);
        var avgOrderValue = totalSales > 0 ? (totalRevenue / totalSales) : 0;
        var totalUnitsVended = filteredSales.reduce(function(s,sv){ return s + (sv.qty||0); }, 0);
        
        // ========== TARJETAS DE MÉTRICAS ==========
        var metricsGrid = document.createElement('div');
        metricsGrid.style.cssText = 'display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:12px; margin-bottom:20px;';
        
        function mkCard(title, value, note, color){
            var card = document.createElement('div');
            card.style.cssText = `
                padding:16px; 
                background:#fff; 
                border:2px solid ${color || '#e0e0e0'}; 
                border-radius:8px; 
                box-shadow:0 2px 4px rgba(0,0,0,0.08);
                transition:transform 0.2s;
            `;
            card.onmouseover = function(){ this.style.transform = 'translateY(-2px)'; };
            card.onmouseout = function(){ this.style.transform = 'translateY(0)'; };
            
            var titleEl = document.createElement('div');
            titleEl.style.cssText = 'font-size:13px; color:#666; font-weight:600; margin-bottom:8px; text-transform:uppercase; letter-spacing:0.5px;';
            titleEl.textContent = title;
            
            var valueEl = document.createElement('div');
            valueEl.style.cssText = `font-size:28px; font-weight:bold; color:${color || '#333'}; margin-bottom:${note ? '8px' : '0'};`;
            valueEl.textContent = value;
            
            card.appendChild(titleEl);
            card.appendChild(valueEl);
            
            if(note){
                var noteEl = document.createElement('div');
                noteEl.style.cssText = 'font-size:12px; color:#999;';
                noteEl.textContent = note;
                card.appendChild(noteEl);
            }
            
            return card;
        }
        
        metricsGrid.appendChild(mkCard('Total productos', totalProducts, activeProducts + ' activos', '#2196F3'));
        metricsGrid.appendChild(mkCard('Stock disponible', totalUnits, 'unidades', '#4CAF50'));
        metricsGrid.appendChild(mkCard('Valor inventario', '$' + totalValue.toFixed(2), 'en almacén', '#FF9800'));
        metricsGrid.appendChild(mkCard('Ventas realizadas', totalSales, 'en el período', '#9C27B0'));
        metricsGrid.appendChild(mkCard('Ingresos totales', '$' + totalRevenue.toFixed(2), 'en el período', '#00BCD4'));
        metricsGrid.appendChild(mkCard('Ticket promedio', '$' + avgOrderValue.toFixed(2), 'por venta', '#8BC34A'));
        
        viewRoot.appendChild(metricsGrid);

        // ========== ALERTAS DE STOCK ==========
        var alertsWrap = document.createElement('div');
        alertsWrap.style.cssText = 'margin-bottom:20px; padding:14px; background:#fff3cd; border-left:4px solid #ffc107; border-radius:4px;';
        
        var alertsTitle = document.createElement('h4');
        alertsTitle.textContent = '⚠️ Alertas de inventario';
        alertsTitle.style.cssText = 'margin:0 0 12px 0; color:#856404;';
        alertsWrap.appendChild(alertsTitle);
        
        if(criticalStock.length > 0){
            var criticalDiv = document.createElement('div');
            criticalDiv.style.cssText = 'padding:10px; background:#ffebee; border:1px solid #ef5350; border-radius:4px; margin-bottom:10px;';
            
            var criticalTitle = document.createElement('div');
            criticalTitle.style.cssText = 'font-weight:bold; color:#c62828; margin-bottom:6px;';
            criticalTitle.textContent = '🔴 CRÍTICO - Stock en 0:';
            criticalDiv.appendChild(criticalTitle);
            
            var criticalList = document.createElement('ul');
            criticalList.style.cssText = 'margin:8px 0; padding-left:20px; color:#c62828;';
            criticalStock.forEach(function(p){
                var li = document.createElement('li');
                li.textContent = p.name + ' (' + (p.sku || 'N/A') + ')';
                criticalList.appendChild(li);
            });
            criticalDiv.appendChild(criticalList);
            alertsWrap.appendChild(criticalDiv);
        }
        
        if(lowStock.length > 0 && criticalStock.length === 0){
            var lowDiv = document.createElement('div');
            lowDiv.style.cssText = 'padding:10px; background:#fff9c4; border:1px solid #fbc02d; border-radius:4px;';
            
            var lowTitle = document.createElement('div');
            lowTitle.style.cssText = 'font-weight:bold; color:#f57f17; margin-bottom:6px;';
            lowTitle.textContent = '🟡 BAJO - Reponer pronto (' + lowStockThreshold + ' unidades o menos):';
            lowDiv.appendChild(lowTitle);
            
            var lowList = document.createElement('ul');
            lowList.style.cssText = 'margin:8px 0; padding-left:20px; color:#f57f17;';
            lowStock.forEach(function(p){
                var li = document.createElement('li');
                li.textContent = p.name + ' (' + (p.sku || 'N/A') + ') — ' + (p.qty || 0) + ' unidades';
                lowList.appendChild(li);
            });
            lowDiv.appendChild(lowList);
            alertsWrap.appendChild(lowDiv);
        }
        
        if(lowStock.length === 0 && criticalStock.length === 0){
            var okDiv = document.createElement('div');
            okDiv.style.cssText = 'padding:10px; color:#2e7d32;';
            okDiv.textContent = '✅ Stock de todos los productos en niveles normales.';
            alertsWrap.appendChild(okDiv);
        }
        
        viewRoot.appendChild(alertsWrap);

        // ========== TOP 5 PRODUCTOS MÁS VENDIDOS ==========
        var topWrap = document.createElement('div');
        topWrap.style.cssText = 'margin-bottom:20px; padding:14px; background:#fff; border:1px solid #e0e0e0; border-radius:6px;';
        
        var topTitle = document.createElement('h4');
        topTitle.textContent = '🏆 Top 5 productos más vendidos';
        topTitle.style.cssText = 'margin:0 0 12px 0; color:#333;';
        topWrap.appendChild(topTitle);
        
        // Agregar ventas por producto
        var aggByProduct = {};
        filteredSales.forEach(function(s){
            var key = s.product_id || s.productId || s.sku || s.product_name || s.productName;
            if(!key) return;
            if(!aggByProduct[key]){
                aggByProduct[key] = {
                    name: s.product_name || s.productName || key,
                    sku: s.sku || '',
                    qty: 0,
                    revenue: 0,
                    salesCount: 0
                };
            }
            aggByProduct[key].qty += (s.qty || 0);
            aggByProduct[key].revenue += (s.total != null) ? s.total : ((s.price||0)*(s.qty||0));
            aggByProduct[key].salesCount += 1;
        });
        
        var topProducts = Object.keys(aggByProduct)
            .map(function(k){ return aggByProduct[k]; })
            .sort(function(a,b){ return b.qty - a.qty; })
            .slice(0, 5);
        
        if(topProducts.length === 0){
            var noDataMsg = document.createElement('p');
            noDataMsg.textContent = 'Sin ventas en este período.';
            noDataMsg.style.cssText = 'color:#999; margin:0;';
            topWrap.appendChild(noDataMsg);
        } else {
            var table = document.createElement('table');
            table.className = 'products-table'; // Use same styling as products table
            table.style.cssText = 'width:100%; border-collapse:collapse; font-size:13px;';
            
            var thead = document.createElement('thead');
            thead.innerHTML = `
                <tr style="background:#f5f5f5; border-bottom:2px solid #ddd;">
                    <th style="text-align:left; padding:10px; font-weight:bold;">Producto</th>
                    <th style="text-align:center; padding:10px; font-weight:bold;">Cant. vendida</th>
                    <th style="text-align:center; padding:10px; font-weight:bold;">Transacciones</th>
                    <th style="text-align:right; padding:10px; font-weight:bold;">Ingresos</th>
                </tr>
            `;
            table.appendChild(thead);
            
            var tbody = document.createElement('tbody');
            topProducts.forEach(function(p, idx){
                var tr = document.createElement('tr');
                tr.style.cssText = 'border-bottom:1px solid #eee; ' + (idx % 2 === 0 ? 'background:#fafafa;' : '');
                tr.innerHTML = `
                    <td style="padding:10px; font-weight:500;">${window.escapeHtml ? escapeHtml(p.name) : p.name}</td>
                    <td style="text-align:center; padding:10px;">${p.qty}</td>
                    <td style="text-align:center; padding:10px;">${p.salesCount}</td>
                    <td style="text-align:right; padding:10px; color:#4CAF50; font-weight:bold;">$${p.revenue.toFixed(2)}</td>
                `;
                tbody.appendChild(tr);
            });
            table.appendChild(tbody);
            topWrap.appendChild(table);
        }
        
        viewRoot.appendChild(topWrap);

        // ========== GRÁFICO DE VENTAS POR DÍA ==========
        // CHART REMOVED: Simplified version causes initialization issues with dual-axis
        // If needed, can re-add with single-axis approach in future update

        // Mensaje cuando no hay datos
        if(filteredSales.length === 0 && sel.value !== 'all'){
            var emptyMsg = document.createElement('div');
            emptyMsg.style.cssText = 'padding:20px; text-align:center; color:#999; background:#f5f5f5; border-radius:6px; margin-top:20px;';
            emptyMsg.textContent = 'No hay datos disponibles para el período seleccionado.';
            viewRoot.appendChild(emptyMsg);
        }
    };
})();
