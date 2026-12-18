// Copia de respaldo del catálogo: se usa solo si el servidor o la base de datos no responden.
// Con el servidor encendido, los productos salen de SQL Server.

const DESCUENTO_COMBO = 0.10; // 0.10 es 10 %. Pon 0 si no quieres descuento.

const CATEGORIAS = {
  laptops: "Laptops",
  tablets: "Tablets",
  audio: "Audífonos",
  accesorios: "Accesorios",
  kits: "Kits de estudio",
};

const PRODUCTOS = [
  {"id": "lapacad", "nombre": "Laptop Académica Pro", "categoria": "laptops", "precio": 24990, "imagen": "assets/img/laptop2.webp", "etiqueta": "Popular", "resumen": "Tu aliada para clases, tareas y proyectos de cada día."},
  {"id": "tabplus", "nombre": "Tablet Estudio Plus", "categoria": "tablets", "precio": 12500, "imagen": "assets/img/tablet2.webp", "etiqueta": "Con lápiz", "resumen": "Toma apuntes, subraya lecturas y dibuja tus esquemas."},
  {"id": "audfocus", "nombre": "Audífonos Focus", "categoria": "audio", "precio": 4200, "imagen": "assets/img/hpcream.webp", "etiqueta": "Favorito", "resumen": "Almohadillas amplias para concentrarte durante horas."},
  {"id": "kitsmart", "nombre": "Kit Escritorio Smart", "categoria": "kits", "precio": 3800, "imagen": "assets/img/kit.webp", "etiqueta": "Kit", "resumen": "Soporte, teclado, mouse y cuaderno para tu escritorio."},
  {"id": "lap15", "nombre": "Laptop Pro 15″", "categoria": "laptops", "precio": 56500, "imagen": "assets/img/laptopnavy.webp", "etiqueta": "Para programar", "resumen": "Más espacio para código, diseño y varias ventanas."},
  {"id": "tab8", "nombre": "Tablet Compacta 8″", "categoria": "tablets", "precio": 8900, "imagen": "assets/img/tabletmini.webp", "etiqueta": "Compacta", "resumen": "Tus libros y videos de clase en un tamaño pequeño."},
  {"id": "audazul", "nombre": "Audífonos Enfoque Azul", "categoria": "audio", "precio": 4950, "imagen": "assets/img/headphones.webp", "etiqueta": "Inalámbricos", "resumen": "Diseño sobre la oreja en color azul intenso."},
  {"id": "audmini", "nombre": "Audífonos Mini", "categoria": "audio", "precio": 2750, "imagen": "assets/img/earbuds.webp", "etiqueta": "De bolsillo", "resumen": "Pequeños y con estuche, para clases virtuales."},
  {"id": "duo", "nombre": "Teclado y Mouse Claros", "categoria": "accesorios", "precio": 2900, "imagen": "assets/img/kbm.webp", "etiqueta": "Combo", "resumen": "Un par cómodo para escribir trabajos largos."},
  {"id": "teclado", "nombre": "Teclado Compacto", "categoria": "accesorios", "precio": 3400, "imagen": "assets/img/keyboard.webp", "etiqueta": "Ahorra espacio", "resumen": "Deja sitio en tu escritorio para el cuaderno."},
  {"id": "mouse", "nombre": "Mouse Inalámbrico", "categoria": "accesorios", "precio": 1150, "imagen": "assets/img/mouse.webp", "etiqueta": "Básico útil", "resumen": "Más precisión que el panel táctil de la laptop."},
  {"id": "hub", "nombre": "Adaptador USB-C 5 en 1", "categoria": "accesorios", "precio": 1890, "imagen": "assets/img/hub.webp", "etiqueta": "Conectividad", "resumen": "Conecta memorias, mouse y proyector."},
];
