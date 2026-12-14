require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Erreur : SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY manquant dans le fichier .env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false
  }
});

// Test rapide de connexion au démarrage
supabase
  .from('domaines')
  .select('id_domaine')
  .limit(1)
  .then(({ error }) => {
    if (error) {
      console.error('Erreur de connexion à Supabase :', error.message);
    } else {
      console.log('Connexion à Supabase réussie');
    }
  });

module.exports = supabase;