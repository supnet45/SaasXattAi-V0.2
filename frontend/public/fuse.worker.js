// Importamos Fuse.js dentro del worker.
// Necesitarás asegurarte de que fuse.js esté disponible en tu carpeta `public`
// o instalarlo y configurarlo con tu bundler (Webpack/Vite) para que lo maneje.
// Una forma fácil es `npm install fuse.js` y luego copiar el archivo de `node_modules/fuse.js/dist/fuse.min.js` a `public`.
self.importScripts('/fuse.min.js'); // Asume que fuse.min.js está en la carpeta public

let fuse = null;

self.onmessage = (event) => {
  const { type, payload } = event.data;

  switch (type) {
    case 'INIT':
      // Inicializa la instancia de Fuse con la lista de chats
      const options = {
        keys: ['name', 'lastMessage.body'],
        includeScore: true,
        threshold: 0.4,
      };
      fuse = new Fuse(payload, options);
      console.log('✅ [Fuse Worker] Inicializado con', payload.length, 'chats.');
      break;

    case 'SEARCH':
      // Realiza la búsqueda y devuelve los resultados
      if (fuse) {
        const results = fuse.search(payload);
        self.postMessage({ type: 'RESULTS', payload: results.map(r => r.item) });
      }
      break;

    default:
      console.warn('⚠️ [Fuse Worker] Tipo de mensaje desconocido:', type);
  }
};