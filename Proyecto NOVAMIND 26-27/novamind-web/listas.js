// Tablas del panel administrativo, con búsqueda, filtro y paginación
const express = require("express");
const { getPool, sql } = require("./db");

const router = express.Router();

// Cada lista dice qué columnas trae, de dónde, dónde busca y cómo se ordena.
// Estos textos son fijos: lo que escribe el usuario entra solo como parámetro.
const LISTAS = {
  clientes: {
    columnas: `c.ID_Cliente AS id, CONCAT(c.Nombre, ' ', c.Apellido) AS nombre,
      COALESCE(u.Correo, '') AS correo, COALESCE(ci.Nombre, '') AS ciudad, COALESCE(u.Carrera, '') AS carrera,
      (SELECT COUNT(*) FROM dbo.Pedido pe WHERE pe.ID_Cliente = c.ID_Cliente) AS pedidos,
      (SELECT COALESCE(SUM(f.Monto), 0) FROM dbo.Factura f
         INNER JOIN dbo.Pedido pe ON pe.ID_Pedido = f.ID_Pedido
        WHERE pe.ID_Cliente = c.ID_Cliente) AS comprado`,
    desde: `dbo.Clientes c
      LEFT JOIN dbo.Usuario u ON u.ID_Usuario = c.ID_Usuario
      LEFT JOIN dbo.Ciudad ci ON ci.ID_Ciudad = c.ID_Ciudad`,
    busca: "CONCAT(c.Nombre, ' ', c.Apellido, ' ', COALESCE(u.Correo, ''), ' ', COALESCE(u.Carrera, ''), ' ', COALESCE(ci.Nombre, ''))",
    orden: "c.ID_Cliente",
  },
  pedidos: {
    columnas: `pe.ID_Pedido AS id, CONCAT(c.Nombre, ' ', c.Apellido) AS cliente,
      CONVERT(char(10), pe.Fecha_pedido, 23) AS fecha, pe.estado_pedido AS estado,
      (SELECT COALESCE(SUM(d.Cantidad), 0) FROM dbo.Detalle_pedido d WHERE d.ID_Pedido = pe.ID_Pedido) AS unidades,
      (SELECT COALESCE(SUM(d.Cantidad * d.Precio_Unitario), 0) FROM dbo.Detalle_pedido d WHERE d.ID_Pedido = pe.ID_Pedido) AS total`,
    desde: "dbo.Pedido pe INNER JOIN dbo.Clientes c ON c.ID_Cliente = pe.ID_Cliente",
    busca: "CONCAT(pe.ID_Pedido, ' ', c.Nombre, ' ', c.Apellido)",
    filtro: "pe.estado_pedido",
    opciones: "SELECT DISTINCT estado_pedido AS valor FROM dbo.Pedido WHERE estado_pedido IS NOT NULL ORDER BY valor",
    orden: "pe.Fecha_pedido DESC, pe.ID_Pedido DESC",
  },
  productos: {
    columnas: `p.ID_Producto AS id, p.Nombre AS nombre, c.Nombre AS categoria,
      p.Precio AS precio, p.Stock AS stock,
      (SELECT COALESCE(SUM(d.Cantidad), 0) FROM dbo.Detalle_factura d
        WHERE d.ID_Producto = p.ID_Producto) AS vendidos`,
    desde: "dbo.Producto p INNER JOIN dbo.Categoria c ON c.ID_Categoria = p.ID_Categoria",
    busca: "p.Nombre",
    filtro: "c.Nombre",
    opciones: "SELECT Nombre AS valor FROM dbo.Categoria ORDER BY Nombre",
    orden: "p.ID_Producto",
  },
  ventas: {
    columnas: `f.ID_Factura AS id, f.ID_Pedido AS pedido, CONCAT(c.Nombre, ' ', c.Apellido) AS cliente,
      CONVERT(char(10), f.Fecha_Factura, 23) AS fecha, COALESCE(m.Descripcion, 'Sin dato') AS metodo, f.Monto AS total`,
    desde: `dbo.Factura f
      INNER JOIN dbo.Pedido pe ON pe.ID_Pedido = f.ID_Pedido
      INNER JOIN dbo.Clientes c ON c.ID_Cliente = pe.ID_Cliente
      LEFT JOIN dbo.Metodo_pago m ON m.ID_Metodo_pago = pe.ID_Metodo_pago`,
    busca: "CONCAT(f.ID_Factura, ' ', c.Nombre, ' ', c.Apellido)",
    filtro: "COALESCE(m.Descripcion, 'Sin dato')",
    opciones: "SELECT Descripcion AS valor FROM dbo.Metodo_pago ORDER BY Descripcion",
    orden: "f.Fecha_Factura DESC, f.ID_Factura DESC",
  },
  usuarios: {
    // La contraseña (aunque esté cifrada) nunca se envía
    columnas: `u.ID_Usuario AS id, u.Nombre_Completo AS nombre, u.Correo AS correo,
      u.Carrera AS carrera, u.Rol AS rol, CONVERT(char(10), u.Fecha_Registro, 23) AS fecha`,
    desde: "dbo.UsuarioWeb u",
    busca: "CONCAT(u.Nombre_Completo, ' ', u.Correo, ' ', u.Carrera)",
    filtro: "u.Rol",
    opciones: "SELECT 'cliente' AS valor UNION SELECT 'admin'",
    orden: "u.ID_Usuario DESC",
  },
  suscriptores: {
    columnas: "s.ID_Suscriptor AS id, s.Correo AS correo, CONVERT(char(10), s.Fecha, 23) AS fecha",
    desde: "dbo.SuscriptorWeb s",
    busca: "s.Correo",
    orden: "s.ID_Suscriptor DESC",
  },
};

