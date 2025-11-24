// BachiWeb - Página Principal JavaScript
// Funcionalidad para la página principal

// Variables globales para el mapa
let map;
let markers = [];
let roads = []; // Array para almacenar las calles/caminos del área

document.addEventListener('DOMContentLoaded', function() {
    // Verificar si el usuario está logueado
    checkUserSession();
    
    // Inicializar funcionalidades de la página principal
    initMainContentFeatures();
});

// Función para obtener las calles del área usando Overpass API
async function fetchRoads() {
    // Área de búsqueda alrededor de Bosques del Peñar (bounding box)
    // Formato Overpass: sur,oeste,norte,este (lat_min,lon_min,lat_max,lon_max)
    const bbox = '20.0890,-98.7410,20.0940,-98.7350';
    
    // Query de Overpass para obtener todos los caminos/calles en el área
    // Incluimos todos los tipos de calles: residential, primary, secondary, tertiary, unclassified, service
    // Excluimos: footway, path, cycleway, steps, pedestrian (solo queremos calles vehiculares)
    const overpassQuery = `[out:json][timeout:30];
(
  way["highway"]["highway"~"^(primary|secondary|tertiary|residential|unclassified|service|living_street)$"](${bbox});
);
out geom;`;
    
    try {
        console.log('Cargando calles del área...');
        const response = await fetch('https://overpass-api.de/api/interpreter', {
            method: 'POST',
            headers: {
                'Content-Type': 'text/plain'
            },
            body: overpassQuery
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        roads = data.elements || [];
        
        // Filtrar solo las calles que tienen geometría válida
        roads = roads.filter(road => road.geometry && road.geometry.length >= 2);
        
        console.log(`Cargadas ${roads.length} calles válidas en el área`);
        
        if (roads.length === 0) {
            console.warn('No se encontraron calles en el área. Verifica el bounding box.');
            showNotification('No se encontraron calles en el área. Verifica la conexión.', 'warning');
        }
        
        return roads;
    } catch (error) {
        console.error('Error al cargar calles:', error);
        // Si falla, NO permitir marcadores (más estricto)
        showNotification('Error: No se pudieron cargar las calles. Los marcadores no se mostrarán hasta que se carguen las calles.', 'danger');
        roads = [];
        return [];
    }
}

// Función para calcular distancia entre dos puntos (Haversine)
function getDistance(lat1, lon1, lat2, lon2) {
    const R = 6371000; // Radio de la Tierra en metros
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
        Math.sin(dLat/2) * Math.sin(dLat/2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
}

// Función para verificar si un punto está cerca de una calle
// DISTANCIA MÁXIMA REDUCIDA A 8 METROS para asegurar que solo esté en calles, no en casas
function isPointOnRoad(lat, lon, maxDistance = 8) {
    // maxDistance en metros (reducido a 8 metros para ser más estricto)
    if (roads.length === 0) {
        // Si no hay calles cargadas, NO permitir marcadores (más estricto)
        console.warn('No hay calles cargadas, marcador rechazado');
        return false;
    }
    
    let minDistance = Infinity;
    
    for (const road of roads) {
        if (!road.geometry || road.geometry.length < 2) continue;
        
        // Verificar distancia a cada segmento de la calle
        for (let i = 0; i < road.geometry.length - 1; i++) {
            const point1 = road.geometry[i];
            const point2 = road.geometry[i + 1];
            
            // Calcular distancia perpendicular desde el punto al segmento
            const dist = distanceToSegment(
                lat, lon,
                point1.lat, point1.lon,
                point2.lat, point2.lon
            );
            
            if (dist < minDistance) {
                minDistance = dist;
            }
            
            // Si encontramos una calle cercana, retornar true
            if (dist <= maxDistance) {
                return true;
            }
        }
    }
    
    // Si la distancia mínima es mayor que el máximo permitido, el punto NO está en una calle
    console.log(`Marcador en [${lat}, ${lon}] está a ${minDistance.toFixed(2)}m de la calle más cercana (máximo permitido: ${maxDistance}m)`);
    return false;
}

// Función para calcular distancia de un punto a un segmento de línea
function distanceToSegment(px, py, x1, y1, x2, y2) {
    const A = px - x1;
    const B = py - y1;
    const C = x2 - x1;
    const D = y2 - y1;
    
    const dot = A * C + B * D;
    const lenSq = C * C + D * D;
    let param = -1;
    
    if (lenSq !== 0) {
        param = dot / lenSq;
    }
    
    let xx, yy;
    
    if (param < 0) {
        xx = x1;
        yy = y1;
    } else if (param > 1) {
        xx = x2;
        yy = y2;
    } else {
        xx = x1 + param * C;
        yy = y1 + param * D;
    }
    
    const dx = px - xx;
    const dy = py - yy;
    
    // Convertir a metros usando Haversine
    return getDistance(px, py, xx, yy);
}

// Función para inicializar el mapa con Leaflet (no requiere API key)
async function initMap() {
    // Coordenadas exactas de Bosques del Peñar, Pachuca, Hidalgo (del link de Google Maps)
    const bosquesDelPengar = [20.0917531, -98.7384804];
    
    // Crear el mapa con Leaflet con zoom similar a Google Maps (zoom 18 para vista cercana)
    map = L.map('map').setView(bosquesDelPengar, 18);
    
    // Usar estilo de mapa similar a Google Maps - CartoDB Voyager (muy similar a Google Maps)
    // Este estilo tiene colores y diseño muy parecido a Google Maps
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 19,
        minZoom: 10
    }).addTo(map);
    
    // Cargar las calles del área
    await fetchRoads();
    
    // Si no se cargaron calles, mostrar advertencia e intentar recargar
    if (roads.length === 0) {
        console.warn('No se pudieron cargar las calles. Los marcadores no se mostrarán hasta que se carguen las calles.');
        showNotification('Cargando calles del área...', 'info');
        
        // Intentar recargar después de un tiempo
        setTimeout(async () => {
            await fetchRoads();
            if (roads.length > 0) {
                // Si ahora se cargaron las calles, filtrar los marcadores
                filterMarkersOnRoads();
            }
        }, 3000);
    }
    
    // Coordenadas de los baches dentro de Bosques del Peñar
    // SOLO EN CALLES "LAGO..." - Área marcada con círculo rosa
    // Alto Riesgo (20 marcadores) - SOLO en calles Lago
    const bachesAltoRiesgo = [
        // Calle Lago de Chalco (zona superior central - área marcada)
        [20.0915, -98.7380],  // Calle Lago de Chalco (inicio)
        [20.0916, -98.7378],  // Calle Lago de Chalco (medio)
        [20.0917, -98.7376],  // Calle Lago de Chalco (continuación)
        [20.0918, -98.7374],  // Calle Lago de Chalco (final)
        [20.0914, -98.7382],  // Calle Lago de Chalco (lateral)
        [20.0919, -98.7372],  // Calle Lago de Chalco (extremo)
        
        // Calle Lago de Texcoco (zona superior central - área marcada)
        [20.0914, -98.7378],  // Calle Lago de Texcoco (inicio)
        [20.0913, -98.7380],  // Calle Lago de Texcoco (medio)
        [20.0912, -98.7382],  // Calle Lago de Texcoco (continuación)
        [20.0915, -98.7376],  // Calle Lago de Texcoco (lateral)
        [20.0911, -98.7384],  // Calle Lago de Texcoco (extremo)
        
        // Calle Lago de Chapala (zona media superior - área marcada)
        [20.0910, -98.7385],  // Calle Lago de Chapala (inicio)
        [20.0911, -98.7387],  // Calle Lago de Chapala (medio)
        [20.0912, -98.7389],  // Calle Lago de Chapala (continuación)
        [20.0909, -98.7383],  // Calle Lago de Chapala (lateral)
        [20.0913, -98.7391],  // Calle Lago de Chapala (final)
        
        // Circuito Lago Ness (zona central - área marcada)
        [20.0915, -98.7385],  // Circuito Lago Ness (parte superior)
        [20.0914, -98.7387],  // Circuito Lago Ness (parte media)
        [20.0913, -98.7389],  // Circuito Lago Ness (parte inferior)
        [20.0916, -98.7383],  // Circuito Lago Ness (lateral)
        
        // Calle Lago Hurón (zona media izquierda - área marcada)
        [20.0908, -98.7395],  // Calle Lago Hurón (inicio)
        [20.0907, -98.7397],  // Calle Lago Hurón (medio)
        [20.0906, -98.7399],  // Calle Lago Hurón (continuación)
        [20.0909, -98.7393]   // Calle Lago Hurón (lateral)
    ];
    
    // Medio Riesgo (25 marcadores) - SOLO en calles Lago
    const bachesMedioRiesgo = [
        // Calle Lago de Chalco (zona superior central - área marcada)
        [20.0915, -98.7379],  // Calle Lago de Chalco (intermedio)
        [20.0916, -98.7377],  // Calle Lago de Chalco (intermedio)
        [20.0917, -98.7375],  // Calle Lago de Chalco (intermedio)
        [20.0914, -98.7381],  // Calle Lago de Chalco (lateral)
        [20.0918, -98.7373],  // Calle Lago de Chalco (lateral)
        [20.0913, -98.7383],  // Calle Lago de Chalco (lateral)
        [20.0920, -98.7371],  // Calle Lago de Chalco (extremo)
        
        // Calle Lago de Texcoco (zona superior central - área marcada)
        [20.0914, -98.7379],  // Calle Lago de Texcoco (intermedio)
        [20.0913, -98.7381],  // Calle Lago de Texcoco (intermedio)
        [20.0912, -98.7383],  // Calle Lago de Texcoco (intermedio)
        [20.0915, -98.7377],  // Calle Lago de Texcoco (lateral)
        [20.0916, -98.7375],  // Calle Lago de Texcoco (lateral)
        [20.0911, -98.7385],  // Calle Lago de Texcoco (lateral)
        
        // Calle Lago de Chapala (zona media superior - área marcada)
        [20.0910, -98.7386],  // Calle Lago de Chapala (intermedio)
        [20.0911, -98.7388],  // Calle Lago de Chapala (intermedio)
        [20.0912, -98.7390],  // Calle Lago de Chapala (intermedio)
        [20.0909, -98.7384],  // Calle Lago de Chapala (lateral)
        [20.0913, -98.7392],  // Calle Lago de Chapala (lateral)
        [20.0908, -98.7382],  // Calle Lago de Chapala (lateral)
        
        // Circuito Lago Ness (zona central - área marcada)
        [20.0915, -98.7386],  // Circuito Lago Ness (intermedio)
        [20.0914, -98.7388],  // Circuito Lago Ness (intermedio)
        [20.0913, -98.7390],  // Circuito Lago Ness (intermedio)
        [20.0916, -98.7384],  // Circuito Lago Ness (lateral)
        [20.0917, -98.7382],  // Circuito Lago Ness (lateral)
        
        // Calle Lago Hurón (zona media izquierda - área marcada)
        [20.0908, -98.7396],  // Calle Lago Hurón (intermedio)
        [20.0907, -98.7398],  // Calle Lago Hurón (intermedio)
        [20.0906, -98.7400],  // Calle Lago Hurón (intermedio)
        [20.0909, -98.7394],  // Calle Lago Hurón (lateral)
        [20.0910, -98.7392]   // Calle Lago Hurón (lateral)
    ];
    
    // Bajo Riesgo (20 marcadores) - SOLO en calles Lago
    const bachesBajoRiesgo = [
        // Calle Lago de Chalco (zona superior central - área marcada)
        [20.0915, -98.7381],  // Calle Lago de Chalco (bajo riesgo)
        [20.0916, -98.7379],  // Calle Lago de Chalco (bajo riesgo)
        [20.0917, -98.7377],  // Calle Lago de Chalco (bajo riesgo)
        [20.0914, -98.7383],  // Calle Lago de Chalco (bajo riesgo)
        [20.0918, -98.7375],  // Calle Lago de Chalco (bajo riesgo)
        
        // Calle Lago de Texcoco (zona superior central - área marcada)
        [20.0914, -98.7380],  // Calle Lago de Texcoco (bajo riesgo)
        [20.0913, -98.7382],  // Calle Lago de Texcoco (bajo riesgo)
        [20.0912, -98.7384],  // Calle Lago de Texcoco (bajo riesgo)
        [20.0915, -98.7378],  // Calle Lago de Texcoco (bajo riesgo)
        
        // Calle Lago de Chapala (zona media superior - área marcada)
        [20.0910, -98.7387],  // Calle Lago de Chapala (bajo riesgo)
        [20.0911, -98.7389],  // Calle Lago de Chapala (bajo riesgo)
        [20.0912, -98.7391],  // Calle Lago de Chapala (bajo riesgo)
        [20.0909, -98.7385],  // Calle Lago de Chapala (bajo riesgo)
        
        // Circuito Lago Ness (zona central - área marcada)
        [20.0915, -98.7387],  // Circuito Lago Ness (bajo riesgo)
        [20.0914, -98.7389],  // Circuito Lago Ness (bajo riesgo)
        [20.0913, -98.7391],  // Circuito Lago Ness (bajo riesgo)
        [20.0916, -98.7385],  // Circuito Lago Ness (bajo riesgo)
        
        // Calle Lago Hurón (zona media izquierda - área marcada)
        [20.0908, -98.7397],  // Calle Lago Hurón (bajo riesgo)
        [20.0907, -98.7399],  // Calle Lago Hurón (bajo riesgo)
        [20.0906, -98.7401],  // Calle Lago Hurón (bajo riesgo)
        [20.0909, -98.7395]   // Calle Lago Hurón (bajo riesgo)
    ];
    
    // Crear icono personalizado para Alto Riesgo (rojo con !)
    const iconAlto = L.divIcon({
        className: 'custom-marker-alto',
        html: '<div style="width: 30px; height: 30px; background-color: #ef4444; border: 3px solid #dc2626; border-radius: 4px; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; font-size: 16px; box-shadow: 0 2px 8px rgba(0,0,0,0.5); cursor: pointer;">!</div>',
        iconSize: [30, 30],
        iconAnchor: [15, 15]
    });
    
    // Crear icono personalizado para Medio Riesgo (triángulo amarillo)
    const iconMedio = L.divIcon({
        className: 'custom-marker-medio',
        html: '<div style="width: 0; height: 0; border-left: 15px solid transparent; border-right: 15px solid transparent; border-bottom: 26px solid #f59e0b; filter: drop-shadow(0 2px 6px rgba(0,0,0,0.5)); cursor: pointer;"></div>',
        iconSize: [30, 26],
        iconAnchor: [15, 26]
    });
    
    // Crear icono personalizado para Bajo Riesgo (círculo verde)
    const iconBajo = L.divIcon({
        className: 'custom-marker-bajo',
        html: '<div style="width: 24px; height: 24px; background-color: #22c55e; border: 3px solid #16a34a; border-radius: 50%; box-shadow: 0 2px 8px rgba(0,0,0,0.5); cursor: pointer;"></div>',
        iconSize: [24, 24],
        iconAnchor: [12, 12]
    });
    
    // Crear marcadores de Alto Riesgo (solo si están en calles)
    bachesAltoRiesgo.forEach(position => {
        const [lat, lon] = position;
        if (isPointOnRoad(lat, lon)) {
            const marker = L.marker(position, { icon: iconAlto, zIndexOffset: 100 })
                .addTo(map)
                .bindPopup('Bache de Alto Riesgo')
                .on('click', function() {
                    showMarcadorModal('Alto');
                });
            markers.push(marker);
        } else {
            console.log(`Marcador de alto riesgo en [${lat}, ${lon}] no está en una calle, omitido`);
        }
    });
    
    // Crear marcadores de Medio Riesgo (solo si están en calles)
    bachesMedioRiesgo.forEach(position => {
        const [lat, lon] = position;
        if (isPointOnRoad(lat, lon)) {
            const marker = L.marker(position, { icon: iconMedio, zIndexOffset: 50 })
                .addTo(map)
                .bindPopup('Bache de Riesgo Medio')
                .on('click', function() {
                    showMarcadorModal('Medio');
                });
            markers.push(marker);
        } else {
            console.log(`Marcador de medio riesgo en [${lat}, ${lon}] no está en una calle, omitido`);
        }
    });
    
    // Crear marcadores de Bajo Riesgo (solo si están en calles)
    bachesBajoRiesgo.forEach(position => {
        const [lat, lon] = position;
        if (isPointOnRoad(lat, lon)) {
            const marker = L.marker(position, { icon: iconBajo, zIndexOffset: 10 })
                .addTo(map)
                .bindPopup('Bache de Bajo Riesgo')
                .on('click', function() {
                    showMarcadorModal('Bajo');
                });
            markers.push(marker);
        } else {
            console.log(`Marcador de bajo riesgo en [${lat}, ${lon}] no está en una calle, omitido`);
        }
    });
    
    // Después de crear todos los marcadores, verificar y eliminar los que no están en calles
    // Si ya se cargaron las calles, filtrar inmediatamente, sino esperar
    if (roads.length > 0) {
        setTimeout(() => {
            filterMarkersOnRoads();
        }, 1000); // Esperar 1 segundo para asegurar que los marcadores se hayan agregado
    } else {
        // Si no hay calles, esperar más tiempo y volver a intentar
        setTimeout(() => {
            if (roads.length > 0) {
                filterMarkersOnRoads();
            }
        }, 5000);
    }
    
    // Agregar listener de clic en el mapa para agregar nuevos marcadores (solo en calles)
    map.on('click', function(e) {
        const lat = e.latlng.lat;
        const lon = e.latlng.lng;
        
        if (roads.length === 0) {
            showNotification('Esperando a que se carguen las calles...', 'warning');
            return;
        }
        
        if (isPointOnRoad(lat, lon)) {
            // Mostrar opciones para agregar un marcador
            showAddMarkerOptions(lat, lon);
        } else {
            showNotification('Solo puedes agregar marcadores en las calles. Por favor, haz clic en una calle.', 'warning');
        }
    });
}

// Función para filtrar y eliminar marcadores que NO están en calles
function filterMarkersOnRoads() {
    if (roads.length === 0) {
        console.warn('No hay calles cargadas para filtrar marcadores');
        return;
    }
    
    if (markers.length === 0) {
        console.log('No hay marcadores para filtrar');
        return;
    }
    
    let removedCount = 0;
    const markersToKeep = [];
    
    // Verificar cada marcador y mantener solo los que están en calles
    markers.forEach((marker, index) => {
        try {
            const lat = marker.getLatLng().lat;
            const lon = marker.getLatLng().lng;
            
            if (isPointOnRoad(lat, lon)) {
                // El marcador SÍ está en una calle, mantenerlo
                markersToKeep.push(marker);
            } else {
                // El marcador NO está en una calle, eliminarlo
                map.removeLayer(marker);
                removedCount++;
                console.log(`Marcador eliminado en [${lat.toFixed(6)}, ${lon.toFixed(6)}] - no está en una calle`);
            }
        } catch (error) {
            console.error('Error al validar marcador:', error);
            // En caso de error, mantener el marcador por seguridad
            markersToKeep.push(marker);
        }
    });
    
    // Actualizar el array de marcadores
    markers = markersToKeep;
    
    if (removedCount > 0) {
        console.log(`✅ Se eliminaron ${removedCount} marcadores que no estaban en calles`);
        showNotification(`✅ Se eliminaron ${removedCount} marcadores que estaban fuera de las calles (sobre casas)`, 'success');
    } else {
        console.log('✅ Todos los marcadores están correctamente ubicados en calles');
    }
}

function checkUserSession() {
    const savedUser = localStorage.getItem('bachiweb_user');
    
    if (!savedUser) {
        // Usuario no logueado, redirigir al login
        window.location.href = '../login/login.html';
        return;
    }
    
    const userData = JSON.parse(savedUser);
    if (!userData.name) {
        // Datos de usuario inválidos, redirigir al login
        window.location.href = '../login/login.html';
        return;
    }
    
    // Mostrar nombre del usuario
    showUserName(userData.name);
}

function showUserName(userName) {
    const userWelcome = document.getElementById('userWelcome');
    if (userWelcome) {
        userWelcome.textContent = `¡Hola, ${userName}!`;
    }
}

async function initMainContentFeatures() {
    // Inicializar tooltips de Bootstrap
    initTooltips();
    
    // Inicializar el mapa con Leaflet (ahora es async)
    if (document.getElementById('map')) {
        await initMap();
    }
    
    // Agregar funcionalidad a los botones de contacto
    addContactFunctionality();
    
    // Agregar animaciones suaves
    addSmoothAnimations();
    
    // Inicializar contadores animados
    initCounters();
    
    // Agregar scroll suave
    addSmoothScroll();
    
    // Agregar efectos de parallax
    addParallaxEffects();
}

// ===== TOOLTIPS =====
function initTooltips() {
    const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
    tooltipTriggerList.map(function (tooltipTriggerEl) {
        return new bootstrap.Tooltip(tooltipTriggerEl);
    });
}

// ===== MARCADORES INTERACTIVOS =====
// Esta función ya no se usa porque los marcadores se manejan con Google Maps API
// Se mantiene por compatibilidad pero no se llama
function addMarcadorInteractivity() {
    // Los marcadores ahora se manejan directamente en initMap()
    // usando la API de Google Maps
}

function showMarcadorModal(tipo) {
    const mensajes = {
        'Bajo': {
            titulo: 'Bache de Bajo Riesgo',
            descripcion: 'Circula de manera segura. Daño menor en la superficie vial.',
            mensaje: 'Estado: Bajo Riesgo - Puedes transitar con precaución normal.',
            icono: 'bi-check-circle-fill',
            color: 'success'
        },
        'Medio': {
            titulo: 'Bache de Riesgo Medio',
            descripcion: 'Circula de manera preventiva. Daño moderado que puede afectar la conducción.',
            mensaje: 'Estado: Riesgo Medio - Reduce la velocidad y mantén precaución.',
            icono: 'bi-exclamation-triangle-fill',
            color: 'warning'
        },
        'Alto': {
            titulo: 'Bache de Alto Riesgo',
            descripcion: 'Circula con alerta. Daño severo que representa peligro inmediato.',
            mensaje: 'Estado: Alto Riesgo - Evita esta zona o circula con máxima precaución.',
            icono: 'bi-exclamation-octagon-fill',
            color: 'danger'
        }
    };
    
    const info = mensajes[tipo];
    
    // Crear modal con Bootstrap
    const modalHTML = `
        <div class="modal fade" id="bacheModal" tabindex="-1" aria-labelledby="bacheModalLabel" aria-hidden="true">
            <div class="modal-dialog modal-dialog-centered">
                <div class="modal-content">
                    <div class="modal-header bg-${info.color} text-white">
                        <h5 class="modal-title" id="bacheModalLabel">
                            <i class="bi ${info.icono} me-2"></i>${info.titulo}
                        </h5>
                        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
                    </div>
                    <div class="modal-body">
                        <p class="mb-3">${info.descripcion}</p>
                        <div class="alert alert-${info.color} alert-dismissible fade show" role="alert">
                            <i class="bi bi-info-circle me-2"></i>
                            <strong>${info.mensaje}</strong>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cerrar</button>
                        <button type="button" class="btn btn-${info.color}" onclick="reportarBache('${tipo}')">
                            <i class="bi bi-flag me-2"></i>Reportar
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Remover modal existente si existe
    const existingModal = document.getElementById('bacheModal');
    if (existingModal) {
        existingModal.remove();
    }
    
    // Agregar nuevo modal
    document.body.insertAdjacentHTML('beforeend', modalHTML);
    
    // Mostrar modal
    const modal = new bootstrap.Modal(document.getElementById('bacheModal'));
    modal.show();
}

function reportarBache(tipo) {
    const mensaje = encodeURIComponent(`Reporte de bache de ${tipo} riesgo en Bosques del Peñar`);
    window.open(`https://wa.me/527719876543?text=${mensaje}`, '_blank');
    
    // Cerrar modal
    const modal = bootstrap.Modal.getInstance(document.getElementById('bacheModal'));
    modal.hide();
    
    showNotification('Redirigiendo a WhatsApp para reportar el bache...');
}

// Función para mostrar opciones al agregar un nuevo marcador
function showAddMarkerOptions(lat, lon) {
    // Crear iconos
    const iconAlto = L.divIcon({
        className: 'custom-marker-alto',
        html: '<div style="width: 30px; height: 30px; background-color: #ef4444; border: 3px solid #dc2626; border-radius: 4px; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; font-size: 16px; box-shadow: 0 2px 8px rgba(0,0,0,0.5); cursor: pointer;">!</div>',
        iconSize: [30, 30],
        iconAnchor: [15, 15]
    });
    
    const iconMedio = L.divIcon({
        className: 'custom-marker-medio',
        html: '<div style="width: 0; height: 0; border-left: 15px solid transparent; border-right: 15px solid transparent; border-bottom: 26px solid #f59e0b; filter: drop-shadow(0 2px 6px rgba(0,0,0,0.5)); cursor: pointer;"></div>',
        iconSize: [30, 26],
        iconAnchor: [15, 26]
    });
    
    const iconBajo = L.divIcon({
        className: 'custom-marker-bajo',
        html: '<div style="width: 24px; height: 24px; background-color: #22c55e; border: 3px solid #16a34a; border-radius: 50%; box-shadow: 0 2px 8px rgba(0,0,0,0.5); cursor: pointer;"></div>',
        iconSize: [24, 24],
        iconAnchor: [12, 12]
    });
    
    // Crear modal con opciones
    const modalHTML = `
        <div class="modal fade" id="addMarkerModal" tabindex="-1" aria-labelledby="addMarkerModalLabel" aria-hidden="true">
            <div class="modal-dialog modal-dialog-centered">
                <div class="modal-content">
                    <div class="modal-header bg-primary text-white">
                        <h5 class="modal-title" id="addMarkerModalLabel">
                            <i class="bi bi-plus-circle me-2"></i>Agregar Marcador de Bache
                        </h5>
                        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
                    </div>
                    <div class="modal-body">
                        <p class="mb-3">Selecciona el nivel de riesgo del bache:</p>
                        <div class="d-grid gap-2">
                            <button type="button" class="btn btn-danger btn-lg" onclick="addMarkerToMap(${lat}, ${lon}, 'Alto')">
                                <i class="bi bi-exclamation-octagon-fill me-2"></i>Alto Riesgo
                            </button>
                            <button type="button" class="btn btn-warning btn-lg" onclick="addMarkerToMap(${lat}, ${lon}, 'Medio')">
                                <i class="bi bi-exclamation-triangle-fill me-2"></i>Riesgo Medio
                            </button>
                            <button type="button" class="btn btn-success btn-lg" onclick="addMarkerToMap(${lat}, ${lon}, 'Bajo')">
                                <i class="bi bi-check-circle-fill me-2"></i>Bajo Riesgo
                            </button>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Remover modal existente si existe
    const existingModal = document.getElementById('addMarkerModal');
    if (existingModal) {
        existingModal.remove();
    }
    
    // Agregar nuevo modal
    document.body.insertAdjacentHTML('beforeend', modalHTML);
    
    // Mostrar modal
    const modal = new bootstrap.Modal(document.getElementById('addMarkerModal'));
    modal.show();
    
    // Limpiar modal al cerrar
    document.getElementById('addMarkerModal').addEventListener('hidden.bs.modal', function() {
        this.remove();
    });
}

// Función para agregar un marcador al mapa
function addMarkerToMap(lat, lon, tipo) {
    // Crear iconos según el tipo
    let icon;
    let zIndex;
    
    if (tipo === 'Alto') {
        icon = L.divIcon({
            className: 'custom-marker-alto',
            html: '<div style="width: 30px; height: 30px; background-color: #ef4444; border: 3px solid #dc2626; border-radius: 4px; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; font-size: 16px; box-shadow: 0 2px 8px rgba(0,0,0,0.5); cursor: pointer;">!</div>',
            iconSize: [30, 30],
            iconAnchor: [15, 15]
        });
        zIndex = 100;
    } else if (tipo === 'Medio') {
        icon = L.divIcon({
            className: 'custom-marker-medio',
            html: '<div style="width: 0; height: 0; border-left: 15px solid transparent; border-right: 15px solid transparent; border-bottom: 26px solid #f59e0b; filter: drop-shadow(0 2px 6px rgba(0,0,0,0.5)); cursor: pointer;"></div>',
            iconSize: [30, 26],
            iconAnchor: [15, 26]
        });
        zIndex = 50;
    } else {
        icon = L.divIcon({
            className: 'custom-marker-bajo',
            html: '<div style="width: 24px; height: 24px; background-color: #22c55e; border: 3px solid #16a34a; border-radius: 50%; box-shadow: 0 2px 8px rgba(0,0,0,0.5); cursor: pointer;"></div>',
            iconSize: [24, 24],
            iconAnchor: [12, 12]
        });
        zIndex = 10;
    }
    
    // Crear y agregar marcador
    const marker = L.marker([lat, lon], { icon: icon, zIndexOffset: zIndex })
        .addTo(map)
        .bindPopup(`Bache de ${tipo === 'Alto' ? 'Alto Riesgo' : tipo === 'Medio' ? 'Riesgo Medio' : 'Bajo Riesgo'}`)
        .on('click', function() {
            showMarcadorModal(tipo);
        });
    
    markers.push(marker);
    
    // Cerrar modal
    const modal = bootstrap.Modal.getInstance(document.getElementById('addMarkerModal'));
    modal.hide();
    
    showNotification(`Marcador de ${tipo === 'Alto' ? 'Alto' : tipo === 'Medio' ? 'Medio' : 'Bajo'} Riesgo agregado correctamente`, 'success');
}

// ===== FUNCIONALIDAD DE CONTACTO =====
function addContactFunctionality() {
    const contactCards = document.querySelectorAll('.contact-card');
    
    contactCards.forEach(card => {
        const button = card.querySelector('.btn');
        const title = card.querySelector('h5').textContent;
        
        button.addEventListener('click', function() {
            if (title.includes('Teléfono')) {
                handlePhoneCall();
            } else if (title.includes('Email')) {
                handleEmail();
            } else if (title.includes('WhatsApp')) {
                handleWhatsApp();
            }
        });
    });
}

function handlePhoneCall() {
    const telefono = '771-123-4567';
    navigator.clipboard.writeText(telefono).then(() => {
        showNotification('Número copiado al portapapeles: ' + telefono);
    }).catch(() => {
        showNotification('Número de teléfono: ' + telefono);
    });
}

function handleEmail() {
    const subject = encodeURIComponent('Reporte de Bache - Bosques del Peñar');
    const body = encodeURIComponent('Estimados funcionarios,\n\nMe pongo en contacto para reportar un bache en la colonia Bosques del Peñar.\n\nDetalles del reporte:\n- Ubicación: \n- Descripción: \n- Nivel de riesgo: \n\nAgradezco su atención.\n\nSaludos cordiales.');
    window.location.href = `mailto:reportes@pachuca.gob.mx?subject=${subject}&body=${body}`;
}

function handleWhatsApp() {
    const mensaje = encodeURIComponent('Hola, quiero reportar un bache en Bosques del Peñar. ¿Podrían ayudarme?');
    window.open(`https://wa.me/527719876543?text=${mensaje}`, '_blank');
}

// ===== CONTADORES ANIMADOS =====
function initCounters() {
    const counters = document.querySelectorAll('.stat-number');
    
    const observerOptions = {
        threshold: 0.5,
        rootMargin: '0px 0px -100px 0px'
    };
    
    const observer = new IntersectionObserver(function(entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                animateCounter(entry.target);
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);
    
    counters.forEach(counter => {
        observer.observe(counter);
    });
}

function animateCounter(element) {
    const target = parseInt(element.textContent) || 0;
    const duration = 2000; // 2 segundos
    const increment = target / (duration / 16); // 60 FPS
    let current = 0;
    
    const timer = setInterval(() => {
        current += increment;
        if (current >= target) {
            current = target;
            clearInterval(timer);
        }
        element.textContent = Math.floor(current);
    }, 16);
}

// ===== SCROLL SUAVE =====
function addSmoothScroll() {
    const navLinks = document.querySelectorAll('.nav-link[href^="#"]');
    
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            const targetElement = document.querySelector(targetId);
            
            if (targetElement) {
                const offsetTop = targetElement.offsetTop - 80; // Ajustar por navbar fijo
                window.scrollTo({
                    top: offsetTop,
                    behavior: 'smooth'
                });
            }
        });
    });
}

