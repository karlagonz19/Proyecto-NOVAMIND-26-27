// Pestañas de productos en la página de inicio
const GRUPOS = {
  ti: ["lapacad", "tabplus", "audfocus", "kitsmart"],
  estudiar: ["lapacad", "tab8", "audmini", "hub"],
  crear: ["lap15", "tabplus", "duo", "mouse"],
  concentrarte: ["audfocus", "audazul", "teclado", "kitsmart"],
};

function mostrarGrupo(nombre) {
  document.getElementById("destacados").innerHTML =
    GRUPOS[nombre].map(buscarProducto).filter(Boolean).map(tarjetaProducto).join("");
  document.querySelectorAll("[data-grupo]").forEach(b =>
    b.setAttribute("aria-pressed", b.dataset.grupo === nombre));
}

productosListos.then(() => {
  document.getElementById("total-productos").textContent = PRODUCTOS.length;
  mostrarGrupo("ti");
  document.querySelectorAll("[data-grupo]").forEach(boton =>
    boton.addEventListener("click", () => mostrarGrupo(boton.dataset.grupo)));
});
