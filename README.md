# 🎵 Melomaniak - Aplicación de Valoraciones de Discos

Una aplicación web moderna, rápida y elegante para registrar, valorar y analizar tu colección musical.

---

## 🚀 Cómo Iniciar la Aplicación

Tienes dos formas muy sencillas de abrirla:

### Opción 1: Un clic en Windows (Recomendada)
Haz doble clic en el archivo **`iniciar_aplicacion.bat`**.
Se abrirá automáticamente el servidor local y tu navegador en `http://localhost:3000`.

### Opción 2: Abrir directamente sin servidor
Haz doble clic en el archivo **`index.html`** con cualquier navegador (Edge, Chrome, Firefox). Funciona al 100% de forma local y sin conexión a internet, guardando tus datos en el almacenamiento local del navegador (`localStorage`).

### Opción 3: Desde la consola con Node
```powershell
agy-node server.js
```
o con Node estándar:
```powershell
node server.js
```

---

## 🌟 Características y Secciones

### 1. 📝 Formulario de Valoración de Discos
* **Datos del álbum y grupo:**
  * Nombre del grupo o artista.
  * Título del disco.
  * País / Nacionalidad del grupo (con banderas y buscador).
  * Casilla de verificación: *¿He valorado todos los discos de este grupo? (Discografía completa)*.
  * Fecha de publicación del álbum.
  * Fecha en la que realizaste la valoración (o botón **"Sin fecha de valoración"** para discos sin fecha específica).
  * Portada: URL web, subida de imagen desde tu ordenador o generación automática de carátula estilo vinilo.
* **Tracklist interactivo y cálculo de nota media:**
  * Añade o elimina canciones dinámicamente.
  * Al lado del título de cada canción tienes su campo para introducir la nota (de 0 a 10 con decimales, ej. `9.5`).
  * **Cálculo automático de media en tiempo real:** conforme vas puntuando canciones, la insignia calcula la media aritmética exacta al instante y te indica cuántas canciones faltan por puntuar.
  * Botón **"Pegar Tracklist"**: permite pegar un listado de canciones copiado de Spotify, Wikipedia o Discogs en un solo paso.

### 2. 💿 Catálogo de Discos
* **Vista en tarjetas modernas** con carátula, insignia de nota media con código de colores, año, país y número de pistas.
* **Opciones de ordenación:**
  * Por **Artista** (A-Z y Z-A).
  * Por **Nota Media** (de mayor a menor y de menor a mayor).
  * Por **Año de publicación** (más reciente o más antiguo).
  * Por **Fecha de valoración** (más reciente o más antigua).
  * Por **Título del disco** (A-Z).
* **Filtros avanzados:**
  * Buscador en vivo por título, artista o nombres de canciones.
  * Filtro por país/nacionalidad.
  * Filtro por rango de calificación (Obras Maestras 9.5-10, Sobresalientes 8.5-9.4, Notables 7.0-8.4, Aprobados 5.0-6.9, Suspensos).
* **Modal de detalle:** haz clic en cualquier disco o en "Ver Notas" para consultar el listado completo de canciones con sus notas individuales, barras de progreso y la canción más destacada (*Top Track*).
* Botones para **editar** y **eliminar** cualquier disco.

### 3. 🏆 Discografías Completas
* Muestra exclusivamente a los **artistas de los cuales has valorado todos sus discos** (aquellos marcados con la casilla de discografía completa).
* Muestra claramente su **nacionalidad** (con bandera y nombre).
* **Ordenados de mayor a menor por la nota media global** calculada a partir de todos sus discos evaluados.
* Ranking visual con podio (#1 🥇 Oro, #2 🥈 Plata, #3 🥉 Bronce).
* Lista interactiva de los discos que componen la discografía de cada artista con sus años y notas.

### 4. 🌍 Estadísticas por País
* **Lista de la cantidad de artistas puntuados por país** ordenados de mayor a menor.
* Cantidad de discos evaluados por país.
* Nota media promedio de los álbumes por nacionalidad.
* Barras visuales de distribución porcentual.
* Nombres de los artistas destacados en cada país.

### 5. 💾 Copias de Seguridad y Portabilidad
* **Copia JSON:** descarga un archivo con toda tu biblioteca para respaldarla o transferirla.
* **Importar JSON:** restaura tu colección en cualquier momento.
* **Exportar a Excel (CSV):** descarga una hoja de cálculo con todos los discos, artistas, países, años, notas y estados.
* **Restablecer datos de muestra:** permite volver a cargar los 10 discos de ejemplo reales (The Beatles, Daft Punk, Queen, Soda Stereo, Extremoduro, Rosalía, Radiohead, Miles Davis, etc.).

---

## 📂 Estructura de Archivos

```
Antigravity/
├── index.html                 # Interfaz visual principal (HTML5)
├── styles.css                 # Diseño moderno con modo oscuro y vinilo
├── app.js                     # Lógica de negocio, cálculos y filtros
├── server.js                  # Servidor local Node.js (API REST)
├── iniciar_aplicacion.bat     # Lanzador de un solo clic para Windows
├── data/
│   ├── albums.json            # Base de datos local persistente
│   └── sample_data.json       # Conjunto de datos de muestra
└── README.md                  # Documentación
```
