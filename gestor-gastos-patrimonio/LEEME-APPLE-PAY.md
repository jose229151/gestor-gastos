# Gestor de Gastos — Publicación en GitHub Pages + iPhone + Apple Pay

Todos tus datos (perfiles, cuentas, patrimonio, gastos y contraseña) se guardan **100% en local en tu iPhone** (`localStorage`). GitHub solo aloja la interfaz vacía, gratis para siempre y **sin ninguna marca de agua**.

## 1. Subir la app a GitHub Pages (2 minutos)
1. Entra en **https://github.com** e inicia sesión (o crea una cuenta gratis).
2. Pulsa el **`+`** arriba a la derecha → **New repository**.
3. Pon de nombre **`gestor-gastos`**, déjalo en **Public** y pulsa **Create repository**.
4. En la pantalla siguiente pulsa el enlace **"uploading an existing file"**.
5. Arrastra estos **7 archivos** de la carpeta `gestor-gastos-patrimonio`:
   - `index.html`
   - `styles.css`
   - `app.js`
   - `manifest.json`
   - `icon.svg`
   - `apple-touch-icon.png`
   - `icon-512.png`
6. Baja y pulsa el botón verde **Commit changes**.
7. Entra en la pestaña **Settings** (arriba) → menú izquierdo **Pages**.
8. En **Branch**, cambia `None` por **`main`** (carpeta `/ (root)`) y pulsa **Save**.
9. Espera ~1 minuto y recarga esa página: arriba te aparecerá tu enlace permanente:
   `https://TU-USUARIO.github.io/gestor-gastos/`

## 2. Instalarla en tu iPhone
1. Abre `https://TU-USUARIO.github.io/gestor-gastos/` en **Safari**.
2. Pulsa **Compartir** (cuadrado con flecha hacia arriba) → **"Añadir a pantalla de inicio"** → **Añadir**.
3. ¡Listo! Te aparecerá con el icono verde de la cartera y el nombre **Gestor Gastos**, adaptada a la pantalla de tu iPhone.

## 3. Conectar el Atajo de Apple Pay (iPhone)
1. Abre la app en tu iPhone → **Ajustes (⚙)** → ** Atajo de Apple Pay**, elige tu cuenta y pulsa **"Copiar URL base"**.
2. Abre la app **Atajos** → **Automatización** → **`+`** → **Transacción**.
3. Selecciona tus tarjetas, marca **"Ejecutar inmediatamente"** → **Siguiente** → **Nueva automatización en blanco**.
4. Añade la acción **"Abrir URL"** y pega la URL rellenando `amount` con *Importe* y `merchant` con *Comercio*.
