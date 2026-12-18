// Servidor de NovaMind
const express = require("express");
const path = require("path");
const { getPool, servidor, baseDatos } = require("./db");
const { rutasCuentas, soloAdmin } = require("./auth");
const rutasTienda = require("./tienda");
const rutasDashboard = require("./dashboard");
const rutasListas = require("./listas");

const app = express();
const PORT = process.env.PORT || 3001;
const HOST = process.env.HOST || (process.env.PORT ? "0.0.0.0" : "127.0.0.1"); // 0.0.0.0 en la nube (Render), local en esta PC

app.use(express.json({ limit: "10kb" }));
app.use(express.static(path.join(__dirname, "public")));

// Comprobar la conexión
app.get("/api/health", async (req, res) => {
  try {
    const pool = await getPool();
    const result = await pool.request().query("SELECT DB_NAME() AS databaseName");
    res.json({ ok: true, ...result.recordset[0] });
  } catch (error) {
    console.error("Error de conexión:", error.message || error);
    res.status(500).json({ ok: false, error: "No hay conexión con la base de datos." });
  }
});

app.use("/api", rutasCuentas);                    // registro, login, logout
app.use("/api", rutasTienda);                     // productos y novedades
app.use("/api/dashboard", soloAdmin, rutasDashboard); // resumen (solo admin)
app.use("/api/admin", soloAdmin, rutasListas);        // tablas (solo admin)

app.use("/api", (req, res) => res.status(404).json({ error: "Esa ruta no existe." }));

app.use((error, req, res, next) => {
  console.error(error);
  res.status(error.status || 500).json({ error: "No se pudo procesar la solicitud." });
});

app.listen(PORT, HOST, () => {
  console.log(`NovaMind disponible en http://localhost:${PORT}`);
  console.log(`SQL Server: ${servidor} | Base de datos: ${baseDatos}`);
});
