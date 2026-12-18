const contenedor = document.getElementById("items");

function mostrarCarrito() {
  const carrito = leerCarrito();
  const resumen = document.getElementById("resumen");
  resumen.hidden = carrito.length === 0;

  if (carrito.length === 0) {
    contenedor.innerHTML = `<p>Tu carrito está vacío. <a class="enlace" href="catalogo.html">Ver el catálogo</a></p>`;
    return;
  }

  contenedor.innerHTML = carrito.map((item, i) => {
    const primero = buscarProducto(item.ids[0]);
    const nombre = item.esCombo
      ? "Combo: " + item.ids.map(id => esc(buscarProducto(id).nombre)).join(", ")
      : esc(primero.nombre);

    return `
      <div class="fila">
        <img src="${esc(primero.imagen)}" alt="">
        <div><h3>${nombre}</h3><p>${precio(precioItem(item))} cada uno</p></div>
        <div class="cantidad">
          <button data-i="${i}" data-cambio="-1" aria-label="Quitar uno">-</button>
          <span>${item.cantidad}</span>
          <button data-i="${i}" data-cambio="1" aria-label="Agregar uno">+</button>
        </div>
      </div>`;
  }).join("");

  const total = carrito.reduce((suma, item) => suma + precioItem(item) * item.cantidad, 0);
  document.getElementById("total").textContent = precio(total);
}

contenedor.addEventListener("click", evento => {
  const boton = evento.target.closest("[data-cambio]");
  if (!boton) return;

  const carrito = leerCarrito();
  const i = Number(boton.dataset.i);
  carrito[i].cantidad += Number(boton.dataset.cambio);
  if (carrito[i].cantidad < 1) carrito.splice(i, 1);

  guardarCarrito(carrito);
  mostrarCarrito();
});

document.getElementById("vaciar").addEventListener("click", () => {
  guardarCarrito([]);
  mostrarCarrito();
});

productosListos.then(mostrarCarrito);
