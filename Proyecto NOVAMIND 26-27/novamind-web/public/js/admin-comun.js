// Funciones del panel administrativo

function esc(texto) {
  return String(texto ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
}

function dinero(n) {
  return "RD$ " + Number(n).toLocaleString("en-US", { maximumFractionDigits: 0 });
}

// 2026-12-05 se muestra como 05/12/2026
function fecha(texto) {
  return texto.split("-").reverse().join("/");
}

function avisar(texto, esError = false) {
  const caja = document.getElementById("estado");
  caja.textContent = texto;
  caja.classList.toggle("error", esError);
}

// Pide datos al servidor y explica qué pasó si algo falla
async function pedir(ruta, opciones) {
  let respuesta, datos;
  try {
    respuesta = await fetch(ruta, opciones);
    datos = await respuesta.json();
  } catch {
    throw new Error("No hay respuesta del servidor. Revisa que esté encendido.");
  }
  if (respuesta.status === 401) location.href = "login.html";
  if (!respuesta.ok) throw new Error(datos.error || "Ocurrió un error.");
  return datos;
}

// Solo muestra el panel a un administrador
async function iniciarPanel() {
  if (location.protocol === "file:") {
    avisar("Enciende el servidor y abre http://localhost:3001/admin.html", true);
    return false;
  }
  try {
    const { usuario } = await pedir("/api/yo");
    if (!usuario) {
      location.href = "login.html";
      return false;
    }
    if (usuario.rol !== "admin") {
      avisar("Tu cuenta no tiene permiso para ver el panel.", true);
      return false;
    }
    document.getElementById("quien").textContent = usuario.nombre;
    document.getElementById("panel").hidden = false;
    return true;
  } catch (error) {
    avisar(error.message, true);
    return false;
  }
}

document.getElementById("salir").addEventListener("click", async () => {
  try {
    await pedir("/api/logout", { method: "POST" });
    location.href = "login.html";
  } catch (error) {
    avisar(error.message, true);
  }
});
