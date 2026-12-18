// Tabla con búsqueda, filtro y paginación.
// Cada página admin indica cuál lista usa con <body data-lista="...">

const COLUMNAS = {
  clientes: [["id", "N.º"], ["nombre", "Nombre"], ["correo", "Correo"], ["ciudad", "Ciudad"], ["carrera", "Carrera"], ["pedidos", "Pedidos", "numero"], ["comprado", "Total comprado", "dinero"]],
  pedidos: [["id", "Pedido"], ["cliente", "Cliente"], ["fecha", "Fecha", "fecha"], ["estado", "Estado", "chip"], ["unidades", "Unidades", "numero"], ["total", "Total", "dinero"]],
  productos: [["id", "N.º"], ["nombre", "Producto"], ["categoria", "Categoría"], ["precio", "Precio", "dinero"], ["stock", "Existencia", "stock"], ["vendidos", "Vendidos", "numero"]],
  ventas: [["id", "Factura"], ["pedido", "Pedido"], ["cliente", "Cliente"], ["fecha", "Fecha", "fecha"], ["metodo", "Método de pago", "chip"], ["total", "Total", "dinero"]],
  usuarios: [["id", "N.º"], ["nombre", "Nombre completo"], ["correo", "Correo"], ["carrera", "Carrera"], ["rol", "Rol", "chip"], ["fecha", "Registro", "fecha"]],
  suscriptores: [["id", "N.º"], ["correo", "Correo"], ["fecha", "Fecha", "fecha"]],
};

const lista = document.body.dataset.lista;
const columnas = COLUMNAS[lista];
const form = document.getElementById("controles");
let pagina = 1;
let pedido = 0;

function celda(fila, [clave, , tipo]) {
  const valor = fila[clave];
  if (tipo === "dinero") return `<td class="numero">${dinero(valor)}</td>`;
  if (tipo === "numero") return `<td class="numero">${esc(valor)}</td>`;
  if (tipo === "fecha") return `<td>${esc(fecha(valor))}</td>`;
  if (tipo === "chip") return `<td><span class="chip ${esc(valor)}">${esc(valor)}</span></td>`;
  if (tipo === "stock") return `<td class="numero">${valor < 5 ? `<span class="chip bajo">Poco: ${esc(valor)}</span>` : esc(valor)}</td>`;
  return `<td>${esc(valor)}</td>`;
}

async function cargar() {
  const numero = ++pedido;
  const parametros = new URLSearchParams(new FormData(form));
  parametros.set("pagina", pagina);
  avisar("Cargando datos...");

  try {
    const datos = await pedir(`/api/admin/${lista}?${parametros}`);
    if (numero !== pedido) return;
    pagina = datos.pagina;

    // Llena el filtro con los valores reales de la base de datos (solo la primera vez)
    const filtro = form.filtro;
    if (filtro && filtro.options.length === 1) {
      datos.opciones.forEach(valor => filtro.add(new Option(valor, valor)));
    }

    document.querySelector("#tabla tbody").innerHTML = datos.filas.length
      ? datos.filas.map(f => `<tr>${columnas.map(c => celda(f, c)).join("")}</tr>`).join("")
      : `<tr><td colspan="${columnas.length}">No hay resultados. Prueba con otra búsqueda.</td></tr>`;

    const desde = datos.total ? (datos.pagina - 1) * datos.porPagina + 1 : 0;
    const hasta = Math.min(datos.pagina * datos.porPagina, datos.total);
    document.getElementById("conteo").textContent =
      `Mostrando ${desde} a ${hasta} de ${datos.total} (página ${datos.pagina} de ${datos.paginas})`;
    mostrarPaginas(datos.pagina, datos.paginas);
    avisar("");
  } catch (error) {
    if (numero === pedido) avisar(error.message, true);
  }
}

function mostrarPaginas(actual, total) {
  const boton = (texto, destino, activo = true) =>
    `<button type="button" data-pagina="${destino}" ${destino === actual && !isNaN(texto) ? 'aria-current="page"' : ""} ${activo ? "" : "disabled"}>${texto}</button>`;

  // Muestra como máximo 5 números alrededor de la página actual
  const inicio = Math.max(1, Math.min(actual - 2, total - 4));
  const numeros = [];
  for (let n = inicio; n <= Math.min(total, inicio + 4); n++) numeros.push(boton(n, n));

  document.getElementById("paginas").innerHTML =
    boton("Primera", 1, actual > 1) +
    boton("Anterior", actual - 1, actual > 1) +
    numeros.join("") +
    boton("Siguiente", actual + 1, actual < total) +
    boton("Última", total, actual < total);
}

document.getElementById("paginas").addEventListener("click", evento => {
  const boton = evento.target.closest("[data-pagina]");
  if (!boton) return;
  pagina = Number(boton.dataset.pagina);
  cargar();
});

// Al cambiar la búsqueda o un filtro, vuelve a la primera página
let espera;
form.addEventListener("input", evento => {
  clearTimeout(espera);
  espera = setTimeout(() => { pagina = 1; cargar(); }, evento.target.name === "buscar" ? 350 : 0);
});
form.addEventListener("submit", evento => evento.preventDefault());

document.querySelector("#tabla thead").innerHTML =
  `<tr>${columnas.map(([, titulo, tipo]) =>
    `<th scope="col" class="${["numero", "dinero", "stock"].includes(tipo) ? "numero" : ""}">${titulo}</th>`).join("")}</tr>`;

iniciarPanel().then(permitido => permitido && cargar());
