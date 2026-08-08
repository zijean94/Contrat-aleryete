/* Tests du moteur de calcul : node test-hr.js */
const assert = require('assert');
const HR = require('./hr.js');

let n = 0;
const ok = (condition, titre) => { assert.ok(condition, titre); n++; };
const eq = (a, b, titre) => { assert.strictEqual(a, b, titre + ' — attendu ' + b + ', obtenu ' + a); n++; };

/* ---------------- Calcul automatique de la date de fin ---------------- */
eq(HR.dateFin('2026-01-01', 1, 0), '2026-12-31', 'un an à partir du 1er janvier');
eq(HR.dateFin('2026-01-01', 0, 6), '2026-06-30', 'six mois');
eq(HR.dateFin('2026-03-15', 2, 3), '2028-06-14', 'deux ans et trois mois');
eq(HR.dateFin('2024-01-31', 0, 1), '2024-02-28', 'fin de mois ramenée au 28 février');
eq(HR.dateFin('2024-02-29', 1, 0), '2025-02-27', 'année bissextile');
eq(HR.dateFin('2026-01-01', 0, 0), '', 'durée nulle : pas de date calculée');
eq(HR.dateFin('', 1, 0), '', 'sans date de début : pas de calcul');

/* ---------------- Libellé des durées ---------------- */
eq(HR.dureeTexte(18), '1 an 6 mois', 'durée en années et mois');
eq(HR.dureeTexte(24), '2 ans', 'durée en années pleines');
eq(HR.dureeTexte(7), '7 mois', 'durée en mois seuls');

/* ---------------- Validation par type de contrat ---------------- */
const base = { nom: 'Kaboré', prenom: 'Awa', service: 'Bloc opératoire', debut: '2026-01-01', annees: 1, mois: 0, fin: '2026-12-31', renouvellements: 0 };

eq(HR.valider({ ...base, type: 'CDD' }), '', 'CDD d’un an valide');
eq(HR.valider({ ...base, type: 'CDI', fin: '', annees: 0, mois: 0 }), '', 'CDI sans date de fin');
ok(/CDI n’a pas de date de fin/.test(HR.valider({ ...base, type: 'CDI' })), 'CDI avec date de fin refusé');
ok(/nom est obligatoire/.test(HR.valider({ ...base, type: 'CDD', nom: '' })), 'nom obligatoire');
ok(/service est obligatoire/.test(HR.valider({ ...base, type: 'CDD', service: '' })), 'service obligatoire');
ok(/précéder/.test(HR.valider({ ...base, type: 'CDD', fin: '2025-12-31' })), 'fin avant début refusée');

eq(HR.valider({ ...base, type: 'Prestation' }), '', 'prestation de 12 mois acceptée');
ok(/12 mois/.test(HR.valider({ ...base, type: 'Prestation', annees: 1, mois: 1, fin: '2027-01-31' })), 'prestation au-delà de 12 mois refusée');

eq(HR.valider({ ...base, type: 'Stage', annees: 0, mois: 3, fin: '2026-03-31' }), '', 'stage de 3 mois accepté');
eq(HR.valider({ ...base, type: 'Stage', annees: 0, mois: 6, fin: '2026-06-30', renouvellements: 1 }), '', 'stage renouvelé une fois');
ok(/seule fois/.test(HR.valider({ ...base, type: 'Stage', annees: 0, mois: 3, fin: '2026-03-31', renouvellements: 2 })), 'stage renouvelé deux fois refusé');
ok(/3 mois/.test(HR.valider({ ...base, type: 'Stage', annees: 0, mois: 4, fin: '2026-04-30' })), 'stage de 4 mois refusé');

ok(/motif du départ/.test(HR.valider({ ...base, type: 'CDD', dateSortie: '2026-06-30' })), 'départ sans motif refusé');
ok(/date du départ/.test(HR.valider({ ...base, type: 'CDD', motifSortie: 'Démission' })), 'motif sans date refusé');
ok(/précéder la date de début/.test(HR.valider({ ...base, type: 'CDD', dateSortie: '2025-06-30', motifSortie: 'Démission' })), 'départ avant l’embauche refusé');

