/* Amadia RH — moteur de calcul RH.
   Aucune dépendance : le même fichier sert au navigateur et aux tests Node. */
(function (root) {
  'use strict';

  /* ------------------------------------------------------------------ */
  /* Référentiels                                                        */
  /* ------------------------------------------------------------------ */

  const TYPES = {
    CDI:        { label: 'CDI',        long: 'Contrat à durée indéterminée', espace: 'permanents',  sansTerme: true },
    CDD:        { label: 'CDD',        long: 'Contrat à durée déterminée',   espace: 'permanents',  sansTerme: false },
    Prestation: { label: 'Prestation', long: 'Contrat de prestation',        espace: 'prestations', sansTerme: false, maxMois: 12 },
    Stage:      { label: 'Stage',      long: 'Convention de stage',          espace: 'stages',      sansTerme: false, maxMois: 6 }
  };

  /* Les CDI et CDD partagent un espace ; prestations et stages sont suivis séparément. */
  const ESPACES = {
    permanents:  { label: 'CDI & CDD',   titre: 'Personnel en contrat à durée indéterminée et déterminée', types: ['CDI', 'CDD'] },
    prestations: { label: 'Prestations', titre: 'Contrats de prestation de services',                      types: ['Prestation'] },
    stages:      { label: 'Stages',      titre: 'Conventions de stage',                                    types: ['Stage'] }
  };

  const MOTIFS_SORTIE = [
    'Fin de contrat', 'Démission', 'Licenciement', 'Rupture d’un commun accord',
    'Départ à la retraite', 'Abandon de poste', 'Décès', 'Autre'
  ];

  const sansTerme = type => !!(TYPES[type] && TYPES[type].sansTerme);

  /* ------------------------------------------------------------------ */
  /* Dates (midi local : aucune dérive de fuseau horaire)                */
  /* ------------------------------------------------------------------ */

  const jour = s => new Date(s + 'T12:00:00');
  const versISO = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const aujourdhuiISO = () => versISO(new Date());

  function dateValide(s) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return false;
    const d = jour(s);
    return !Number.isNaN(d.getTime()) && versISO(d) === s;
  }

  /* Ajoute des mois en ramenant au dernier jour du mois si nécessaire (31 janvier + 1 mois = 28/29 février). */
  function ajouterMois(depart, mois) {
    const d = jour(depart);
    const cible = d.getMonth() + (+mois || 0);
    const dernier = new Date(d.getFullYear(), cible + 1, 0).getDate();
    return new Date(d.getFullYear(), cible, Math.min(d.getDate(), dernier), 12);
  }

  const ajouterAnnees = (depart, annees) => ajouterMois(depart, (+annees || 0) * 12);
  const ajouterJours = (depart, n) => { const d = jour(depart); d.setDate(d.getDate() + n); return versISO(d); };
  const joursEntre = (du, au) => Math.round((jour(au) - jour(du)) / 864e5);

  /* Nombre de mois couverts par un contrat : du 1er au 31 janvier = 1 mois, la veille de l'anniversaire compte. */
  function nbMois(debut, fin) {
    const a = jour(debut), b = jour(fin);
    let n = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth();
    if (b.getDate() >= a.getDate() - 1) n++;
    return n;
  }

  /* Nombre de mois entiers écoulés entre deux dates : sert à l'ancienneté, pas à la durée d'un contrat. */
  function moisEcoules(debut, fin) {
    const a = jour(debut), b = jour(fin);
    let n = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth();
    if (b.getDate() < a.getDate()) n--;
    return n;
  }

  const finDeMois = (annee, mois) => versISO(new Date(annee, mois, 0, 12));

  /* ------------------------------------------------------------------ */
  /* Durées de contrat                                                   */
  /* ------------------------------------------------------------------ */

  /* Date de fin automatique : début + durée, moins un jour (la veille de l'anniversaire). */
  function dateFin(debut, annees, mois) {
    const total = (+annees || 0) * 12 + (+mois || 0);
    if (!dateValide(debut) || total <= 0) return '';
    const d = ajouterMois(debut, total);
    d.setDate(d.getDate() - 1);
    return versISO(d);
  }

  function dureeTexte(mois) {
    const m = Math.max(0, Math.round(+mois || 0));
    if (!m) return 'moins d’un mois';
    const a = Math.floor(m / 12), r = m % 12, parts = [];
    if (a) parts.push(a + ' an' + (a > 1 ? 's' : ''));
    if (r) parts.push(r + ' mois');
    return parts.join(' ');
  }

  /* ------------------------------------------------------------------ */
  /* Saisie : contrôles de cohérence                                     */
  /* ------------------------------------------------------------------ */

  function valider(a) {
    const annees = +a.annees || 0, mois = +a.mois || 0, total = annees * 12 + mois;
    const renouvellements = +a.renouvellements || 0;

    if (!a.nom || !String(a.nom).trim()) return 'Le nom est obligatoire.';
    if (!a.prenom || !String(a.prenom).trim()) return 'Le prénom est obligatoire.';
    if (!a.service || !String(a.service).trim()) return 'Le service est obligatoire.';
    if (!TYPES[a.type]) return 'Veuillez choisir un type de contrat.';
    if (!dateValide(a.debut)) return 'Veuillez saisir une date de début valide.';
    if (a.naissance && !dateValide(a.naissance)) return 'Veuillez saisir une date de naissance valide.';

    if (sansTerme(a.type)) {
      if (a.fin) return 'Un CDI n’a pas de date de fin : laissez le champ vide ou enregistrez un départ.';
    } else {
      if (!dateValide(a.fin)) return 'Veuillez saisir une date de fin valide.';
      if (a.fin < a.debut) return 'La date de fin ne peut pas précéder la date de début.';
      if (total < 1) return 'Indiquez une durée supérieure à zéro.';
    }

    if (a.type === 'Prestation' && (total > 12 || nbMois(a.debut, a.fin) > 12))
      return 'Une prestation est limitée à 12 mois.';

    if (a.type === 'Stage') {
      if (renouvellements > 1) return 'Un stage ne peut être renouvelé qu’une seule fois.';
      if (total !== 3 * (renouvellements + 1)) return 'Un stage dure 3 mois, ou 6 mois après son unique renouvellement.';
      if (nbMois(a.debut, a.fin) > 3 * (renouvellements + 1)) return 'La date de fin dépasse la durée autorisée pour ce stage.';
    }

    if (a.dateSortie) {
      if (!dateValide(a.dateSortie)) return 'Veuillez saisir une date de départ valide.';
      if (a.dateSortie < a.debut) return 'La date de départ ne peut pas précéder la date de début.';
      if (!a.motifSortie) return 'Veuillez préciser le motif du départ.';
    }
    if (a.motifSortie && !a.dateSortie) return 'Veuillez saisir la date du départ.';

    return '';
  }

  /* ------------------------------------------------------------------ */
  /* Présence dans l'effectif, entrées et sorties                        */
  /* ------------------------------------------------------------------ */

  /* Sortie réellement constatée : départ enregistré, ou échéance de contrat déjà passée. */
  function sortieEffective(a, ref) {
    const now = dateValide(ref) ? ref : aujourdhuiISO();
    if (dateValide(a.dateSortie)) return a.dateSortie;
    if (!sansTerme(a.type) && dateValide(a.fin) && a.fin <= now) return a.fin;
    return '';
  }

  function presentLe(a, date, ref) {
    if (!dateValide(a.debut) || a.debut > date) return false;
    const sortie = sortieEffective(a, ref);
    return !sortie || sortie >= date;
  }

  const effectifLe = (liste, date, ref) => liste.filter(a => presentLe(a, date, ref)).length;

  function anciennete(a, ref) {
    const now = dateValide(ref) ? ref : aujourdhuiISO();
    if (!dateValide(a.debut)) return 0;
    return Math.max(0, moisEcoules(a.debut, sortieEffective(a, ref) || now));
  }

  function dureeContrat(a, ref) {
    if (sansTerme(a.type)) return anciennete(a, ref);
    const total = (+a.annees || 0) * 12 + (+a.mois || 0);
    if (total) return total;
    return dateValide(a.debut) && dateValide(a.fin) ? Math.max(0, nbMois(a.debut, a.fin)) : 0;
  }

  /* Statut opérationnel d'un agent, utilisé partout dans l'interface. */
  function statut(a, ref) {
    const now = dateValide(ref) ? ref : aujourdhuiISO();
    if (dateValide(a.dateSortie)) {
      return a.dateSortie <= now
        ? { cle: 'sorti', label: 'Sorti', jours: joursEntre(now, a.dateSortie) }
        : { cle: 'preavis', label: 'Départ programmé', jours: joursEntre(now, a.dateSortie) };
    }
    if (sansTerme(a.type)) return { cle: 'permanent', label: 'En poste', jours: null };
    if (!dateValide(a.fin)) return { cle: 'incomplet', label: 'À compléter', jours: null };
    const jours = joursEntre(now, a.fin);
    if (jours < 0) return { cle: 'expire', label: 'Échu', jours };
    if (jours <= 30) return { cle: 'urgent', label: 'Échéance ' + jours + ' j', jours };
    if (jours <= 90) return { cle: 'proche', label: 'Échéance ' + jours + ' j', jours };
    return { cle: 'actif', label: 'En cours', jours };
  }

  /* ------------------------------------------------------------------ */
  /* Indicateurs de période et turn-over                                 */
  /* ------------------------------------------------------------------ */

  const taux = (n, d) => (d > 0 ? Math.round((n / d) * 1000) / 10 : 0);
  const arrondi = n => Math.round(n * 10) / 10;

  /* Effectif moyen d'une période : moyenne des effectifs relevés à l'ouverture puis en fin de chaque mois.
     Un service dont l'effectif est nul au 1er janvier et au 31 décembre garde ainsi un effectif moyen réaliste. */
  function effectifMoyen(liste, du, au, ref) {
    const releves = [effectifLe(liste, ajouterJours(du, -1), ref)];
    let annee = +du.slice(0, 4), mois = +du.slice(5, 7);
    for (let garde = 0; garde < 600; garde++) {
      const fin = finDeMois(annee, mois);
      releves.push(effectifLe(liste, fin > au ? au : fin, ref));
      if (fin >= au) break;
      if (++mois > 12) { mois = 1; annee++; }
    }
    return releves.reduce((s, x) => s + x, 0) / releves.length;
  }

  /* Indicateurs d'une période : effectifs d'ouverture/clôture, entrées, sorties et taux. */
  function indicateurs(liste, du, au, ref) {
    const ouverture = effectifLe(liste, ajouterJours(du, -1), ref);
    const cloture = effectifLe(liste, au, ref);
    const entrees = liste.filter(a => dateValide(a.debut) && a.debut >= du && a.debut <= au);
    const sorties = liste.filter(a => { const s = sortieEffective(a, ref); return s && s >= du && s <= au; });
    const moyen = effectifMoyen(liste, du, au, ref);

    return {
      du, au, ouverture, cloture,
      effectifMoyen: arrondi(moyen),
      entrees: entrees.length,
      sorties: sorties.length,
      listeEntrees: entrees,
      listeSorties: sorties,
      variation: cloture - ouverture,
      /* Taux de rotation classique : moyenne des entrées et sorties rapportée à l'effectif moyen. */
      turnover: taux((entrees.length + sorties.length) / 2, moyen),
      tauxEntree: taux(entrees.length, moyen),
      tauxSortie: taux(sorties.length, moyen),
      tauxStabilite: moyen > 0 ? arrondi(100 - taux(sorties.length, moyen)) : 0
    };
  }

  const indicateursAnnee = (liste, annee, ref) => indicateurs(liste, annee + '-01-01', annee + '-12-31', ref);

  const indicateursMois = (liste, annee, mois, ref) =>
    indicateurs(liste, annee + '-' + String(mois).padStart(2, '0') + '-01', finDeMois(annee, mois), ref);

  /* Douze mois d'une année, prêts pour un graphique ou un tableau comparatif. */
  const serieMensuelle = (liste, annee, ref) =>
    Array.from({ length: 12 }, (_, i) => indicateursMois(liste, annee, i + 1, ref));

  /* Écart entre deux périodes : en unités, en pourcentage et en points de taux. */
  function comparer(actuel, precedent) {
    const ecartPct = (a, b) => (b > 0 ? Math.round(((a - b) / b) * 1000) / 10 : null);
    return {
      effectif:  { valeur: actuel.cloture,   ecart: actuel.cloture - precedent.cloture,   pct: ecartPct(actuel.cloture, precedent.cloture) },
      entrees:   { valeur: actuel.entrees,   ecart: actuel.entrees - precedent.entrees,   pct: ecartPct(actuel.entrees, precedent.entrees) },
      sorties:   { valeur: actuel.sorties,   ecart: actuel.sorties - precedent.sorties,   pct: ecartPct(actuel.sorties, precedent.sorties) },
      turnover:  { valeur: actuel.turnover,  points: arrondi(actuel.turnover - precedent.turnover) },
      tauxSortie:{ valeur: actuel.tauxSortie, points: arrondi(actuel.tauxSortie - precedent.tauxSortie) }
    };
  }

  function anneesDisponibles(liste) {
    const annees = liste.filter(a => dateValide(a.debut)).map(a => +a.debut.slice(0, 4));
    const courante = new Date().getFullYear();
    if (!annees.length) return [courante];
    const min = Math.min(...annees), max = Math.max(Math.max(...annees), courante), out = [];
    for (let y = min; y <= max; y++) out.push(y);
    return out;
  }

  /* ------------------------------------------------------------------ */
  /* Répartitions en pourcentage                                         */
  /* ------------------------------------------------------------------ */

  function repartition(liste, cle) {
    const compte = new Map();
    liste.forEach(a => { const k = cle(a) || 'Non renseigné'; compte.set(k, (compte.get(k) || 0) + 1); });
    const total = liste.length;
    return [...compte.entries()]
      .map(([label, nombre]) => ({ label, nombre, pct: total ? Math.round((nombre / total) * 1000) / 10 : 0 }))
      .sort((x, y) => y.nombre - x.nombre || String(x.label).localeCompare(String(y.label)));
  }

  function age(a, ref) {
    const now = dateValide(ref) ? ref : aujourdhuiISO();
    if (dateValide(a.naissance)) {
      let n = +now.slice(0, 4) - +a.naissance.slice(0, 4);
      if (now.slice(5) < a.naissance.slice(5)) n--;
      return n;
    }
    return Number.isFinite(+a.anneeNaissance) && +a.anneeNaissance > 1900 ? +now.slice(0, 4) - +a.anneeNaissance : null;
  }

  function trancheAge(ans) {
    if (!Number.isFinite(ans)) return 'Non renseigné';
    if (ans < 25) return 'Moins de 25 ans';
    if (ans < 35) return '25 – 34 ans';
    if (ans < 45) return '35 – 44 ans';
    if (ans < 55) return '45 – 54 ans';
    return '55 ans et plus';
  }

  function trancheAnciennete(mois) {
    if (mois < 12) return 'Moins d’un an';
    if (mois < 36) return '1 à 3 ans';
    if (mois < 60) return '3 à 5 ans';
    if (mois < 120) return '5 à 10 ans';
    return '10 ans et plus';
  }

  const api = {
    TYPES, ESPACES, MOTIFS_SORTIE, sansTerme,
    versISO, aujourdhuiISO, dateValide, ajouterMois, ajouterAnnees, ajouterJours, joursEntre, nbMois, moisEcoules, finDeMois,
    dateFin, dureeTexte, valider,
    sortieEffective, presentLe, effectifLe, effectifMoyen, anciennete, dureeContrat, statut,
    indicateurs, indicateursAnnee, indicateursMois, serieMensuelle, comparer, anneesDisponibles,
    repartition, age, trancheAge, trancheAnciennete
  };

  if (typeof module !== 'undefined') module.exports = api;
  root.HR = api;
})(typeof window === 'undefined' ? globalThis : window);
