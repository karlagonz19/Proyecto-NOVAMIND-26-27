// Crear cuenta, iniciar sesión y ver mi cuenta

function mostrarAviso(texto) {
  document.getElementById("aviso").textContent = texto;
}

// Envía un formulario al servidor y, si todo sale bien, abre la cuenta o el panel
function enviar(form, ruta, revisar) {
  form.addEventListener("submit", async evento => {
    evento.preventDefault();
    const datos = Object.fromEntries(new FormData(form));

    const problema = revisar ? revisar(datos) : "";
    if (problema) return mostrarAviso(problema);

    const boton = form.querySelector("button");
    boton.disabled = true;
    mostrarAviso("");
    try {
      await api(ruta, datos);
      const { usuario } = await api("/api/yo");
      location.href = usuario && usuario.rol === "admin" ? "admin.html" : "cuenta.html";
    } catch (error) {
      mostrarAviso(error.message);
      boton.disabled = false;
    }
  });
}

const registro = document.getElementById("form-registro");
if (registro) {
  CARRERAS.forEach(nombre => registro.carrera.add(new Option(nombre, nombre)));
  enviar(registro, "/api/registro", datos =>
    datos.clave !== datos.repetir ? "Las contraseñas no son iguales." : "");
}

const login = document.getElementById("form-login");
if (login) enviar(login, "/api/login");

const cuenta = document.getElementById("mi-cuenta");
if (cuenta) {
  api("/api/yo")
    .then(({ usuario }) => {
      if (!usuario) return (location.href = "login.html");
      cuenta.hidden = false;
      document.getElementById("ir-panel").hidden = usuario.rol !== "admin";
      // textContent muestra el texto tal cual, sin ejecutar código
      document.getElementById("nombre").textContent = usuario.nombre;
      document.getElementById("carrera").textContent = usuario.carrera;
      document.getElementById("correo").textContent = usuario.correo;
    })
    .catch(error => mostrarAviso(error.message));

  document.getElementById("salir").addEventListener("click", async () => {
    try {
      await api("/api/logout", {});
      location.href = "index.html";
    } catch (error) {
      mostrarAviso(error.message);
    }
  });
}
