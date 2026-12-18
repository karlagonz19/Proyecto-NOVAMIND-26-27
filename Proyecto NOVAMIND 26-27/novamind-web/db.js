// Conexión a SQL Server con autenticación de Windows
const sql = require("mssql/msnodesqlv8");

const servidor = process.env.DB_SERVER || ".\\SQLEXPRESS";
const baseDatos = process.env.DB_NAME || "NovaMind";

// Prueba el driver 18 y, si no está instalado, el 17
const drivers = process.env.DB_DRIVER
  ? [process.env.DB_DRIVER]
  : ["ODBC Driver 18 for SQL Server", "ODBC Driver 17 for SQL Server"];

async function conectar() {
  let ultimoError;
  for (const driver of drivers) {
    try {
      return await new sql.ConnectionPool({
        connectionString:
          `Driver={${driver}};Server=${servidor};Database=${baseDatos};` +
          "Trusted_Connection=Yes;TrustServerCertificate=Yes;",
      }).connect();
    } catch (error) {
      ultimoError = error;
    }
  }
  throw ultimoError;
}

let conexion = null;

// Se conecta una sola vez y reutiliza la conexión
function getPool() {
  if (!conexion) {
    conexion = conectar().catch(error => {
      conexion = null; // para volver a intentar en la próxima petición
      throw error;
    });
  }
  return conexion;
}

module.exports = { getPool, sql, servidor, baseDatos };
