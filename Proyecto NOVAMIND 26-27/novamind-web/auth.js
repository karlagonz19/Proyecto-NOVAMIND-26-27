// Cuentas de usuario
const express = require("express");
const crypto = require("crypto");
const { promisify } = require("util");
const { getPool, sql } = require("./db");
const CARRERAS = require("./public/js/carreras");

const scrypt = promisify(crypto.scrypt);
const router = express.Router();

const DURACION = 8 * 60 * 60 * 1000; // la sesión dura 8 horas
const sesiones = new Map();           // se borran si reinicias el servidor
const fallos = new Map();             // intentos fallidos por correo

const correoValido = correo => correo.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo);

// ---------- Contraseñas: nunca se guardan tal cual ----------
async function cifrar(clave) {
  const sal = crypto.randomBytes(16).toString("hex");
  const hash = await scrypt(clave, sal, 64);
  return `${sal}:${hash.toString("hex")}`;
}

async function claveCorrecta(clave, guardada) {
  const [sal, hash] = guardada.split(":");
  const nuevo = await scrypt(clave, sal, 64);
  return crypto.timingSafeEqual(nuevo, Buffer.from(hash, "hex"));
}

// ---------- Sesiones ----------
function leerToken(req) {
  const cookie = (req.headers.cookie || "").split("; ").find(c => c.startsWith("sesion="));
  return cookie ? cookie.slice("sesion=".length) : "";
}

function crearSesion(res, idUsuario) {
  const token = crypto.randomBytes(32).toString("hex");
  sesiones.set(token, { idUsuario, vence: Date.now() + DURACION });
  res.setHeader("Set-Cookie",
    `sesion=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${DURACION / 1000}`);
}

async function usuarioActual(req) {
  const sesion = sesiones.get(leerToken(req));
  if (!sesion || sesion.vence < Date.now()) return null;

  const pool = await getPool();
  const result = await pool.request()
    .input("id", sql.Int, sesion.idUsuario)
    .query(`
      SELECT Nombre_Completo AS nombre, Carrera AS carrera, Correo AS correo, Rol AS rol
      FROM dbo.UsuarioWeb
      WHERE ID_Usuario = @id
    `);
  return result.recordset[0] || null;
}

// ---------- Crear cuenta ----------
router.post("/registro", async (req, res) => {
  try {
    const nombre = String(req.body?.nombre || "").trim();
    const carrera = String(req.body?.carrera || "");
    const correo = String(req.body?.correo || "").trim().toLowerCase();
    const clave = String(req.body?.clave || "");

    if (nombre.length < 3 || nombre.length > 100) {
      return res.status(400).json({ error: "Escribe tu nombre completo." });
    }
    if (!CARRERAS.includes(carrera)) {
      return res.status(400).json({ error: "Selecciona una carrera de la lista." });
    }
    if (!correoValido(correo)) {
      return res.status(400).json({ error: "Escribe un correo válido." });
    }
    if (clave.length < 8 || clave.length > 100) {
      return res.status(400).json({ error: "La contraseña debe tener al menos 8 caracteres." });
    }

    const pool = await getPool();
    const result = await pool.request()
      .input("nombre", sql.NVarChar(100), nombre)
      .input("carrera", sql.NVarChar(80), carrera)
      .input("correo", sql.NVarChar(120), correo)
      .input("clave", sql.VarChar(200), await cifrar(clave))
      .query(`
        INSERT INTO dbo.UsuarioWeb (Nombre_Completo, Carrera, Correo, Clave)
        OUTPUT INSERTED.ID_Usuario AS id
        VALUES (@nombre, @carrera, @correo, @clave)
      `);

    crearSesion(res, result.recordset[0].id);
    res.status(201).json({ ok: true });
  } catch (error) {
    // La base de datos no permite dos cuentas con el mismo correo
    if (/UQ_UsuarioWeb_Correo/.test(error.message)) {
      return res.status(409).json({ error: "Ya existe una cuenta con ese correo." });
    }
    console.error("Error al registrar:", error);
    res.status(500).json({ error: "No se pudo crear la cuenta." });
  }
});

// ---------- Iniciar sesión ----------
router.post("/login", async (req, res) => {
  try {
    const correo = String(req.body?.correo || "").trim().toLowerCase();
    const clave = String(req.body?.clave || "");
    if (!correoValido(correo) || !clave || clave.length > 100) {
      return res.status(400).json({ error: "Escribe tu correo y tu contraseña." });
    }

    // Después de 5 errores seguidos hay que esperar 15 minutos
    let intento = fallos.get(correo);
    if (!intento || intento.hasta < Date.now()) {
      intento = { veces: 0, hasta: Date.now() + 15 * 60 * 1000 };
    }
    if (intento.veces >= 5) {
      return res.status(429).json({ error: "Demasiados intentos. Espera 15 minutos." });
    }

    const pool = await getPool();
    const result = await pool.request()
      .input("correo", sql.NVarChar(120), correo)
      .query("SELECT ID_Usuario AS id, Clave AS clave FROM dbo.UsuarioWeb WHERE Correo = @correo");

    const usuario = result.recordset[0];
    if (!usuario || !(await claveCorrecta(clave, usuario.clave))) {
      intento.veces++;
      fallos.set(correo, intento);
      return res.status(401).json({ error: "Correo o contraseña incorrectos." });
    }

    fallos.delete(correo);
    crearSesion(res, usuario.id);
    res.json({ ok: true });
  } catch (error) {
    console.error("Error al iniciar sesión:", error);
    res.status(500).json({ error: "No se pudo iniciar sesión." });
  }
});

// ---------- Cerrar sesión ----------
router.post("/logout", (req, res) => {
  sesiones.delete(leerToken(req));
  res.setHeader("Set-Cookie", "sesion=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0");
  res.json({ ok: true });
});

// ---------- ¿Quién está conectado? ----------
router.get("/yo", async (req, res) => {
  try {
    res.json({ usuario: await usuarioActual(req) });
  } catch (error) {
    console.error("Error al leer la sesión:", error);
    res.status(500).json({ error: "No se pudo comprobar la sesión." });
  }
});

// Protege rutas que solo puede ver un administrador
async function soloAdmin(req, res, next) {
  try {
    const usuario = await usuarioActual(req);
    if (!usuario) return res.status(401).json({ error: "Inicia sesión primero." });
    if (usuario.rol !== "admin") return res.status(403).json({ error: "No tienes permiso." });
    next();
  } catch (error) {
    next(error);
  }
}

module.exports = { rutasCuentas: router, soloAdmin, correoValido, cifrar };
