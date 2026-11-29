import 'dotenv/config';

import { createApp } from './app';

const app = createApp();
const port = process.env.PORT ?? 3000;

// Express transmet à ce rappel l'erreur de démarrage (ex. port déjà utilisé) :
// sans ce test, le message de succès s'afficherait alors que le serveur ne tourne pas.
app.listen(port, (error) => {
  if (error) {
    console.error(`Impossible de démarrer le serveur sur le port ${port} : ${error.message}`);
    process.exit(1);
  }
  console.log(`Serveur démarré sur http://localhost:${port}`);
});
