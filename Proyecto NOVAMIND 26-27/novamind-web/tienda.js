// Rutas públicas de la tienda
const express = require("express");
const { getPool, sql } = require("./db");
const { correoValido } = require("./auth");

const router = express.Router();

// La imagen se elige según la categoría (tu tabla Producto no guarda imágenes)
const IMAGENES = [
  ["laptop", "laptop2"], ["port", "laptop2"], ["tablet", "tablet2"], ["audi", "hpcream"],
  ["teclado", "keyboard"], ["mouse", "mouse"], ["acces", "kbm"], ["kit", "kit"],
];
function imagenDe(texto) {
  const t = String(texto).toLowerCase();
  const par = IMAGENES.find(([clave]) => t.includes(clave));
  return "assets/img/" + (par ? par[1] : "kit") + ".webp";
}
function claveDe(categoria) {
  const t = String(categoria).toLowerCase();
  if (t.includes("laptop") || t.includes("port")) return "laptops";
  if (t.includes("tablet")) return "tablets";
  if (t.includes("audi")) return "audio";
  if (t.includes("kit")) return "kits";
  return "accesorios";
}

router.get("/productos", async (req, res) => {
  try {
    const pool = await getPool();
    const result = await pool.request().query(`
      SELECT p.ID_Producto AS id, p.Nombre AS nombre, c.Nombre AS categoria,
             p.Precio AS precio, p.marca AS marca, p.Descripcion AS descripcion
      FROM dbo.Producto p
      INNER JOIN dbo.Categoria c ON c.ID_Categoria = p.ID_Categoria
      WHERE p.Stock > 0
      ORDER BY p.ID_Producto
    `);
    res.json(result.recordset.map(p => ({
      id: String(p.id),
      nombre: p.nombre,
      categoria: claveDe(p.categoria),
      precio: Number(p.precio),
      imagen: imagenDe(p.nombre + " " + p.categoria),
      etiqueta: p.marca || p.categoria,
      resumen: p.descripcion || p.categoria,
    })));
  } catch (error) {
    console.error("Error al leer productos:", error.message || error);
    res.status(500).json({ error: "No se pudieron cargar los productos." });
  }
});

router.post("/novedades", async (req, res) => {
  try {
    const correo = String(req.body?.correo || "").trim().toLowerCase();
    if (!correoValido(correo)) {
      return res.status(400).json({ error: "Escribe un correo válido." });
    }
    const pool = await getPool();
    await pool.request()
      .input("correo", sql.NVarChar(120), correo)
      .query(`
        IF NOT EXISTS (SELECT 1 FROM dbo.SuscriptorWeb WHERE Correo = @correo)
          INSERT INTO dbo.SuscriptorWeb (Correo) VALUES (@correo)
      `);
    res.json({ ok: true });
  } catch (error) {
    console.error("Error al suscribir:", error.message || error);
    res.status(500).json({ error: "No se pudo guardar tu correo." });
  }
});

module.exports = router;
