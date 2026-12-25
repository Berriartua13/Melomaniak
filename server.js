// Servidor local ligero para la aplicación de Valoración de Discos
// Ejecutable directamente con: agy-node server.js
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, 'data');
const ALBUMS_FILE = path.join(DATA_DIR, 'albums.json');
const SAMPLE_FILE = path.join(DATA_DIR, 'sample_data.json');

// MIME types
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

// Archivos que no deben exponerse como estáticos públicos en producción
const BLOCKED_FILES = new Set([
  'server.js',
  'upload_to_supabase.js',
  'supabase_schema.sql',
  'supabase_security_lock.sql',
  'package.json',
  'vercel.json',
  'netlify.toml',
  'iniciar_aplicacion.bat'
]);

// Asegurar directorio data y archivo albums.json
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(ALBUMS_FILE)) {
  fs.writeFileSync(ALBUMS_FILE, '[]', 'utf8');
}

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(JSON.stringify(data));
}

const server = http.createServer((req, res) => {
  // CORS preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    return res.end();
  }

  const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = parsedUrl.pathname;

  // API: GET /api/albums
  if (pathname === '/api/albums' && req.method === 'GET') {
    try {
      const data = fs.readFileSync(ALBUMS_FILE, 'utf8');
      return sendJson(res, 200, JSON.parse(data || '[]'));
    } catch (err) {
      console.error('Error leyendo albums.json:', err);
      return sendJson(res, 500, { error: 'Error al leer la base de datos de discos' });
    }
  }

  // API: POST /api/albums
  if (pathname === '/api/albums' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      // Protección de tamaño (máx 25MB para permitir imágenes en base64)
      if (body.length > 25 * 1024 * 1024) {
        req.destroy();
      }
    });

    req.on('end', () => {
      try {
        const albums = JSON.parse(body);
        if (!Array.isArray(albums)) {
          return sendJson(res, 400, { error: 'El contenido debe ser un array de discos' });
        }
        // Guardar copia de seguridad rápida
        const backupFile = path.join(DATA_DIR, 'albums.backup.json');
        try {
          if (fs.existsSync(ALBUMS_FILE)) {
            fs.copyFileSync(ALBUMS_FILE, backupFile);
          }
        } catch (_) {}

        fs.writeFileSync(ALBUMS_FILE, JSON.stringify(albums, null, 2), 'utf8');
        return sendJson(res, 200, { success: true, count: albums.length });
      } catch (err) {
        console.error('Error guardando albums.json:', err);
        return sendJson(res, 500, { error: 'Error al guardar los datos' });
      }
    });
    return;
  }


  // API: GET /api/health
  if (pathname === '/api/health' && req.method === 'GET') {
    return sendJson(res, 200, { status: 'ok', service: 'melomaniak', timestamp: new Date().toISOString() });
  }

  // Servir archivos estáticos
  let safePath = pathname === '/' ? '/index.html' : pathname;
  safePath = path.normalize(safePath).replace(/^(\.\.[\/\\])+/, '');
  const cleanRel = safePath.replace(/^[\/\\]+/, '').replace(/\\/g, '/');

  if (BLOCKED_FILES.has(cleanRel) || cleanRel.startsWith('.')) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('404 Recurso no encontrado');
  }

  const filePath = path.join(__dirname, safePath);

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('404 Recurso no encontrado');
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin'
    });

    const stream = fs.createReadStream(filePath);
    stream.pipe(res);
  });
});

server.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`🎵 MELOMANIAK - Servidor de Valoraciones Musicales 🎵`);
  console.log(`Aplicación disponible en: http://localhost:${PORT}`);
  console.log(`Presiona Ctrl + C para detener el servidor.`);
  console.log(`=======================================================`);
});
