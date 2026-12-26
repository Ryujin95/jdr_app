# Règles de travail pour le système de dés

Ces règles complètent le `AGENTS.md` à la racine du projet. En cas de doute, appliquer les deux niveaux de règles.

## Système terminé et définitivement validé

- Les sept dés d4, d6, d8, d10, d12, d20 et d100 sont définitivement et entièrement validés. Le système de dés est considéré comme terminé et figé.
- Cette validation couvre leur géométrie, leurs dimensions, leurs couleurs, leurs animations, leur vitesse de rotation, leur numérotation et leur orientation finale. Préserver aussi leur rendu, leur espacement, leur centrage, leur logique de résultat, leurs totaux, leur panneau et leur historique.
- Les effets sonores des sept dés, le fichier audio et sa provenance/licence, leur synchronisation avec les animations, leurs fondus de lecture, le bouton haut-parleur et la conservation de sa préférence dans le localStorage sont également définitivement validés après les tests locaux de l’utilisateur.
- Le chantier des dés, y compris son module audio indépendant et ses raccordements, est définitivement terminé. Aucune modification, optimisation ou refactorisation de ce système n’est autorisée sans autorisation explicite préalable de l’utilisateur, y compris lors des développements futurs de StoryForge.
- Toute modification, optimisation, refactorisation, correction automatique, suppression, déplacement ou renommage du système de dés est interdit sans autorisation explicite préalable de l’utilisateur.
- Cette interdiction s’applique également pendant tous les futurs développements de StoryForge et aux changements de modules partagés pouvant affecter les dés indirectement.
- Si un défaut ou une régression est découvert, le signaler et demander l’autorisation explicite de l’utilisateur avant toute correction. Un test vert ou une opération de nettoyage ne vaut pas autorisation.
- Une autorisation explicite ne concerne que le périmètre demandé ; les autres aspects validés restent figés.

## Ajout d’un nouveau type

- Lors de l’ajout explicitement autorisé d’un nouveau type de dé, travailler sur ce nouveau dé. Toute modification du système existant ou de ses modules communs nécessite également une autorisation explicite.
- Ne pas retoucher les dés précédemment validés pour harmoniser, nettoyer ou refactoriser le système.
- Garder les modifications communes limitées et vérifier qu’elles ne changent pas le comportement ou l’apparence des dés validés.

## Vérifications du système de dés

- Depuis `front/`, les tests Node dédiés se lancent avec `node --test tests/diceTypes.test.js tests/d4Renderer.test.js tests/diceAudio.test.js`.
- Les tests React dédiés se lancent avec `npm run test:dice`. Leur configuration et leur nettoyage sont indépendants des tests des autres fonctionnalités.
- Exécuter `npm run lint` et `npm run build` pour vérifier une intervention explicitement autorisée. Ces commandes n’autorisent aucune correction automatique des dés.
