// Resumen del dashboard: indicadores, gráficos y tablas cortas
const express = require("express");
const { getPool, sql } = require("./db");

const router = express.Router();

// Comprueba que sea una fecha real con formato AAAA-MM-DD
function fechaValida(texto) {
  if (typeof texto !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
  const fecha = new Date(texto + "T00:00:00Z");
  return !isNaN(fecha) && fecha.toISOString().startsWith(texto) && texto >= "2000-01-01";
}

function sumarDias(texto, dias) {
  const fecha = new Date(texto + "T00:00:00Z");
  fecha.setUTCDate(fecha.getUTCDate() + dias);
  return fecha.toISOString().slice(0, 10);
}

// Parte común: líneas vendidas dentro del período y la categoría elegida
const VENTAS = `
  FROM dbo.Factura f
  INNER JOIN dbo.Detalle_factura d ON d.ID_Factura = f.ID_Factura
  INNER JOIN dbo.Producto p        ON p.ID_Producto = d.ID_Producto
  INNER JOIN dbo.Categoria c       ON c.ID_Categoria = p.ID_Categoria
  WHERE f.Fecha_Factura >= CONVERT(date, @desde, 23)
    AND f.Fecha_Factura <  DATEADD(day, 1, CONVERT(date, @hasta, 23))
    AND (@categoria = 0 OR p.ID_Categoria = @categoria)
`;

// GET /api/dashboard?desde=2026-11-01&hasta=2026-11-30&categoria=1
router.get("/", async (req, res) => {
  try {
    const pool = await getPool();
    let { desde, hasta } = req.query;
    const categoria = Number(req.query.categoria || 0);

    // Sin fechas: los 30 días que terminan en la última venta
    if (!hasta) {
      const ultima = await pool.request().query(`
        SELECT CONVERT(char(10), COALESCE(MAX(Fecha_Factura), GETDATE()), 23) AS fecha
        FROM dbo.Factura
      `);
      hasta = ultima.recordset[0].fecha;
    }
    if (!desde && fechaValida(hasta)) desde = sumarDias(hasta, -29);

    // Validar las entradas
    if (!fechaValida(desde) || !fechaValida(hasta)) {
      return res.status(400).json({ error: "Escribe las dos fechas correctamente." });
    }
    if (desde > hasta) {
      return res.status(400).json({ error: "La fecha inicial no puede ser posterior a la final." });
    }
    if (sumarDias(desde, 366) < hasta) {
      return res.status(400).json({ error: "El período máximo es de un año." });
    }
    if (!Number.isInteger(categoria) || categoria < 0 || categoria > 1000000) {
      return res.status(400).json({ error: "La categoría no es válida." });
    }

    // Consulta preparada: los valores viajan como parámetros, nunca pegados al texto
    const consultar = async texto => {
      const result = await pool.request()
        .input("desde", sql.VarChar(10), desde)
        .input("hasta", sql.VarChar(10), hasta)
        .input("categoria", sql.Int, categoria)
        .query(texto);
      return result.recordset;
    };

    const [indicadores, porDia, porCategoria, masVendidos, ultimas, estados, generales, categorias] =
      await Promise.all([
        consultar(`
          SELECT
            COALESCE(SUM(d.Cantidad * d.Precio), 0) AS ventas,
            COUNT(DISTINCT f.ID_Pedido)             AS pedidos,
            COALESCE(SUM(d.Cantidad), 0)            AS unidades,
            COALESCE(SUM(d.Cantidad * d.Precio) / NULLIF(COUNT(DISTINCT f.ID_Pedido), 0), 0) AS ticket,
            COALESCE(SUM(CASE WHEN CONVERT(date, f.Fecha_Factura) = CONVERT(date, @hasta, 23)
                              THEN d.Cantidad * d.Precio ELSE 0 END), 0) AS ventasDia
          ${VENTAS}
        `),
        consultar(`
          SELECT CONVERT(char(10), f.Fecha_Factura, 23) AS fecha, SUM(d.Cantidad * d.Precio) AS total
          ${VENTAS}
          GROUP BY CONVERT(char(10), f.Fecha_Factura, 23)
          ORDER BY fecha
        `),
        consultar(`
          SELECT c.Nombre AS categoria, SUM(d.Cantidad * d.Precio) AS total
          ${VENTAS}
          GROUP BY c.Nombre
          ORDER BY total DESC
        `),
        consultar(`
          SELECT TOP 5 p.Nombre AS producto, SUM(d.Cantidad) AS unidades, SUM(d.Cantidad * d.Precio) AS total
          ${VENTAS}
          GROUP BY p.Nombre
          ORDER BY unidades DESC, total DESC
        `),
        consultar(`
          SELECT TOP 5
            f.ID_Factura AS factura,
            CONVERT(char(10), f.Fecha_Factura, 23) AS fecha,
            (SELECT CONCAT(cl.Nombre, ' ', cl.Apellido)
               FROM dbo.Pedido pe
               INNER JOIN dbo.Clientes cl ON cl.ID_Cliente = pe.ID_Cliente
              WHERE pe.ID_Pedido = f.ID_Pedido) AS cliente,
            SUM(d.Cantidad * d.Precio) AS total
          ${VENTAS}
          GROUP BY f.ID_Factura, f.ID_Pedido, f.Fecha_Factura
          ORDER BY f.Fecha_Factura DESC, f.ID_Factura DESC
        `),
        consultar(`
          SELECT estado_pedido AS estado, COUNT(*) AS cantidad
          FROM dbo.Pedido
          WHERE Fecha_pedido >= CONVERT(date, @desde, 23)
            AND Fecha_pedido <  DATEADD(day, 1, CONVERT(date, @hasta, 23))
          GROUP BY estado_pedido
          ORDER BY cantidad DESC
        `),
        consultar(`
          SELECT
            (SELECT COUNT(*) FROM dbo.Clientes)                 AS clientes,
            (SELECT COUNT(*) FROM dbo.Producto)                 AS productos,
            (SELECT COUNT(*) FROM dbo.Producto WHERE Stock < 5) AS pocoStock
        `),
        consultar("SELECT ID_Categoria AS id, Nombre AS nombre FROM dbo.Categoria ORDER BY ID_Categoria"),
      ]);

    res.json({
      desde, hasta, categoria,
      indicadores: indicadores[0],
      porDia, porCategoria, masVendidos, ultimas, estados,
      generales: generales[0],
      categorias,
    });
  } catch (error) {
    console.error("Error al consultar el dashboard:", error.message || error);
    res.status(500).json({ error: "No se pudieron cargar los datos. Revisa la base de datos." });
  }
});

module.exports = router;
