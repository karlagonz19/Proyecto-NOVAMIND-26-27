// Funciones que usan todas las páginas de la tienda

// Convierte símbolos especiales para que un texto nunca se ejecute como HTML
function esc(texto) {
  return String(texto).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
}

function precio(n) {
  return "RD$ " + Math.round(n).toLocaleString("en-US");
}

function buscarProducto(id) {
  return PRODUCTOS.find(p => p.id === id);
}

// ---------- Hablar con el servidor ----------
const sinBackend = location.protocol === "file:" ||
  location.hostname.endsWith("github.io") ||
  ["5500", "5501"].includes(location.port);

async function api(ruta, datos) {
  if (sinBackend) {
    throw new Error("Enciende el servidor y abre http://localhost:3001 para usar esta función.");
  }
  const opciones = datos
    ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(datos) }
    : {};

  let respuesta, resultado;
  try {
    respuesta = await fetch(ruta, opciones);
    resultado = await respuesta.json();
  } catch {
    throw new Error("No hay respuesta del servidor. Revisa que esté encendido.");
  }
  if (!respuesta.ok) throw new Error(resultado.error || "Ocurrió un error.");
  return resultado;
}

// Trae los productos desde la base de datos. Si no hay servidor, quedan los de datos.js
const productosListos = (async () => {
  if (sinBackend) return;
  try {
    const lista = await api("/api/productos");
    if (lista.length) {
      PRODUCTOS.splice(0, PRODUCTOS.length, ...lista.map(p => ({ ...p, precio: Number(p.precio) })));
    }
  } catch (error) {
    console.info("Se muestra el catálogo de respaldo:", error.message);
  }
})();

// ---------- Carrito (se guarda en el navegador) ----------
function leerCarrito() {
  try {
    const lista = JSON.parse(localStorage.getItem("carrito")) || [];
    return lista.filter(item => item.ids.every(buscarProducto));
  } catch {
    return [];
  }
}

function guardarCarrito(carrito) {
  localStorage.setItem("carrito", JSON.stringify(carrito));
  mostrarContador();
}

function agregarAlCarrito(ids, esCombo = false) {
  const carrito = leerCarrito();
  const clave = (esCombo ? "combo-" : "") + ids.join("-");
  const item = carrito.find(i => i.clave === clave);

  if (item) item.cantidad++;
  else carrito.push({ clave, ids, esCombo, cantidad: 1 });

  guardarCarrito(carrito);
  mostrarMensaje("Agregado al carrito");
}

function precioItem(item) {
  const suma = item.ids.reduce((total, id) => total + buscarProducto(id).precio, 0);
  return item.esCombo ? Math.round(suma * (1 - DESCUENTO_COMBO)) : suma;
}

function mostrarContador() {
  const total = leerCarrito().reduce((n, item) => n + item.cantidad, 0);
  document.getElementById("contador").textContent = total;
}

let temporizador;
function mostrarMensaje(texto) {
  const caja = document.getElementById("mensaje");
  caja.textContent = texto;
  caja.hidden = false;
  clearTimeout(temporizador);
  temporizador = setTimeout(() => (caja.hidden = true), 2500);
}

// ---------- Tarjeta de producto ----------
function tarjetaProducto(p) {
  const enlace = `producto.html?id=${encodeURIComponent(p.id)}`;
  return `
    <article class="producto">
      <a class="producto-foto" href="${enlace}">
        <img src="${esc(p.imagen)}" alt="${esc(p.nombre)}">
        <span class="etiqueta">${esc(p.etiqueta)}</span>
      </a>
      <div class="producto-info">
        <small>${esc(CATEGORIAS[p.categoria] || "")}</small>
        <h3><a href="${enlace}">${esc(p.nombre)}</a></h3>
        <p>${esc(p.resumen)}</p>
        <span class="precio">${precio(p.precio)}</span>
        <button class="boton azul ancho" data-agregar="${esc(p.id)}">Agregar al carrito</button>
      </div>
    </article>`;
}

document.addEventListener("click", evento => {
  const boton = evento.target.closest("[data-agregar]");
  if (boton) agregarAlCarrito([boton.dataset.agregar]);
});

// Cambia el botón "Entrar" según quién inició sesión
async function revisarSesion() {
  if (sinBackend) return;
  try {
    const { usuario } = await api("/api/yo");
    if (!usuario) return;
    const enlace = document.getElementById("enlace-cuenta");
    enlace.href = usuario.rol === "admin" ? "admin.html" : "cuenta.html";
    enlace.querySelector(".texto-cuenta").textContent = usuario.rol === "admin" ? "Panel" : "Mi cuenta";
    enlace.setAttribute("aria-label", usuario.rol === "admin" ? "Panel administrativo" : "Mi cuenta");
  } catch {
    // Sin servidor la tienda se puede seguir viendo
  }
}

productosListos.then(mostrarContador);
revisarSesion();