function scrollToSection(sectionId) {
    const targetElement = document.getElementById(sectionId);
    if (targetElement) {
        const offsetTop = targetElement.offsetTop - 80;
        window.scrollTo({
            top: offsetTop,
            behavior: 'smooth'
        });
    }
}

// ===== EFECTOS PARALLAX =====
function addParallaxEffects() {
    window.addEventListener('scroll', function() {
        const scrolled = window.pageYOffset;
        const parallaxElements = document.querySelectorAll('.hero-section');
        
        parallaxElements.forEach(element => {
            const speed = 0.5;
            element.style.transform = `translateY(${scrolled * speed}px)`;
        });
    });
}

// ===== ANIMACIONES SUAVES =====
function addSmoothAnimations() {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };
    
    const observer = new IntersectionObserver(function(entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
            }
        });
    }, observerOptions);
    
    // Aplicar animación a elementos
    const animatedElements = document.querySelectorAll('.stat-card, .contact-card, .info-panel .card');
    animatedElements.forEach(element => {
        element.classList.add('fade-in');
        observer.observe(element);
    });
}

// ===== LOGOUT FUNCTIONALITY =====
function logout() {
    // Confirmar logout
    if (confirm('¿Estás seguro de que quieres cerrar sesión?')) {
        // Limpiar datos de sesión
        localStorage.removeItem('bachiweb_user');
        
        // Mostrar notificación
        showNotification('Sesión cerrada correctamente', 'info');
        
        // Redirigir al login
        setTimeout(() => {
            window.location.href = '../login/login.html';
        }, 1000);
    }
}

