# NovaMind Shop (tienda + panel administrativo)

## Cómo encenderlo (PowerShell)
1. Extrae el zip en una carpeta NUEVA (así no queda el node_modules viejo que falló).
2. En SQL Server Management Studio abre `base-de-datos/novamind.sql` y presiona F5.
   Trabaja sobre TU base NovaMind. No toca tus datos: solo crea 2 tablas nuevas (UsuarioWeb y SuscriptorWeb).
3. En la carpeta del proyecto:
   npm.cmd install
   npm.cmd run crear-admin -- tucorreo@ejemplo.com tuclave123
   npm.cmd start
4. Abre http://localhost:3001 . Inicia sesión con ese correo y entrarás al panel administrativo.

Necesitas "ODBC Driver 17 o 18 for SQL Server". Si tu servidor no es .\SQLEXPRESS, cambia DB_SERVER en db.js.

## Dónde cambiar cosas
- Colores y letras: public/css/estilos.css (variables al inicio) y public/css/admin.css
- Panel: public/admin*.html, public/js/admin-resumen.js (indicadores/gráfico), admin-tabla.js (tablas con paginación)
- Consultas SQL (SUM, COUNT, GROUP BY): dashboard.js y listas.js (todas con parámetros)
- Productos de respaldo: public/js/datos.js

## Nota
El panel muestra tus datos reales de NovaMind. Los servicios de la portada (garantía, financiamiento, etc.) confírmalos antes de publicar.
