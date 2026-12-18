// Resumen: indicadores, gráficos y tablas que cambian según los filtros

const form = document.getElementById("filtros");
const caja = document.getElementById("grafico");
let datos = null;
let pedido = 0; // sirve para ignorar respuestas viejas

async function cargar() {
  const { desde, hasta, categoria } = Object.fromEntries(new FormData(form));

  // Validar antes de preguntar al servidor
  if (datos && (!desde || !hasta)) return avisar("Completa las dos fechas.", true);
  if (desde && hasta && desde > hasta) return avisar("La fecha inicial no puede ser posterior a la final.", true);

  const numero = ++pedido;
  avisar("Cargando datos...");
  try {
    const parametros = new URLSearchParams({ desde, hasta, categoria });
    const respuesta = await pedir("/api/dashboard?" + parametros);
    if (numero !== pedido) return;
    datos = respuesta;

    if (form.categoria.options.length === 1) {
      datos.categorias.forEach(c => form.categoria.add(new Option(c.nombre, c.id)));
    }
    form.desde.value = datos.desde;
    form.hasta.value = datos.hasta;

    mostrarIndicadores();
    dibujarGrafico();
    mostrarCategorias();
    mostrarTablas();
    avisar(`Mostrando del ${fecha(datos.desde)} al ${fecha(datos.hasta)}.`);
  } catch (error) {
    if (numero === pedido) avisar(error.message, true);
  }
}

function mostrarIndicadores() {
  const i = datos.indicadores;
  const g = datos.generales;
  const tarjetas = [
    ["Ventas del día", dinero(i.ventasDia), `Día ${fecha(datos.hasta)}`],
    ["Total del período", dinero(i.ventas), "Suma de las ventas facturadas"],
    ["Número de pedidos", i.pedidos, "Pedidos facturados"],
    ["Ticket promedio", dinero(i.ticket), "Total entre número de pedidos"],
    ["Unidades vendidas", i.unidades, "Artículos"],
    ["Clientes", g.clientes, "Total registrado en la tienda"],
    ["Productos", g.productos, `${g.pocoStock} con menos de 5 unidades`],
  ];
  document.getElementById("indicadores").innerHTML = tarjetas.map(([titulo, valor, nota], n) => `
    <article class="indicador ${n < 2 ? "principal" : ""}">
      <h2>${titulo}</h2><strong>${valor}</strong><p>${nota}</p>
    </article>`).join("");
}

// Prepara un valor por cada día (o por cada mes si el período es largo)
function serie() {
  const ventas = new Map(datos.porDia.map(f => [f.fecha, Number(f.total)]));
  const dias = [];
  for (let d = new Date(datos.desde + "T00:00:00Z"); d.toISOString().slice(0, 10) <= datos.hasta; d.setUTCDate(d.getUTCDate() + 1)) {
    const clave = d.toISOString().slice(0, 10);
    dias.push({ clave, total: ventas.get(clave) || 0 });
  }
  if (dias.length <= 62) {
    return { unidad: "día", puntos: dias.map(d => ({ corto: fecha(d.clave).slice(0, 5), largo: fecha(d.clave), total: d.total })) };
  }
  const meses = new Map();
  dias.forEach(d => meses.set(d.clave.slice(0, 7), (meses.get(d.clave.slice(0, 7)) || 0) + d.total));
  return { unidad: "mes", puntos: [...meses].map(([m, total]) => ({ corto: fecha(m), largo: fecha(m), total })) };
}

// Redondea el tope del eje a un número fácil de leer
function tope(maximo) {
  if (maximo <= 0) return 1000;
  const base = 10 ** Math.floor(Math.log10(maximo));
  return [1, 2, 2.5, 5, 10].map(m => m * base).find(v => v >= maximo);
}

