// Página de detalle: producto.html?id=lapacad
productosListos.then(() => {
  const p = buscarProducto(new URLSearchParams(location.search).get("id"));
  const caja = document.getElementById("detalle");

  if (!p) {
    caja.innerHTML = `<p>No encontramos ese producto. <a class="enlace" href="catalogo.html">Volver al catálogo</a></p>`;
    return;
  }
  document.title = p.nombre + " | NovaMind Shop";
  caja.innerHTML = `
    <div class="detalle-foto"><img src="${esc(p.imagen)}" alt="${esc(p.nombre)}"></div>
    <div class="detalle-info">
      <span class="etiqueta">${esc(p.etiqueta)}</span>
      <h1>${esc(p.nombre)}</h1>
      <p>${esc(p.resumen)}</p>
      <p class="precio">${precio(p.precio)}</p>
      <button class="boton azul" data-agregar="${esc(p.id)}">Agregar al carrito</button>
    </div>`;
});
