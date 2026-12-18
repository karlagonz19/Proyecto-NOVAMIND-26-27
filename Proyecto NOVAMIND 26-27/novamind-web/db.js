// Conexión a SQL Server:
// - En la nube (Render): usa DB_USER y DB_PASSWORD con el driver puro JS (mssql/tedious).
// - En local (Windows): si no hay DB_USER, usa autenticación de Windows (msnodesqlv8).
const usaCredenciales = Boolean(process.env.DB_USER);
const sql = usaCredenciales ? require("mssql") : require("mssql/msnodesqlv8");

const servidor = process.env.DB_SERVER || ".\\SQLEXPRESS";
const baseDatos = process.env.DB_NAME || "NovaMind";

// Prueba el driver 18 y, si no está instalado, el 17 (solo Windows local)
const drivers = process.env.DB_DRIVER
  ? [process.env.DB_DRIVER]
  : ["ODBC Driver 18 for SQL Server", "ODBC Driver 17 for SQL Server"];

function configNube() {
  const [hostCrudo, puertoTexto] = servidor.split(",");
  const [host, instancia] = hostCrudo.split("\\");
  const puerto = Number(process.env.DB_PORT || puertoTexto);

  const config = {
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD || "",
    server: host.trim(),
    database: baseDatos,
    options: {
      encrypt: process.env.DB_ENCRYPT !== "false",
      trustServerCertificate: process.env.DB_TRUST_CERT !== "false",
    },
  };

  if (puerto) config.port = puerto;
  if (instancia) config.options.instanceName = instancia.trim();
  return config;
}

async function conectar() {
  if (usaCredenciales) {
    return await new sql.ConnectionPool(configNube()).connect();
  }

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
