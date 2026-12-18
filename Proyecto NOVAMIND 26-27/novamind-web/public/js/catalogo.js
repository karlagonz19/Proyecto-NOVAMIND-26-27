const lista = document.getElementById("lista");
const buscador = document.getElementById("buscar");
const categoria = document.getElementById("categoria");
const orden = document.getElementById("orden");

categoria.innerHTML = `<option value="">Todas las categorías</option>` +
  Object.entries(CATEGORIAS).map(([valor, nombre]) => `<option value="${valor}">${nombre}</option>`).join("");

// Si llegas desde una categoría del inicio: catalogo.html?categoria=tablets
const pedida = new URLSearchParams(location.search).get("categoria");
if (CATEGORIAS[pedida]) categoria.value = pedida;

// Quita los acentos para que "audifonos" encuentre "Audífonos"
function simple(texto) {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

function mostrar() {
  const texto = simple(buscador.value.trim());

  const resultado = PRODUCTOS.filter(p =>
    (!categoria.value || p.categoria === categoria.value) &&
    simple(p.nombre + " " + CATEGORIAS[p.categoria]).includes(texto)
  );

  if (orden.value === "menor") resultado.sort((a, b) => a.precio - b.precio);
  if (orden.value === "mayor") resultado.sort((a, b) => b.precio - a.precio);

  lista.innerHTML = resultado.map(tarjetaProducto).join("");

  document.getElementById("vacio").hidden = resultado.length > 0;
}

buscador.addEventListener("input", mostrar);
categoria.addEventListener("change", mostrar);
orden.addEventListener("change", mostrar);
productosListos.then(mostrar);