/* ---------------- Présence dans l'effectif ---------------- */
const cdi = { type: 'CDI', debut: '2020-03-01', fin: '' };
const cdd = { type: 'CDD', debut: '2026-01-01', fin: '2026-06-30' };
const parti = { type: 'CDI', debut: '2019-01-01', fin: '', dateSortie: '2026-04-30', motifSortie: 'Démission' };
const REF = '2026-12-31';

ok(HR.presentLe(cdi, '2026-01-01', REF), 'CDI présent');
ok(!HR.presentLe(cdi, '2019-01-01', REF), 'CDI absent avant son embauche');
ok(HR.presentLe(cdd, '2026-06-30', REF), 'CDD présent le dernier jour');
ok(!HR.presentLe(cdd, '2026-07-01', REF), 'CDD absent le lendemain de l’échéance');
ok(HR.presentLe(parti, '2026-04-30', REF), 'agent présent le jour de son départ');
ok(!HR.presentLe(parti, '2026-05-01', REF), 'agent absent après son départ');
eq(HR.effectifLe([cdi, cdd, parti], '2026-03-01', REF), 3, 'effectif au 1er mars');
eq(HR.effectifLe([cdi, cdd, parti], '2026-08-01', REF), 1, 'effectif au 1er août');

/* ---------------- Turn-over ---------------- */
/* Ouverture 2 agents, 2 entrées, 2 sorties, clôture 2. */
const equipe = [
  { type: 'CDI', debut: '2024-01-01', fin: '' },
  { type: 'CDI', debut: '2024-01-01', fin: '', dateSortie: '2026-03-31', motifSortie: 'Démission' },
  { type: 'CDD', debut: '2026-02-01', fin: '2026-07-31' },
  { type: 'CDI', debut: '2026-09-01', fin: '' }
];
const a2026 = HR.indicateursAnnee(equipe, 2026, REF);
eq(a2026.ouverture, 2, 'effectif au 1er janvier 2026');
eq(a2026.cloture, 2, 'effectif au 31 décembre 2026');
eq(a2026.entrees, 2, 'deux entrées en 2026');
eq(a2026.sorties, 2, 'deux sorties en 2026');
/* Effectif moyen = moyenne de 13 relevés (ouverture + fin de chaque mois) : 27 / 13 = 2,1. */
eq(a2026.effectifMoyen, 2.1, 'effectif moyen sur les relevés mensuels');
eq(a2026.turnover, 96.3, 'taux de turn-over');
eq(a2026.tauxSortie, 96.3, 'taux de sortie');
eq(a2026.tauxEntree, 96.3, 'taux d’entrée');
eq(a2026.variation, 0, 'variation nette d’effectif');

/* Un service vide au 1er janvier comme au 31 décembre conserve un turn-over mesurable. */
const passage = [{ type: 'Prestation', debut: '2026-02-01', fin: '2026-07-31' }];
const p2026 = HR.indicateursAnnee(passage, 2026, REF);
eq(p2026.ouverture, 0, 'aucun agent à l’ouverture');
eq(p2026.cloture, 0, 'aucun agent à la clôture');
eq(p2026.entrees, 1, 'une entrée dans l’année');
eq(p2026.sorties, 1, 'une sortie dans l’année');
ok(p2026.effectifMoyen > 0, 'effectif moyen non nul malgré des bornes vides');
ok(p2026.turnover > 0, 'turn-over mesurable malgré des bornes vides');

const a2025 = HR.indicateursAnnee(equipe, 2025, REF);
eq(a2025.entrees, 0, 'aucune entrée en 2025');
eq(a2025.sorties, 0, 'aucune sortie en 2025');
eq(a2025.turnover, 0, 'turn-over nul en 2025');