function dibujarGrafico() {
  const { unidad, puntos } = serie();
  document.getElementById("titulo-grafico").textContent = `Ventas por ${unidad} (RD$)`;

  const ancho = Math.max(caja.clientWidth, 280), alto = 280;
  const izq = 56, abajo = 26, arriba = 12;
  const maximo = tope(Math.max(...puntos.map(p => p.total)));
  const paso = (ancho - izq - 8) / puntos.length;
  const barra = Math.min(Math.max(paso - 2, 1), 28);
  const y = v => arriba + (alto - arriba - abajo) * (1 - v / maximo);
  const cada = Math.ceil(puntos.length / Math.floor((ancho - izq) / 52)); // etiquetas que caben

  const lineas = [0, .25, .5, .75, 1].map(f => {
    const v = maximo * f;
    const texto = v >= 1000 ? `${+(v / 1000).toFixed(1)} mil` : v;
    return `<line class="rejilla" x1="${izq}" x2="${ancho}" y1="${y(v)}" y2="${y(v)}"/>
            <text class="eje" x="${izq - 8}" y="${y(v) + 4}" text-anchor="end">${texto}</text>`;
  }).join("");

  const columnas = puntos.map((p, n) => {
    const x = izq + n * paso + (paso - barra) / 2;
    const h = y(0) - y(p.total);
    const r = Math.min(4, barra / 2, h);
    const forma = `M${x} ${y(0)} V${y(p.total) + r} Q${x} ${y(p.total)} ${x + r} ${y(p.total)}
      H${x + barra - r} Q${x + barra} ${y(p.total)} ${x + barra} ${y(p.total) + r} V${y(0)} Z`;
    const etiqueta = n % cada === 0
      ? `<text class="eje" x="${x + barra / 2}" y="${alto - 8}" text-anchor="middle">${p.corto}</text>` : "";
    return `<g tabindex="0" data-n="${n}" role="img" aria-label="${p.largo}: ${dinero(p.total)}">
      <rect class="zona" x="${izq + n * paso}" y="0" width="${paso}" height="${alto - abajo}"/>
      <path class="columna" d="${forma}"/>${etiqueta}</g>`;
  }).join("");

  caja.innerHTML = `<svg viewBox="0 0 ${ancho} ${alto}" aria-label="Gráfico de ventas">${lineas}${columnas}</svg>
    <div class="globo" hidden></div>`;

  // Muestra el valor exacto al pasar el mouse o usar el teclado
  const globo = caja.querySelector(".globo");
  caja.querySelectorAll("g").forEach(g => {
    const mostrar = () => {
      const n = Number(g.dataset.n);
      globo.textContent = `${puntos[n].largo}: ${dinero(puntos[n].total)}`;
      globo.hidden = false;
      const centro = izq + n * paso + paso / 2;
      globo.style.left = Math.min(Math.max(centro, 90), ancho - 90) + "px";
    };
    g.addEventListener("pointerenter", mostrar);
    g.addEventListener("focus", mostrar);
    g.addEventListener("pointerleave", () => (globo.hidden = true));
    g.addEventListener("blur", () => (globo.hidden = true));
  });

  llenarTabla("tabla-grafico", puntos.map(p => [p.largo, dinero(p.total)]), [1]);
}

function mostrarCategorias() {
  const lista = datos.porCategoria;
  const mayor = Math.max(...lista.map(c => Number(c.total)), 1);
  document.getElementById("por-categoria").innerHTML = lista.length
    ? lista.map(c => `<li><div><span>${esc(c.categoria)}</span><strong>${dinero(c.total)}</strong></div>
        <div class="pista"><span style="width:${(c.total / mayor) * 100}%"></span></div></li>`).join("")
    : "<li>No hay ventas en este período.</li>";
}

// Rellena el cuerpo de una tabla. "numeros" indica las columnas alineadas a la derecha
function llenarTabla(id, filas, numeros) {
  const columnas = document.querySelectorAll(`#${id} thead th`).length;
  document.querySelector(`#${id} tbody`).innerHTML = filas.length
    ? filas.map(f => `<tr>${f.map((v, n) => `<td class="${numeros.includes(n) ? "numero" : ""}">${esc(v)}</td>`).join("")}</tr>`).join("")
    : `<tr><td colspan="${columnas}">No hay datos en este período.</td></tr>`;
}

function mostrarTablas() {
  llenarTabla("mas-vendidos", datos.masVendidos.map(p => [p.producto, p.unidades, dinero(p.total)]), [1, 2]);
  llenarTabla("ultimas", datos.ultimas.map(v => ["#" + v.factura, fecha(v.fecha), v.cliente, dinero(v.total)]), [3]);
  llenarTabla("estados", datos.estados.map(e => [e.estado, e.cantidad]), [1]);
}

form.addEventListener("change", cargar);
form.addEventListener("submit", evento => { evento.preventDefault(); cargar(); });
document.getElementById("restablecer").addEventListener("click", () => {
  form.reset();
  datos = null;
  cargar();
});

let espera;
window.addEventListener("resize", () => {
  clearTimeout(espera);
  espera = setTimeout(() => datos && dibujarGrafico(), 200);
});

iniciarPanel().then(permitido => permitido && cargar());
