// Configuration PM2 de la production (voir docs/deploiement.md).
// Les variables d'environnement viennent du fichier .env du serveur, lu par l'application.
module.exports = {
  apps: [
    {
      name: 'banque',
      script: 'dist/server.js',
      cwd: __dirname,
      // Garde-fou mémoire : le serveur n'a qu'un gigaoctet, partagé avec d'autres services
      max_memory_restart: '400M',
    },
  ],
};
