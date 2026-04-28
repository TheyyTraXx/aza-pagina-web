# 🖼️ Optimizar Imagen de Fondo

Para que tu imagen `foto.png` se vea perfecta y cargue rápido, sigue estos pasos:

## 📐 Resoluciones Recomendadas

### Para mejor rendimiento:
- **1920x1080** (Full HD) - Recomendado para la mayoría
- **2560x1440** (2K) - Si quieres más calidad
- **3840x2160** (4K) - Solo si es necesario (archivo grande)

### Tamaño de archivo:
- **Ideal**: 200-500 KB
- **Máximo**: 1-2 MB
- **Formato**: PNG o JPG

## 🛠️ Cómo Optimizar tu Imagen

### Opción 1: Online (Gratis y Fácil)
1. Ve a [TinyPNG](https://tinypng.com)
2. Sube tu `foto.png`
3. Descarga la versión optimizada
4. Reemplaza el archivo

### Opción 2: Con Photoshop/GIMP
1. Abre tu imagen
2. Redimensiona a 1920x1080
3. Exporta como:
   - **PNG**: Calidad 80-90%
   - **JPG**: Calidad 85%
4. Guarda como `foto.png` o `foto.jpg`

### Opción 3: Usar WebP (Mejor compresión)
1. Convierte tu imagen a WebP en [Squoosh](https://squoosh.app)
2. Guarda como `foto.webp`
3. Actualiza `style.css`:

```css
#imageBg {
  background-image: url('foto.webp');
  /* Fallback para navegadores antiguos */
  background-image: 
    image-set(
      url('foto.webp') type('image/webp'),
      url('foto.png') type('image/png')
    );
}
```

## 🎨 Ajustar Brillo y Contraste

Si la imagen está muy oscura o clara, ajusta en `style.css`:

```css
#imageBg {
  /* Más oscura */
  filter: brightness(0.3) contrast(1.2);
  
  /* Más clara */
  filter: brightness(0.5) contrast(1.1);
  
  /* Más contraste */
  filter: brightness(0.4) contrast(1.5);
  
  /* Desenfoque (opcional) */
  filter: brightness(0.4) contrast(1.2) blur(2px);
}
```

## 🔧 Ajustar Opacidad

En `style.css`, cambia el valor de `opacity`:

```css
#imageBg {
  /* Más visible */
  opacity: 0.4;
  
  /* Menos visible */
  opacity: 0.2;
  
  /* Muy visible */
  opacity: 0.5;
}
```

## 📱 Diferentes Imágenes por Dispositivo

Si quieres usar diferentes imágenes para móvil y escritorio:

```css
/* Móvil */
@media (max-width: 768px) {
  #imageBg {
    background-image: url('foto-mobile.png');
  }
}

/* Tablet */
@media (min-width: 769px) and (max-width: 1366px) {
  #imageBg {
    background-image: url('foto-tablet.png');
  }
}

/* Escritorio */
@media (min-width: 1367px) {
  #imageBg {
    background-image: url('foto-desktop.png');
  }
}
```

## 🎭 Efectos Adicionales

### Efecto Parallax
```css
#imageBg {
  background-attachment: fixed;
}
```

### Efecto Zoom Suave
```css
@keyframes imageBreath {
  0%, 100% { 
    transform: scale(1);
  }
  50% { 
    transform: scale(1.05);
  }
}
```

### Efecto Desenfoque Gradual
```css
#imageBg::after {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at center, transparent 0%, rgba(8,8,18,0.5) 100%);
}
```

## ⚡ Carga Rápida

### Precargar la imagen
Añade en el `<head>` de `app.html`:

```html
<link rel="preload" as="image" href="foto.png">
```

### Lazy loading (si tienes múltiples imágenes)
```html
<img src="foto.png" loading="lazy" alt="Fondo">
```

## 🎨 Colores y Filtros

### Tono azulado
```css
#imageBg {
  filter: brightness(0.4) contrast(1.2) hue-rotate(200deg);
}
```

### Tono morado (neon)
```css
#imageBg {
  filter: brightness(0.4) contrast(1.2) hue-rotate(270deg) saturate(1.5);
}
```

### Escala de grises
```css
#imageBg {
  filter: brightness(0.4) contrast(1.2) grayscale(100%);
}
```

## 📊 Verificar Rendimiento

1. Abre tu panel en el navegador
2. Presiona F12 (DevTools)
3. Ve a la pestaña "Network"
4. Recarga la página
5. Busca `foto.png` y verifica:
   - **Tamaño**: Debe ser < 1 MB
   - **Tiempo de carga**: Debe ser < 1 segundo

## ✅ Checklist

- [ ] Imagen optimizada (< 1 MB)
- [ ] Resolución adecuada (1920x1080)
- [ ] Brillo y contraste ajustados
- [ ] Opacidad correcta
- [ ] Se ve bien en móvil
- [ ] Se ve bien en tablet
- [ ] Se ve bien en escritorio
- [ ] Carga rápido (< 1 seg)

## 🆘 Problemas Comunes

### La imagen no se ve
- Verifica que `foto.png` esté en la misma carpeta que `app.html`
- Revisa la consola del navegador (F12) por errores
- Asegúrate de que el nombre sea exactamente `foto.png`

### La imagen está muy oscura
- Aumenta `brightness` en el filtro CSS
- Aumenta `opacity`

### La imagen está pixelada
- Usa una imagen de mayor resolución
- Asegúrate de que sea al menos 1920x1080

### La imagen carga lento
- Optimiza con TinyPNG
- Reduce la resolución
- Considera usar WebP

---

**¿Necesitas más ayuda?** Ajusta los valores en `style.css` hasta que se vea perfecto.
