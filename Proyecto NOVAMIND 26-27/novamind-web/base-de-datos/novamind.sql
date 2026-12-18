/* =====================================================================
   NovaMind Shop: tablas que la página web necesita
   Se ejecuta en TU base NovaMind. NO modifica ni borra nada de lo que ya tienes:
   solo crea 2 tablas nuevas si no existen (cuentas de la página y suscriptores).
   Se puede ejecutar varias veces sin problema.
   ===================================================================== */
USE NovaMind;
GO

IF OBJECT_ID('dbo.UsuarioWeb', 'U') IS NULL
CREATE TABLE dbo.UsuarioWeb (
    ID_Usuario      INT IDENTITY(1,1) PRIMARY KEY,
    Nombre_Completo NVARCHAR(100) NOT NULL,
    Carrera         NVARCHAR(80)  NOT NULL,
    Correo          NVARCHAR(120) NOT NULL CONSTRAINT UQ_UsuarioWeb_Correo UNIQUE,
    Clave           VARCHAR(200)  NOT NULL,            -- contraseña cifrada
    Rol             VARCHAR(10)   NOT NULL DEFAULT 'cliente',
    Fecha_Registro  DATETIME      NOT NULL DEFAULT GETDATE()
);

IF OBJECT_ID('dbo.SuscriptorWeb', 'U') IS NULL
CREATE TABLE dbo.SuscriptorWeb (
    ID_Suscriptor INT IDENTITY(1,1) PRIMARY KEY,
    Correo        NVARCHAR(120) NOT NULL UNIQUE,
    Fecha         DATETIME      NOT NULL DEFAULT GETDATE()
);
GO