// ===== NOTIFICACIONES =====
function showNotification(message, type = 'success') {
    const notification = document.createElement('div');
    notification.className = `alert alert-${type} alert-dismissible fade show position-fixed`;
    notification.style.cssText = `
        top: 20px;
        right: 20px;
        z-index: 1050;
        min-width: 300px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    `;
    
    notification.innerHTML = `
        <i class="bi bi-check-circle me-2"></i>
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    `;
    
    document.body.appendChild(notification);
    
    // Auto-remover después de 5 segundos
    setTimeout(() => {
        if (notification.parentNode) {
            notification.remove();
        }
    }, 5000);
}

// ===== NAVBAR SCROLL EFFECT =====
window.addEventListener('scroll', function() {
    const navbar = document.querySelector('.navbar');
    if (window.scrollY > 50) {
        navbar.style.background = 'rgba(0, 102, 204, 0.98)';
        navbar.style.backdropFilter = 'blur(20px)';
    } else {
        navbar.style.background = 'rgba(0, 102, 204, 0.95)';
        navbar.style.backdropFilter = 'blur(10px)';
    }
});

// ===== INICIALIZAR CONTADORES CON DATOS REALES =====
document.addEventListener('DOMContentLoaded', function() {
    // Simular datos de baches (en una aplicación real, estos vendrían de una API)
    // Actualizado: 20 alto, 25 medio, 20 bajo (total: 65) - SOLO EN CALLES "LAGO..."
    setTimeout(() => {
        document.getElementById('bachesBajo').textContent = '20';
        document.getElementById('bachesMedio').textContent = '25';
        document.getElementById('bachesAlto').textContent = '20';
        document.getElementById('reportesTotal').textContent = '65';
    }, 1000);
});

