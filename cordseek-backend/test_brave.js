const braveSearch = require('./brave_search');

braveSearch('brasil')
  .then(results => {
    console.log('Resultados encontrados:', results.length);
    if (results.length > 0) {
      console.log('Primeiro resultado:', results[0]);
    }
  })
  .catch(err => {
    console.error('Erro no teste:', err);
  });
