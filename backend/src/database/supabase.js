// backend/src/database/supabase.js

// Importa la clase Pool del módulo 'pg' para la conexión a PostgreSQL.
const { Pool } = require('pg');

// 1. Configuración de la conexión a la base de datos PostgreSQL.
//    Las credenciales se obtienen de las variables de entorno.
const dbConfig = {
  user: process.env.DB_USER || 'postgres.zlxmzulyitpeaeaxxbce', // Usuario de PostgreSQL
  host: process.env.DB_HOST || 'aws-0-us-east-1.pooler.supabase.com', // Host de Supabase
  database: process.env.DB_DATABASE || 'postgres', // Nombre de la base de datos
  password: process.env.DB_PASSWORD || 'Supnet7540Supnet', // Contraseña de PostgreSQL
  port: process.env.DB_PORT || 6543, // Puerto de Supabase
  ssl: { rejectUnauthorized: false }, // Configuración SSL para conexiones seguras
};

// 2. Creación de la instancia del Pool de Conexiones.
//    El pool gestionará múltiples conexiones a la base de datos de manera eficiente.
const pool = new Pool(dbConfig);

// 3. Prueba de conexión inicial.
//    Ejecuta una consulta simple para verificar que la conexión a la base de datos es exitosa.
pool.query('SELECT NOW() AS currentTime', (err, res) => {
  if (err) {
    console.error('❌ Error al conectar con la base de datos Supabase (PostgreSQL):');
    console.error('Detalles del error:', err.message);
    console.error('Stack del error:', err.stack);
  } else {
    console.log('✅ Conexión exitosa a Supabase (PostgreSQL) establecida.');
    console.log('Hora actual de la base de datos:', res.rows[0].currenttime);
  }
});

// 4. Manejo de errores del pool.
//    Este evento se dispara si un cliente inactivo en el pool encuentra un error o si el pool mismo tiene un problema.
pool.on('error', (err) => {
  console.error('❌ Error inesperado en un cliente del pool de PostgreSQL:', err.message);
});

// ✅ NUEVO: Función helper para obtener pool (compatibilidad con servicios)
function getPool() {
  return pool;
}

// 5. Exportación de la instancia del Pool y función helper.
module.exports = pool;
module.exports.getPool = getPool;

// NOTA IMPORTANTE SOBRE EL CIERRE DEL POOL:
// Para asegurar una finalización limpia de la aplicación, el pool de conexiones
// debe cerrarse explícitamente. Esto generalmente se hace en el archivo principal
// de la aplicación (por ejemplo, server.js o app.js) al manejar señales de terminación
// como SIGINT (Ctrl+C) o SIGTERM.
//
// Ejemplo de cómo podrías manejarlo en tu `server.js`:
//
// process.on('SIGINT', async () => {
//   console.log('🔌 Recibida señal SIGINT. Cerrando pool de conexiones de PostgreSQL...');
//   try {
//     await pool.end();
//     console.log('✅ Pool de PostgreSQL cerrado exitosamente.');
//     process.exit(0);
//   } catch (err) {
//     console.error('❌ Error al cerrar el pool de PostgreSQL:', err);
//     process.exit(1);
//   }
// });
//
// process.on('SIGTERM', async () => {
//   console.log('🔌 Recibida señal SIGTERM. Cerrando pool de conexiones de PostgreSQL...');
//   try {
//     await pool.end();
//     console.log('✅ Pool de PostgreSQL cerrado exitosamente.');
//     process.exit(0);
//   } catch (err) {
//     console.error('❌ Error al cerrar el pool de PostgreSQL:', err);
//     process.exit(1);
//   }
// });
