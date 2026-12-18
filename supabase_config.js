// ========================================================
// CONFIGURACIÓN DE SUPABASE PARA DISCOTECA
// ========================================================
// Pega aquí los datos de tu proyecto de Supabase para conectarte
// automáticamente desde cualquier dispositivo.
//
// Los puedes encontrar en: Project Settings -> API Keys / Data API.
// También puedes introducirlos directamente desde la aplicación
// pulsando en el botón "Supabase" de la barra superior.

window.SUPABASE_CONFIG = {
  url: '',          // Ejemplo: 'https://ipwghcxkawcacvwnnfgu.supabase.co'
  anonKey: '',      // Tu Publishable Key o Anon Public Key
  authEmail: '',    // Tu email de usuario en Supabase (si lo pones, al entrar solo te pedirá la contraseña)
  requireAuth: false // Cambia a true tras crear tu usuario en Supabase y ejecutar supabase_security_lock.sql
};
