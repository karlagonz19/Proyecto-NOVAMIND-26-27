const form = document.getElementById("form-novedades");

form.addEventListener("submit", async evento => {
  evento.preventDefault();
  const aviso = document.getElementById("aviso");
  try {
    await api("/api/novedades", { correo: form.correo.value });
    aviso.textContent = "Listo, guardamos tu correo.";
    form.reset();
  } catch (error) {
    aviso.textContent = error.message;
  }
});
