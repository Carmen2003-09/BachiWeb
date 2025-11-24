# BachiWeb - Detector de Baches

## 📱 Estructura del Proyecto

Este proyecto implementa una aplicación web con tres pantallas principales:

### 🔄 Flujo de Navegación
1. **Splash Screen** (3 segundos) → 
2. **Login** → 
3. **Página Principal**

## 📁 Estructura de Archivos

```
BachiWeb/
├── index.html              # Splash screen con redirecciones
├── login/
│   └── login.html         # Pantalla de login
├── pagina_principal/
│   └── pp.html            # Página principal con mapa
├── css/
│   └── main.css           # Estilos para todas las pantallas
├── js/
│   ├── main.js            # Lógica del splash screen
│   ├── login.js           # Lógica del login
│   └── pp.js              # Lógica de la página principal
├── extra/
│   └── logo.png           # Logo del proyecto
└── README.md              # Este archivo
```

## 🎨 Pantallas Implementadas

### 1. Splash Screen (`index.html`)
- **Duración**: 3 segundos
- **Elementos**: Logo de BachiWeb ocupando toda la pantalla con efectos de brillo
- **Fondo**: Se adapta automáticamente al modo oscuro/claro del sistema del usuario
- **Funcionalidad**: Redirección automática al login

### 2. Login Screen (`login/login.html`)
- **Elementos**: 
  - Formulario simplificado con campo de nombre
  - Botón "Continuar"
  - Logo de BachiWeb
- **Validación**: Nombre mínimo 2 caracteres
- **Funcionalidad**: 
  - Guardado del nombre del usuario
  - Persistencia de sesión con localStorage
  - Redirección a página principal

### 3. Página Principal (`pagina_principal/pp.html`)
- **Elementos**:
  - Navbar con saludo personalizado y botón de logout
  - Hero section con estadísticas
  - Mapa interactivo de Bosques del Peñar con marcadores de baches
  - Sección de reportes
  - Footer con información de contacto
- **Funcionalidades**:
  - Marcadores interactivos en el mapa
  - Contadores animados
  - Efectos de parallax
  - Scroll suave
  - Notificaciones

## 🚀 Funcionalidades Principales

### Autenticación
- Login simplificado con solo nombre
- Persistencia automática de sesión
- Logout con confirmación
- Verificación automática de sesión al cargar
- Saludo personalizado en el navbar

### Interactividad
- Marcadores de baches clickeables en el mapa
- Modales informativos para cada tipo de bache
- Botones de contacto funcionales (teléfono, email, WhatsApp)
- Animaciones suaves y efectos visuales

### Responsive Design
- Diseño adaptable a dispositivos móviles
- Breakpoints para tablet y móvil
- Navegación colapsable en móviles

## 🎯 Cómo Usar

1. **Abrir la aplicación**: Abre `index.html` en tu navegador
2. **Splash Screen**: Espera 3 segundos para que redirija automáticamente al login
3. **Login**: 
   - Nombre: ingresa tu nombre completo (mínimo 2 caracteres)
   - Haz clic en "Continuar" para acceder a la página principal
4. **Página Principal**: Explora el mapa, reporta baches, usa las funciones de contacto

### 📂 Navegación entre Archivos:
- **Splash**: `index.html` → redirige a `login/login.html`
- **Login**: `login/login.html` → redirige a `pagina_principal/pp.html`
- **Logout**: `pagina_principal/pp.html` → redirige a `login/login.html`

## 🔧 Personalización

### Cambiar duración del splash:
```javascript
// En js/main.js, línea 48
}, 3000); // Cambiar 3000 por los milisegundos deseados
```

### Modificar validación de nombre:
```javascript
// En js/main.js, función handleLogin()
if (userName.length < 2) {
    showNotification('El nombre debe tener al menos 2 caracteres', 'warning');
    return;
}
```

### Agregar más marcadores al mapa:
```html
<!-- En index.html, dentro de .mapa-container -->
<div class="marcador bajo" style="top: 40%; left: 55%;" data-bs-toggle="tooltip" title="Bache de Bajo Riesgo">
    <i class="bi bi-circle-fill"></i>
</div>
```

## 📱 Tecnologías Utilizadas

- **HTML5**: Estructura semántica
- **CSS3**: Estilos modernos con variables CSS y animaciones
- **JavaScript ES6+**: Lógica de navegación y funcionalidades
- **Bootstrap 5**: Framework CSS para componentes y grid
- **Bootstrap Icons**: Iconografía
- **Google Fonts**: Tipografía (Inter)

## 🎨 Características de Diseño

- **Paleta de Colores**: Basada en el logo de BachiWeb
  - Azul principal: `#0066cc` (color del logo)
  - Verde: `#22c55e` (hierba del logo)
  - Amarillo: `#fbbf24` (carretera del logo)
  - Rojo: `#ef4444` (signo de exclamación)
  - Azul cielo: `#1e40af` (cielo del logo)
- **Modo Adaptativo**: El splash screen se adapta automáticamente al modo oscuro/claro del sistema
- **Gradientes**: Fondos con gradientes modernos usando la paleta del logo
- **Glassmorphism**: Efectos de cristal en tarjetas
- **Animaciones**: Transiciones suaves y efectos de brillo
- **Responsive**: Adaptable a todos los dispositivos
- **Accesibilidad**: Contraste adecuado y navegación por teclado

## 🔮 Próximas Funcionalidades

- [ ] Sistema de registro de usuarios
- [ ] Recuperación de contraseña
- [ ] Panel de administración
- [ ] API real para datos de baches
- [ ] Geolocalización automática
- [ ] Notificaciones push
- [ ] Modo oscuro

## 📞 Soporte

Para reportar problemas o sugerencias, contacta a través de:
- Email: reportes@pachuca.gob.mx
- Teléfono: 771-123-4567
- WhatsApp: 771-987-6543

---

**BachiWeb** - Detector Inteligente de Baches para Bosques del Peñar
