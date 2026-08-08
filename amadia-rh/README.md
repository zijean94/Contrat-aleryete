# Amadia RH — Gestion du personnel et des contrats

Application de gestion du personnel du **Centre médico-chirurgical Amadia Hwaradugu** :
dossiers individuels, contrats, calcul automatique des échéances, statistiques en pourcentage
et suivi du turn-over avec comparaison d'une année sur l'autre.

Elle fonctionne dans un simple navigateur, **sans installation technique, sans compte et sans connexion internet**.

---

## 1. Démarrer

**Le plus simple :** ouvrir le fichier `index.html` par un double-clic.

**Pour l'utiliser comme une vraie application** (icône sur le téléphone ou le bureau), publiez le dossier
sur GitHub Pages : dans le dépôt, ouvrez **Settings → Pages**, choisissez *Deploy from a branch*,
la branche voulue et le dossier `/ (root)`, puis ouvrez l'adresse fournie.

Ensuite :
- **Android / ordinateur** : ouvrir l'adresse dans Chrome ou Edge, puis *Installer l'application*
  (un bouton **Installer** apparaît aussi en haut à droite).
- **iPhone / iPad** : ouvrir dans Safari, appuyer sur *Partager*, puis *Sur l'écran d'accueil*.

Une fois installée, l'application s'ouvre et fonctionne **hors connexion**.

---

## 2. Les sept écrans

| Écran | À quoi il sert |
|---|---|
| **Tableau de bord** | Effectif présent, échéances des 90 prochains jours, turn-over de l'année en cours comparé à l'année précédente, répartitions clés. |
| **Statistiques** | Toutes les rubriques en pourcentage : type de contrat, service, sexe, tranches d'âge, ancienneté, poste, situation. Au choix sur l'effectif présent ou sur l'historique complet. |
| **Turn-over** | Comparaison annuelle N / N‑1, détail mois par mois, turn-over par service, motifs de départ, liste des entrées et des sorties. |
| **CDI & CDD** | Les deux types réunis dans un même espace, avec un filtre pour n'afficher que l'un ou l'autre. |
| **Prestations** | Espace séparé, réservé aux contrats de prestation. |
| **Stages** | Espace séparé, réservé aux conventions de stage. |
| **Sauvegarde** | Export Excel (CSV), sauvegarde et restauration des dossiers, réinitialisation. |

---

## 3. Créer un dossier

Bouton **＋ Nouvel agent**, puis :

1. **Identité** — prénom, nom, matricule, sexe, date de naissance (ou seulement l'année si la date est inconnue).
2. **Affectation** — service et poste. Les valeurs déjà saisies sont proposées automatiquement.
3. **Contrat** — type, date de début, puis la durée en **années et mois**.
   👉 **La date de fin se calcule toute seule**, et reste modifiable si le contrat prévoit autre chose.
4. **Départ** — à remplir le moment venu. Un départ enregistré retire l'agent de l'effectif
   et alimente automatiquement le calcul du turn-over.

### Règles appliquées à la saisie

| Type | Règle |
|---|---|
| **CDI** | Sans terme : les champs de durée et de date de fin disparaissent. |
| **CDD** | Durée libre, exprimée en années et mois. |
| **Prestation** | 12 mois maximum. |
| **Stage** | 3 mois, renouvelable **une seule fois** (6 mois au total). |

Le calcul de l'échéance gère les fins de mois : un contrat d'un mois débuté le 31 janvier
se termine le 28 février (ou le 29 en année bissextile).

---

## 4. Comment le turn-over est calculé

**Effectif moyen** — moyenne des effectifs relevés à l'ouverture de la période, puis à la fin de chaque mois.
Cette méthode évite qu'un service vide au 1ᵉʳ janvier comme au 31 décembre, mais qui a connu des mouvements
dans l'année, n'affiche un turn-over nul.

**Taux de turn-over** = (entrées + sorties) ÷ 2, rapporté à l'effectif moyen.

Sont également fournis le **taux d'entrée**, le **taux de sortie**, le **taux de stabilité** et la **variation nette**,
chacun comparé à l'année précédente. Les écarts s'affichent en **points** pour les taux et en **valeur absolue**
pour les effectifs : vert quand l'évolution est favorable, rouge sinon.

Une sortie est comptée lorsqu'un départ a été enregistré, ou lorsqu'un contrat est arrivé à échéance.
Les échéances futures ne sont donc pas comptabilisées comme des sorties déjà survenues.

---

## 5. Sauvegarder les données

> ⚠️ Les dossiers sont enregistrés **uniquement sur l'appareil utilisé**, dans le navigateur.
> Vider l'historique du navigateur les efface également.

Depuis l'écran **Sauvegarde** :
- **Exporter en CSV** — s'ouvre directement dans Excel, pour vos rapports.
- **Télécharger la sauvegarde** — fichier à conserver, ou à importer sur un autre appareil.
- **Importer une sauvegarde** — remplace les dossiers présents sur l'appareil.

Effectuez une sauvegarde régulièrement, et avant tout changement de téléphone ou d'ordinateur.

L'application est livrée avec quelques dossiers de démonstration : depuis l'écran **Sauvegarde**,
choisissez **Tout effacer** avant de saisir vos données réelles.

---

## 6. Pour aller plus loin

Cette version couvre un usage **individuel**, sur un ou plusieurs appareils synchronisés par export/import.
Un usage **partagé en temps réel** entre plusieurs gestionnaires, avec comptes et notifications automatiques
des échéances, suppose un serveur et une base de données — c'est l'étape suivante naturelle.

---

## Contenu du dossier

| Fichier | Rôle |
|---|---|
| `index.html` | Structure des écrans |
| `style.css` | Habillage, affichage mobile et impression |
| `hr.js` | Moteur de calcul : durées, effectifs, taux, répartitions |
| `app.js` | Interface, écrans et enregistrement des données |
| `test-hr.js` | 81 tests de vérification des calculs |
| `sw.js`, `manifest.webmanifest`, `icon.svg` | Installation et fonctionnement hors connexion |

### Vérifier les calculs

```bash
node test-hr.js
```
