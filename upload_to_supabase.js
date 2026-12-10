// ========================================================
// SCRIPT PARA SUBIR TODOS LOS DISCOS A SUPABASE DESDE NODE
// ========================================================
// Uso:
//   node upload_to_supabase.js
// o pasando credenciales directamente:
//   node upload_to_supabase.js https://tu-id.supabase.co tu-anon-key
// ========================================================

const fs = require('fs');
const path = require('path');

// 1. Obtener credenciales (desde argumentos, variables de entorno o supabase_config.js)
let supabaseUrl = process.argv[2] || process.env.SUPABASE_URL || '';
let supabaseKey = process.argv[3] || process.env.SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseKey) {
  const configPath = path.join(__dirname, 'supabase_config.js');
  if (fs.existsSync(configPath)) {
    const content = fs.readFileSync(configPath, 'utf8');
    const urlMatch = content.match(/url:\s*['"]([^'"]+)['"]/);
    const keyMatch = content.match(/anonKey:\s*['"]([^'"]+)['"]/);
    if (urlMatch && urlMatch[1]) supabaseUrl = urlMatch[1];
    if (keyMatch && keyMatch[1]) supabaseKey = keyMatch[1];
  }
}

if (!supabaseUrl || !supabaseKey) {
  console.error('\n❌ ERROR: No se han configurado la URL y Anon Key de Supabase.');
  console.error('Por favor, edita "supabase_config.js" o pasa las credenciales como argumentos:');
  console.error('  node upload_to_supabase.js <SUPABASE_URL> <SUPABASE_ANON_KEY>\n');
  process.exit(1);
}

// Limpiar /rest/v1/ o barra final de la URL si los tiene
supabaseUrl = supabaseUrl.replace(/\/rest\/v1\/?.*$/i, '').replace(/\/+$/, '');

// 2. Leer álbumes locales
const albumsPath = path.join(__dirname, 'data', 'albums.json');
if (!fs.existsSync(albumsPath)) {
  console.error(`\n❌ ERROR: No se encontró el archivo de datos: ${albumsPath}\n`);
  process.exit(1);
}

const albums = JSON.parse(fs.readFileSync(albumsPath, 'utf8') || '[]');
console.log(`\n📦 Encontrados ${albums.length} discos en data/albums.json para subir a Supabase.`);
console.log(`🌐 Destino: ${supabaseUrl}\n`);

// 3. Transformar formato para Supabase
const rows = albums.map(a => ({
  id: String(a.id),
  artist: String(a.artist || ''),
  title: String(a.title || ''),
  country: String(a.country || ''),
  country_code: String(a.countryCode || ''),
  is_complete_discography: Boolean(a.isCompleteDiscography),
  release_date: String(a.releaseDate || ''),
  release_year: a.releaseYear ? parseInt(a.releaseYear, 10) : null,
  review_date: String(a.reviewDate || ''),
  cover_url: String(a.coverUrl || ''),
  tracks: a.tracks || [],
  average_rating: (a.averageRating !== null && a.averageRating !== undefined && !isNaN(a.averageRating)) ? parseFloat(a.averageRating) : null,
  is_unrated: Boolean(a.isUnrated),
  artist_image: String(a.artistImage || ''),
  updated_at: new Date().toISOString()
}));

// 4. Subir mediante la API REST de PostgREST en Supabase
async function upload() {
  const endpoint = `${supabaseUrl}/rest/v1/albums`;
  try {
    console.log('⏳ Subiendo álbumes a la tabla "albums"...');
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
        'Prefer': 'resolution=merge-duplicates'
      },
      body: JSON.stringify(rows)
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error(`\n❌ Error de Supabase (HTTP ${response.status}):\n${errText}\n`);
      console.error('Consejo: Comprueba que has ejecutado "supabase_schema.sql" en el SQL Editor de tu proyecto.');
      process.exit(1);
    }

    console.log(`\n✅ ¡ÉXITO! Se han subido y sincronizado correctamente ${rows.length} discos en Supabase.`);
    console.log('Ahora tu aplicación leerá y actualizará estos datos en tiempo real.\n');
  } catch (err) {
    console.error('\n❌ Error de conexión con Supabase:', err.message);
    process.exit(1);
  }
}

upload();