// GET /api/admin/clientes?pagina=2&porPagina=10&buscar=ana&filtro=
router.get("/:lista", async (req, res) => {
  const nombre = req.params.lista;
  if (!Object.hasOwn(LISTAS, nombre)) {
    return res.status(404).json({ error: "Esa lista no existe." });
  }
  const lista = LISTAS[nombre];

  let pagina = Number(req.query.pagina || 1);
  const porPagina = Number(req.query.porPagina || 10);
  const buscar = String(req.query.buscar || "").trim();
  const filtro = String(req.query.filtro || "");

  if (!Number.isInteger(pagina) || pagina < 1 || pagina > 100000) {
    return res.status(400).json({ error: "La página no es válida." });
  }
  if (![5, 10, 20].includes(porPagina)) {
    return res.status(400).json({ error: "Solo se pueden ver 5, 10 o 20 filas." });
  }
  if (buscar.length > 60 || filtro.length > 40) {
    return res.status(400).json({ error: "La búsqueda es demasiado larga." });
  }

  // %, _ y [ tienen un significado especial en LIKE: aquí se buscan como texto
  const patron = "%" + buscar.replace(/[[%_]/g, "[$&]") + "%";
  const donde = `WHERE ${lista.busca} LIKE @patron` +
    (lista.filtro ? ` AND (@filtro = N'' OR ${lista.filtro} = @filtro)` : "");

  try {
    const pool = await getPool();
    const pedir = () => pool.request()
      .input("patron", sql.NVarChar(200), patron)
      .input("filtro", sql.NVarChar(40), filtro);

    const conteo = await pedir().query(`SELECT COUNT(*) AS total FROM ${lista.desde} ${donde}`);
    const total = conteo.recordset[0].total;
    const paginas = Math.max(1, Math.ceil(total / porPagina));
    pagina = Math.min(pagina, paginas);

    const datos = await pedir()
      .input("salto", sql.Int, (pagina - 1) * porPagina)
      .input("cuantos", sql.Int, porPagina)
      .query(`
        SELECT ${lista.columnas}
        FROM ${lista.desde}
        ${donde}
        ORDER BY ${lista.orden}
        OFFSET @salto ROWS FETCH NEXT @cuantos ROWS ONLY
      `);

    let opciones = [];
    if (lista.opciones) {
      const o = await pool.request().query(lista.opciones);
      opciones = o.recordset.map(f => f.valor);
    }
    res.json({ filas: datos.recordset, total, pagina, porPagina, paginas, opciones });
  } catch (error) {
    console.error(`Error al listar ${nombre}:`, error.message || error);
    res.status(500).json({ error: "No se pudo cargar la lista. Revisa la base de datos." });
  }
});

module.exports = router;