const ecart = HR.comparer(a2026, a2025);
eq(ecart.turnover.points, 96.3, 'écart de turn-over en points');
eq(ecart.sorties.ecart, 2, 'écart du nombre de sorties');
eq(ecart.effectif.pct, 0, 'effectif stable d’une année sur l’autre');
eq(HR.comparer(a2025, a2025).entrees.pct, null, 'pas de pourcentage quand la base est nulle');

const mars = HR.indicateursMois(equipe, 2026, 3, REF);
eq(mars.sorties, 1, 'une sortie en mars 2026');
eq(HR.indicateursMois(equipe, 2026, 2, REF).entrees, 1, 'une entrée en février 2026');
eq(HR.serieMensuelle(equipe, 2026, REF).length, 12, 'série de douze mois');
eq(HR.finDeMois(2024, 2), '2024-02-29', 'dernier jour de février bissextile');

/* ---------------- Ancienneté et statuts ---------------- */
eq(HR.anciennete({ type: 'CDI', debut: '2024-01-01', fin: '' }, '2026-01-01'), 24, 'ancienneté de deux ans');
eq(HR.dureeContrat({ type: 'CDD', debut: '2026-01-01', fin: '2026-12-31', annees: 1, mois: 0 }), 12, 'durée du CDD en mois');
eq(HR.statut({ type: 'CDI', debut: '2020-01-01', fin: '' }, REF).cle, 'permanent', 'statut d’un CDI');
eq(HR.statut({ type: 'CDD', debut: '2026-01-01', fin: '2026-06-30' }, '2026-06-20').cle, 'urgent', 'échéance dans moins de 30 jours');
eq(HR.statut({ type: 'CDD', debut: '2026-01-01', fin: '2026-06-30' }, '2026-05-01').cle, 'proche', 'échéance dans moins de 90 jours');
eq(HR.statut({ type: 'CDD', debut: '2026-01-01', fin: '2026-06-30' }, '2026-01-05').cle, 'actif', 'contrat en cours');
eq(HR.statut({ type: 'CDD', debut: '2026-01-01', fin: '2026-06-30' }, '2026-08-01').cle, 'expire', 'contrat échu');
eq(HR.statut(parti, REF).cle, 'sorti', 'agent sorti des effectifs');

/* ---------------- Répartitions et pourcentages ---------------- */
const effectif = [
  { service: 'Bloc', type: 'CDI' }, { service: 'Bloc', type: 'CDD' },
  { service: 'Laboratoire', type: 'CDI' }, { service: 'Laboratoire', type: 'Stage' }
];
const parService = HR.repartition(effectif, a => a.service);
eq(parService.length, 2, 'deux services distincts');
eq(parService[0].nombre, 2, 'deux agents dans le premier service');
eq(parService[0].pct, 50, 'soit 50 % de l’effectif');
eq(HR.repartition([], a => a.service).length, 0, 'répartition vide sur une liste vide');
eq(HR.repartition([{ service: '' }], a => a.service)[0].label, 'Non renseigné', 'valeur manquante étiquetée');

eq(HR.age({ naissance: '1990-06-15' }, '2026-06-14'), 35, 'âge la veille de l’anniversaire');
eq(HR.age({ naissance: '1990-06-15' }, '2026-06-15'), 36, 'âge le jour de l’anniversaire');
eq(HR.age({ anneeNaissance: 1990 }, '2026-06-15'), 36, 'âge à partir de la seule année');
eq(HR.age({}, '2026-06-15'), null, 'âge inconnu');
eq(HR.trancheAge(30), '25 – 34 ans', 'tranche d’âge');
eq(HR.trancheAge(null), 'Non renseigné', 'tranche d’âge inconnue');
eq(HR.trancheAnciennete(48), '3 à 5 ans', 'tranche d’ancienneté');

/* ---------------- Années disponibles ---------------- */
ok(HR.anneesDisponibles(equipe).includes(2024), 'la première année d’embauche est proposée');
eq(HR.anneesDisponibles([]).length, 1, 'année courante par défaut');

console.log('OK — ' + n + ' tests passés.');
