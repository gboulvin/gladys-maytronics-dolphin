# Maytronics Dolphin

Pilotez votre robot de piscine Maytronics Dolphin (application MyDolphin Plus) depuis Gladys. Accès : **cloud** : l’intégration parle au service en ligne de Maytronics, il n’y a pas de connexion locale.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes.
2. Cherchez **Maytronics Dolphin** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l’intégration apparaît dans la liste.

## Configuration

Ouvrez l’onglet **Configuration** et renseignez :

- l’**e-mail** et le **mot de passe** de votre compte MyDolphin Plus ;
- le **mode de nettoyage par défaut**, utilisé quand le robot est allumé depuis Gladys ;
- l’**intervalle de rafraîchissement**, en secondes (une minute minimum).

Enregistrez : l’intégration se connecte, trouve votre robot et affiche l’état de la connexion. Le bouton **Tester la connexion** refait la même chose et indique ce qui ne va pas.

**Comptes à code à usage unique.** L’application MyDolphin Plus peut se connecter par code à usage unique (OTP) au lieu d’un mot de passe. Gladys a besoin d’un mot de passe : créez-le comme expliqué dans l’[intégration communautaire pour Home Assistant](https://github.com/sh00t2kill/dolphin-robot#readme), puis utilisez-le ici.

## Utilisation

Allez dans **Intégrations → Maytronics Dolphin → Appareils** et ajoutez le robot. Il propose :

- **Nettoyage** : allumé, lance un cycle dans le mode par défaut ; éteint, l’arrête ;
- **Temps restant** en minutes pendant le nettoyage ;
- **Code d’erreur** (0 quand tout va bien) ;
- **LED** : la lumière du robot ;
- **Signal Wi-Fi**.

## Scènes et tableaux de bord

**Déclencheurs** : _État du robot modifié_ (filtre sur le nouvel état), _Nettoyage terminé_, _Erreur du robot_ (avec le code d’erreur).

**Actions** : _Lancer un cycle de nettoyage_ (standard, rapide, fond seulement, ligne d’eau, ultra), _Arrêter le robot_, _Ramener le robot au bord_ (récupération), _Rafraîchir l’état du robot_ (renvoie l’état et les minutes restantes).

**Widget** _Robot de piscine_ : état, mode, code d’erreur et temps restant, avec les boutons Lancer, Arrêter et Récupération.

## Limites

- L’état est lu par interrogation : il peut avoir quelques minutes de retard (voir l’intervalle de rafraîchissement).
- Le protocole du cloud Maytronics n’est pas public : l’intégration suit celui décrypté par la communauté. Maytronics peut le modifier à tout moment.
- Un robot par compte.
- Fonctionne dans le monde entier, partout où l’application MyDolphin Plus fonctionne.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-maytronics-dolphin/issues). Ne publiez jamais votre mot de passe ni des journaux qui le contiennent.
