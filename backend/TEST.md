# Test du backend

1. Pour run les tests du backend, créez d'abord un fichier `.env.test` à la racine du dossier `backend` avec le contenu suivant :

```
JWT_SECRET=un-secret-pour-les-tests
JWT_EXPIRES_IN=24h
NODE_ENV=test
```

2. Assurez-vous que toutes les dépendances de développement soient installées en exécutant `npm install` dans le dossier `backend`.

3. Puis lancez la commande `npm test` dans le dossier `backend`.
