// Crea una cuenta de administrador (o convierte una existente)
// Uso:  npm.cmd run crear-admin -- correo@ejemplo.com MiClave123
const { getPool, sql } = require("./db");
const { cifrar, correoValido } = require("./auth");

async function main() {
  const [correoEscrito, clave] = process.argv.slice(2);
  const correo = String(correoEscrito || "").trim().toLowerCase();

  if (!correoValido(correo) || !clave || clave.length < 8) {
    console.log("Uso: npm.cmd run crear-admin -- tucorreo@ejemplo.com clave-de-8-o-mas");
    process.exit(1);
  }

  const pool = await getPool();
  await pool.request()
    .input("correo", sql.NVarChar(120), correo)
    .input("clave", sql.VarChar(200), await cifrar(clave))
    .query(`
      IF EXISTS (SELECT 1 FROM dbo.UsuarioWeb WHERE Correo = @correo)
        UPDATE dbo.UsuarioWeb SET Rol = 'admin', Clave = @clave WHERE Correo = @correo
      ELSE
        INSERT INTO dbo.UsuarioWeb (Nombre_Completo, Carrera, Correo, Clave, Rol)
        VALUES (N'Administrador', N'Otra carrera', @correo, @clave, 'admin')
    `);

  console.log(`Listo. ${correo} ya es administrador.`);
  process.exit(0);
}

main().catch(error => {
  console.error("No se pudo crear el administrador:", error.message || error);
  process.exit(1);
});
