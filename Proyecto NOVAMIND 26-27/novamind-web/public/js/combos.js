const form = document.getElementById("combo");

function llenar(select, categorias) {
  select.innerHTML = PRODUCTOS
    .filter(p => categorias.includes(p.categoria))
    .map(p => `<option value="${esc(p.id)}">${esc(p.nombre)} (${precio(p.precio)})</option>`)
    .join("");
}


function elegidos() {
  return [form.equipo.value, form.audio.value, form.accesorio.value];
}

function calcular() {
  const ids = elegidos();
  const normal = ids.reduce((total, id) => total + buscarProducto(id).precio, 0);
  const final = precioItem({ ids, esCombo: true });

  document.getElementById("total").textContent = precio(final);
  document.getElementById("ahorro").textContent =
    DESCUENTO_COMBO > 0 ? `Antes ${precio(normal)}. Ahorras ${precio(normal - final)}.` : "";

  ids.forEach((id, i) => (document.getElementById("foto" + i).src = buscarProducto(id).imagen));
}

form.addEventListener("change", calcular);
form.addEventListener("submit", evento => {
  evento.preventDefault();
  agregarAlCarrito(elegidos(), DESCUENTO_COMBO > 0);
});

productosListos.then(() => {
  llenar(form.equipo, ["laptops", "tablets"]);
  llenar(form.audio, ["audio"]);
  llenar(form.accesorio, ["accesorios", "kits"]);
  calcular();
});
