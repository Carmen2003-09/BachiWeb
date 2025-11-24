// BachiWeb - Login JavaScript
// Funcionalidad para la pantalla de login

document.addEventListener('DOMContentLoaded', function() {
    // Inicializar funcionalidad del login
    initLoginFunctionality();
});

function initLoginFunctionality() {
    const loginForm = document.getElementById('loginForm');
    
    // Handle form submission
    loginForm.addEventListener('submit', function(e) {
        e.preventDefault();
        handleLogin();
    });
}

function handleLogin() {
    const userName = document.getElementById('userName').value.trim();
    
    // Validación básica
    if (!userName) {
        showNotification('Por favor, ingresa tu nombre', 'warning');
        return;
    }
    
    if (userName.length < 2) {
        showNotification('El nombre debe tener al menos 2 caracteres', 'warning');
        return;
    }
    
    // Guardar nombre del usuario
    localStorage.setItem('bachiweb_user', JSON.stringify({
        name: userName,
        remember: true
    }));
    
    // Redirigir a la página principal
    window.location.href = '../pagina_principal/pp.html';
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

