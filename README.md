# BrandSpark - Estudio Creativo de Identidad Corporativa

## 1. Titulo del Proyecto y Descripcion General

**BrandSpark** es una aplicacion web enfocada en el area de Mercadeo e Identidad Corporativa. Resuelve la problematica que enfrentan los pequenos emprendimientos y negocios locales que no disponen de presupuesto para contratar agencias de publicidad y terminan eligiendo nombres genericos. La aplicacion automatiza la generacion de nombres comerciales originales y esloganes personalizados en tiempo real a partir del sector comercial y las palabras clave ingresadas por el usuario.

## 2. Tecnologias y Librerias Utilizadas

- **HTML5:** estructura semantica de la interfaz, navegacion interna y formulario accesible.
- **CSS3:** diseno responsivo con CSS Grid, variables personalizadas, degradados modernos y animaciones suaves.
- **Google Fonts:** tipografias Syne, Outfit y Plus Jakarta Sans para jerarquia visual y legibilidad.
- **JavaScript (ES6+):** logica modularizada, validaciones defensivas, manejo seguro del DOM y portapapeles mediante `navigator.clipboard`.
- **JSON (`data.json`):** catalogo estructurado de sectores comerciales, raices foneticas, plantillas de eslogan y favoritos iniciales.
- **Web Storage API (`localStorage`):** persistencia local de los favoritos.
- **Visual Studio Code + Live Server:** entorno de desarrollo y servidor HTTP local para ejecutar `fetch` sin restricciones CORS.

## 3. Estructura del Repositorio

- `index.html`: capa de presentacion con encabezado, configuracion, propuestas y favoritos.
- `style.css`: hoja de estilos responsiva y sistema de tarjetas.
- `app.js`: logica de validacion, generacion de propuestas, copiado y sincronizacion de favoritos.
- `data.json`: datos y configuracion creativa por sector.
- `README.md`: documentacion oficial del proyecto.

## 4. Instalacion y Configuracion

1. Descarga o clona el repositorio.
2. Abre la carpeta del proyecto en Visual Studio Code.
3. Instala o verifica la extension **Live Server**.
4. Haz clic derecho sobre `index.html` y selecciona **Open with Live Server**.
5. La aplicacion se abrira en `http://127.0.0.1:5500/index.html`.

## 5. Guia Rapida de Uso

1. Selecciona un sector comercial y escribe palabras clave validas.
2. Haz clic en **Generar Identidad**.
3. Copia o guarda las propuestas que prefieras.
4. Administra tus favoritos desde el panel inferior.
