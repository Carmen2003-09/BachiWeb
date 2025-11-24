// BachiWeb - Splash Screen JavaScript
// Funcionalidad para el splash screen y redirecciones

document.addEventListener('DOMContentLoaded', function() {
    // Inicializar la aplicación
    initApp();
});

function initApp() {
    // Verificar si el usuario ya está logueado
    checkUserSession();
}

function checkUserSession() {
    const savedUser = localStorage.getItem('bachiweb_user');
    
    if (savedUser) {
        const userData = JSON.parse(savedUser);
        if (userData.remember && userData.name) {
            // Usuario ya logueado, ir directo a la página principal
            window.location.href = 'pagina_principal/pp.html';
            return;
        }
    }
    
    // Mostrar splash screen si no está logueado
    showSplashScreen();
}

// ===== SPLASH SCREEN =====
function showSplashScreen() {
    const splashScreen = document.getElementById('splashScreen');
    
    // Aplicar modo del sistema al splash screen
    applySystemTheme();
    
    // Simular tiempo de carga
    setTimeout(() => {
        splashScreen.classList.add('fade-out');
        
        setTimeout(() => {
            // Redirigir al login
            window.location.href = 'login/login.html';
        }, 300); // Transición más rápida
    }, 3000); // 3 segundos de splash
}

function applySystemTheme() {
    const splashScreen = document.getElementById('splashScreen');
    
    // Detectar el modo del sistema
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        // Modo oscuro
        splashScreen.style.background = 'rgba(0, 0, 0, 0.95)';
        splashScreen.style.backdropFilter = 'blur(10px)';
    } else {
        // Modo claro
        splashScreen.style.background = 'rgba(255, 255, 255, 0.95)';
        splashScreen.style.backdropFilter = 'blur(10px)';
    }
    
    // Escuchar cambios en el modo del sistema
    if (window.matchMedia) {
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function(e) {
            if (e.matches) {
                // Cambió a modo oscuro
                splashScreen.style.background = 'rgba(0, 0, 0, 0.95)';
            } else {
                // Cambió a modo claro
                splashScreen.style.background = 'rgba(255, 255, 255, 0.95)';
            }
        });
    }
}

