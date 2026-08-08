/* Amadia RH — interface. Les données sont enregistrées dans le navigateur (localStorage). */
(function () {
  'use strict';

  const CLE = 'amadia-rh';
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const MOIS_COURTS = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'];

  /* ------------------------------------------------------------------ */
  /* Données de démonstration (remplaçables depuis l'écran Sauvegarde)   */
  /* ------------------------------------------------------------------ */

  const DEMO = [
    ['Awa', 'Kaboré', 'Femme', '1988-04-12', 'Bloc opératoire', 'Infirmière anesthésiste', 'CDI', '2021-03-01', 0, 0, '', 0, '', ''],
    ['Issa', 'Ouédraogo', 'Homme', '1979-11-05', 'Direction', 'Médecin-chef', 'CDI', '2019-01-15', 0, 0, '', 0, '', ''],
    ['Mariam', 'Sawadogo', 'Femme', '1993-07-22', 'Maternité', 'Sage-femme', 'CDI', '2022-09-01', 0, 0, '', 0, '', ''],
    ['Paul', 'Zongo', 'Homme', '1985-02-18', 'Laboratoire', 'Technicien de laboratoire', 'CDD', '2026-01-05', 1, 0, '2027-01-04', 0, '', ''],
    ['Fatimata', 'Compaoré', 'Femme', '1996-05-30', 'Consultations', 'Infirmière', 'CDD', '2026-03-01', 0, 6, '2026-08-31', 0, '', ''],
    ['Salif', 'Traoré', 'Homme', '1990-09-14', 'Imagerie', 'Manipulateur radio', 'CDI', '2020-06-01', 0, 0, '', 0, '', ''],
    ['Rasmata', 'Nikiéma', 'Femme', '1999-12-03', 'Pharmacie', 'Préparatrice en pharmacie', 'CDD', '2025-10-01', 1, 0, '2026-09-30', 0, '', ''],
    ['Boukary', 'Sanou', 'Homme', '1982-08-25', 'Maintenance', 'Technicien biomédical', 'Prestation', '2026-02-01', 0, 6, '2026-07-31', 0, '', ''],
    ['Aminata', 'Bationo', 'Femme', '2001-01-19', 'Finance', 'Stagiaire comptabilité', 'Stage', '2026-06-01', 0, 3, '2026-08-31', 0, '', ''],
    ['Jean-Marie', 'Ilboudo', 'Homme', '1975-03-08', 'Administration', 'Gestionnaire RH', 'CDI', '2018-05-02', 0, 0, '', 0, '', ''],
    ['Clarisse', 'Yaméogo', 'Femme', '1994-10-11', 'Maternité', 'Aide-soignante', 'CDD', '2024-04-01', 1, 0, '2025-03-31', 0, '2025-03-31', 'Fin de contrat'],
    ['Ousmane', 'Diallo', 'Homme', '1987-06-27', 'Informatique', 'Administrateur systèmes', 'Prestation', '2025-09-01', 1, 0, '2026-08-31', 0, '', ''],
    ['Habibou', 'Kaboré', 'Femme', '1992-02-14', 'Consultations', 'Infirmière', 'CDI', '2023-02-01', 0, 0, '', 0, '2026-04-30', 'Démission'],
    ['Adama', 'Ouattara', 'Homme', '1966-08-20', 'Hygiène', 'Agent d’entretien', 'CDI', '2017-11-06', 0, 0, '', 0, '', ''],
    ['Nadège', 'Sankara', 'Femme', '2000-03-25', 'Laboratoire', 'Stagiaire laboratoire', 'Stage', '2026-05-01', 0, 6, '2026-10-31', 1, '', '']
  ].map((l, i) => ({
    id: 1000 + i, prenom: l[0], nom: l[1], sexe: l[2], naissance: l[3], service: l[4], poste: l[5],
    type: l[6], debut: l[7], annees: l[8], mois: l[9], fin: l[10], renouvellements: l[11],
    dateSortie: l[12], motifSortie: l[13], matricule: 'AH-' + String(1000 + i).slice(1), reference: ''
  }));

  /* ------------------------------------------------------------------ */
  /* État                                                                */
  /* ------------------------------------------------------------------ */

  let agents = charger();
  let vue = 'bord';
  let editionId = null;
  let promptInstall = null;

  const filtres = {
    permanents: { texte: '', type: 'tous', statut: 'tous' },
    prestations: { texte: '', type: 'tous', statut: 'tous' },
    stages: { texte: '', type: 'tous', statut: 'tous' }
  };
  let statsPortee = 'presents';
  let anneeTurnover = new Date().getFullYear();
  let turnoverPortee = 'tous';

  function charger() {
    try {
      const brut = localStorage.getItem(CLE);
      if (!brut) return DEMO.slice();
      const liste = JSON.parse(brut);
      return Array.isArray(liste) ? liste : DEMO.slice();
    } catch { return DEMO.slice(); }
  }
  const enregistrer = () => localStorage.setItem(CLE, JSON.stringify(agents));

  /* ------------------------------------------------------------------ */
  /* Formats                                                             */
  /* ------------------------------------------------------------------ */

  const auj = () => HR.aujourdhuiISO();
  const nomComplet = a => `${a.prenom || ''} ${a.nom || ''}`.trim();

  const dateFR = d => (HR.dateValide(d)
    ? new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(d + 'T12:00:00'))
    : '—');

  const pct = n => (Number.isFinite(n) ? n.toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' %' : '—');
  const nb = n => (Number.isFinite(n) ? n.toLocaleString('fr-FR', { maximumFractionDigits: 1 }) : '—');

  const presents = liste => (liste || agents).filter(a => HR.presentLe(a, auj(), auj()));
  const parEspace = espace => agents.filter(a => HR.TYPES[a.type] && HR.TYPES[a.type].espace === espace);

  /* Badge d'écart : vert quand l'évolution est favorable, rouge sinon. */
  function ecart(valeur, { suffixe = '', inverse = false, points = false } = {}) {
    if (valeur === null || valeur === undefined || Number.isNaN(valeur)) return '<span class="delta neutre">—</span>';
    const zero = Math.abs(valeur) < 0.05;
    const bon = inverse ? valeur < 0 : valeur > 0;
    const classe = zero ? 'neutre' : bon ? 'bon' : 'mauvais';
    const signe = valeur > 0 ? '+' : valeur < 0 ? '−' : '';
    const texte = signe + nb(Math.abs(valeur)) + suffixe + (points ? ' pt' : '');
    return `<span class="delta ${classe}">${zero ? 'stable' : texte}</span>`;
  }

  function badge(a) {
    const s = HR.statut(a, auj());
    return `<span class="badge ${s.cle}">${esc(s.label)}</span>`;
  }

  /* ------------------------------------------------------------------ */
  /* Briques graphiques                                                  */
  /* ------------------------------------------------------------------ */

  /* Barres horizontales avec effectif et pourcentage. */
  function barres(rep, teinte) {
    if (!rep.length) return '<p class="vide">Aucune donnée.</p>';
    const max = Math.max(...rep.map(r => r.nombre)) || 1;
    return '<div class="barres">' + rep.map(r => `
      <div class="barre">
        <span class="etiq" title="${esc(r.label)}">${esc(r.label)}</span>
        <span class="piste"><i class="${teinte || ''}" style="width:${(r.nombre / max) * 100}%"></i></span>
        <b>${r.nombre}</b><span class="part">${pct(r.pct)}</span>
      </div>`).join('') + '</div>';
  }

  /* Anneau de répartition dessiné en CSS (aucune bibliothèque externe). */
  function anneau(rep) {
    if (!rep.length) return '<p class="vide">Aucune donnée.</p>';
    const teintes = ['#0f766e', '#2563eb', '#d97706', '#7c3aed', '#be123c', '#0891b2', '#65a30d'];
    let angle = 0;
    const tranches = rep.map((r, i) => {
      const debut = angle; angle += (r.pct / 100) * 360;
      return `${teintes[i % teintes.length]} ${debut}deg ${angle}deg`;
    }).join(',');
    const total = rep.reduce((s, r) => s + r.nombre, 0);
    return `<div class="anneau-bloc">
      <div class="anneau" style="background:conic-gradient(${tranches})"><span><b>${total}</b><small>agents</small></span></div>
      <ul class="legende">${rep.map((r, i) => `
        <li><i style="background:${teintes[i % teintes.length]}"></i>
        <span>${esc(r.label)}</span><b>${r.nombre}</b><em>${pct(r.pct)}</em></li>`).join('')}</ul>
    </div>`;
  }

  /* Colonnes mensuelles comparant deux séries (entrées / sorties). */
  function colonnes(series, libelles) {
    const max = Math.max(1, ...series.flat());
    return `<div class="colonnes">
      ${MOIS_COURTS.map((m, i) => `
        <div class="mois">
          <div class="piliers">
            ${series.map((serie, s) => `<i class="s${s}" style="height:${(serie[i] / max) * 100}%" title="${libelles[s]} ${m} : ${serie[i]}"></i>`).join('')}
          </div>
          <span>${m}</span>
        </div>`).join('')}
    </div>
    <div class="legende-plate">${libelles.map((l, s) => `<span><i class="s${s}"></i>${esc(l)}</span>`).join('')}</div>`;
  }

  function kpi(items) {
    return '<div class="kpis">' + items.map(k => `
      <article class="${k.ton || ''}">
        <span>${esc(k.titre)}</span>
        <strong>${k.valeur}</strong>
        <small>${k.note || ''}</small>
      </article>`).join('') + '</div>';
  }

  /* ------------------------------------------------------------------ */
  /* Écran : tableau de bord                                             */
  /* ------------------------------------------------------------------ */

  function ecranBord() {
    const effectif = presents();
    const annee = new Date().getFullYear();
    const courante = HR.indicateursAnnee(agents, annee, auj());
    const precedente = HR.indicateursAnnee(agents, annee - 1, auj());
    const cmp = HR.comparer(courante, precedente);

    const echeances = effectif
      .filter(a => { const s = HR.statut(a, auj()); return s.jours !== null && s.jours >= 0 && s.jours <= 90; })
      .sort((x, y) => x.fin.localeCompare(y.fin));
    const dans = n => echeances.filter(a => HR.joursEntre(auj(), a.fin) <= n).length;

    const parType = HR.repartition(effectif, a => a.type);

    $('#vue-bord').innerHTML = `
      <div class="intro">
        <div><span class="chapeau">Vue d’ensemble</span><h2>Effectif, échéances et rotation du personnel</h2></div>
        <p class="muted">Au ${dateFR(auj())}</p>
      </div>

      ${kpi([
        { titre: 'Effectif présent', valeur: effectif.length, note: `${parEspace('permanents').filter(a => HR.presentLe(a, auj(), auj())).length} en CDI &amp; CDD` },
        { titre: 'Échéances à 30 jours', valeur: dans(30), ton: dans(30) ? 'alerte' : '', note: `${dans(90)} dans les 90 jours` },
        { titre: `Turn-over ${annee}`, valeur: pct(courante.turnover), note: `${ecart(cmp.turnover.points, { suffixe: ' %', inverse: true, points: true })} vs ${annee - 1}` },
        { titre: `Mouvements ${annee}`, valeur: `${courante.entrees} / ${courante.sorties}`, note: 'entrées / sorties' }
      ])}

      <div class="grille-cartes">
        <article class="carte large">
          <h3>Échéances des 90 prochains jours</h3>
          ${echeances.length ? `<ul class="echeances">${echeances.slice(0, 8).map(a => `
            <li>
              <span><b>${esc(nomComplet(a))}</b><small>${esc(a.service)} · ${esc(HR.TYPES[a.type].label)} · ${dateFR(a.fin)}</small></span>
              ${badge(a)}
            </li>`).join('')}</ul>` : '<p class="vide">Aucune échéance dans les 90 prochains jours.</p>'}
        </article>

        <article class="carte">
          <h3>Répartition par type de contrat</h3>
          ${anneau(parType)}
        </article>

        <article class="carte">
          <h3>Effectif par service</h3>
          ${barres(HR.repartition(effectif, a => a.service))}
        </article>

        <article class="carte">
          <h3>Entrées et sorties ${annee}</h3>
          ${colonnes([
            HR.serieMensuelle(agents, annee, auj()).map(m => m.entrees),
            HR.serieMensuelle(agents, annee, auj()).map(m => m.sorties)
          ], ['Entrées', 'Sorties'])}
        </article>
      </div>`;
  }

  /* ------------------------------------------------------------------ */
  /* Écran : statistiques                                                */
  /* ------------------------------------------------------------------ */

  function ecranStats() {
    const base = statsPortee === 'presents' ? presents() : agents;
    const avecAge = base.map(a => HR.age(a, auj())).filter(Number.isFinite);
    const ageMoyen = avecAge.length ? Math.round(avecAge.reduce((s, x) => s + x, 0) / avecAge.length) : null;
    const ancMoyenne = base.length ? Math.round(base.reduce((s, a) => s + HR.anciennete(a, auj()), 0) / base.length) : 0;
    const dureeMoyenne = base.length ? Math.round(base.reduce((s, a) => s + HR.dureeContrat(a, auj()), 0) / base.length) : 0;

    const rubrique = (titre, rep, teinte) => `
      <article class="carte">
        <h3>${titre}</h3>
        ${barres(rep, teinte)}
      </article>`;

    $('#vue-stats').innerHTML = `
      <div class="intro">
        <div><span class="chapeau">Analyse</span><h2>Répartition du personnel en pourcentage</h2></div>
        <div class="segments" role="group" aria-label="Périmètre">
          <button class="${statsPortee === 'presents' ? 'on' : ''}" data-portee="presents">Effectif présent</button>
          <button class="${statsPortee === 'tous' ? 'on' : ''}" data-portee="tous">Tous les dossiers</button>
        </div>
      </div>

      ${kpi([
        { titre: 'Agents analysés', valeur: base.length, note: statsPortee === 'presents' ? 'Présents aujourd’hui' : 'Historique complet' },
        { titre: 'Âge moyen', valeur: ageMoyen === null ? '—' : ageMoyen + ' ans', note: `${avecAge.length} date${avecAge.length > 1 ? 's' : ''} de naissance connue${avecAge.length > 1 ? 's' : ''}` },
        { titre: 'Ancienneté moyenne', valeur: HR.dureeTexte(ancMoyenne), note: `${ancMoyenne} mois en moyenne` },
        { titre: 'Durée moyenne des contrats', valeur: HR.dureeTexte(dureeMoyenne), note: 'CDI comptés à l’ancienneté' }
      ])}

      <div class="grille-cartes">
        <article class="carte">
          <h3>Type de contrat</h3>
          ${anneau(HR.repartition(base, a => a.type))}
        </article>
        ${rubrique('Espace de suivi', HR.repartition(base, a => HR.ESPACES[HR.TYPES[a.type].espace].label), 'teal')}
        ${rubrique('Service', HR.repartition(base, a => a.service))}
        ${rubrique('Répartition femmes / hommes', HR.repartition(base, a => a.sexe), 'violet')}
        ${rubrique('Tranches d’âge', HR.repartition(base, a => HR.trancheAge(HR.age(a, auj()))), 'ambre')}
        ${rubrique('Ancienneté', HR.repartition(base, a => HR.trancheAnciennete(HR.anciennete(a, auj()))), 'teal')}
        ${rubrique('Poste occupé', HR.repartition(base, a => a.poste), 'violet')}
        ${rubrique('Situation du contrat', HR.repartition(base, a => HR.statut(a, auj()).cle === 'urgent' || HR.statut(a, auj()).cle === 'proche' ? 'Échéance à venir' : HR.statut(a, auj()).label), 'ambre')}
      </div>

      <article class="carte large">
        <h3>Détail par service</h3>
        <div class="tableau">
          <table>
            <thead><tr><th>Service</th><th>Agents</th><th>Part</th><th>CDI</th><th>CDD</th><th>Prestations</th><th>Stages</th><th>Ancienneté moyenne</th></tr></thead>
            <tbody>
              ${HR.repartition(base, a => a.service).map(r => {
                const lot = base.filter(a => (a.service || 'Non renseigné') === r.label);
                const compte = t => lot.filter(a => a.type === t).length;
                const anc = Math.round(lot.reduce((s, a) => s + HR.anciennete(a, auj()), 0) / (lot.length || 1));
                return `<tr>
                  <td><b>${esc(r.label)}</b></td><td>${r.nombre}</td><td>${pct(r.pct)}</td>
                  <td>${compte('CDI')}</td><td>${compte('CDD')}</td><td>${compte('Prestation')}</td><td>${compte('Stage')}</td>
                  <td>${HR.dureeTexte(anc)}</td>
                </tr>`;
              }).join('') || '<tr><td colspan="8" class="vide">Aucune donnée.</td></tr>'}
            </tbody>
          </table>
        </div>
      </article>`;

    $$('[data-portee]').forEach(b => b.onclick = () => { statsPortee = b.dataset.portee; ecranStats(); });
  }

  /* ------------------------------------------------------------------ */
  /* Écran : turn-over                                                   */
  /* ------------------------------------------------------------------ */

  function ecranTurnover() {
    const perimetre = turnoverPortee === 'tous' ? agents : parEspace(turnoverPortee);
    const annees = HR.anneesDisponibles(agents);
    if (!annees.includes(anneeTurnover)) anneeTurnover = annees[annees.length - 1];

    const courante = HR.indicateursAnnee(perimetre, anneeTurnover, auj());
    const precedente = HR.indicateursAnnee(perimetre, anneeTurnover - 1, auj());
    const cmp = HR.comparer(courante, precedente);

    const serieN = HR.serieMensuelle(perimetre, anneeTurnover, auj());
    const serieN1 = HR.serieMensuelle(perimetre, anneeTurnover - 1, auj());

    const ligne = (libelle, a, b, format = nb, options = {}) => `
      <tr>
        <td>${libelle}</td>
        <td><b>${format(a)}</b></td>
        <td>${format(b)}</td>
        <td>${ecart(Math.round((a - b) * 10) / 10, options)}</td>
      </tr>`;

    /* Turn-over calculé service par service sur l'année sélectionnée. */
    const services = [...new Set(perimetre.map(a => a.service || 'Non renseigné'))].sort();
    const parService = services.map(s => {
      const lot = perimetre.filter(a => (a.service || 'Non renseigné') === s);
      const n = HR.indicateursAnnee(lot, anneeTurnover, auj());
      const n1 = HR.indicateursAnnee(lot, anneeTurnover - 1, auj());
      return { service: s, n, n1, points: Math.round((n.turnover - n1.turnover) * 10) / 10 };
    }).sort((x, y) => y.n.turnover - x.n.turnover);

    const sorties = courante.listeSorties;
    const motifs = HR.repartition(sorties, a => a.motifSortie || (a.dateSortie ? 'Autre' : 'Fin de contrat'));

    $('#vue-turnover').innerHTML = `
      <div class="intro">
        <div><span class="chapeau">Rotation du personnel</span><h2>Turn-over ${anneeTurnover} et comparaison avec ${anneeTurnover - 1}</h2></div>
        <div class="filtres-intro">
          <label class="champ-inline">Année
            <select id="selAnnee">${annees.slice().reverse().map(y => `<option value="${y}" ${y === anneeTurnover ? 'selected' : ''}>${y}</option>`).join('')}</select>
          </label>
          <label class="champ-inline">Périmètre
            <select id="selPortee">
              <option value="tous" ${turnoverPortee === 'tous' ? 'selected' : ''}>Tout le personnel</option>
              ${Object.entries(HR.ESPACES).map(([k, e]) => `<option value="${k}" ${turnoverPortee === k ? 'selected' : ''}>${esc(e.label)}</option>`).join('')}
            </select>
          </label>
        </div>
      </div>

      ${kpi([
        { titre: 'Taux de turn-over', valeur: pct(courante.turnover), ton: courante.turnover > precedente.turnover ? 'alerte' : '', note: `${ecart(cmp.turnover.points, { suffixe: ' %', inverse: true, points: true })} vs ${anneeTurnover - 1}` },
        { titre: 'Entrées', valeur: courante.entrees, note: `${ecart(cmp.entrees.ecart)} vs ${anneeTurnover - 1}` },
        { titre: 'Sorties', valeur: courante.sorties, note: `${ecart(cmp.sorties.ecart, { inverse: true })} vs ${anneeTurnover - 1}` },
        { titre: 'Effectif au 31/12', valeur: courante.cloture, note: `${ecart(cmp.effectif.ecart)} vs ${anneeTurnover - 1}` }
      ])}

      <div class="grille-cartes">
        <article class="carte large">
          <h3>Comparaison annuelle</h3>
          <div class="tableau">
            <table>
              <thead><tr><th>Indicateur</th><th>${anneeTurnover}</th><th>${anneeTurnover - 1}</th><th>Évolution</th></tr></thead>
              <tbody>
                ${ligne('Effectif au 1<sup>er</sup> janvier', courante.ouverture, precedente.ouverture)}
                ${ligne('Effectif au 31 décembre', courante.cloture, precedente.cloture)}
                ${ligne('Effectif moyen', courante.effectifMoyen, precedente.effectifMoyen)}
                ${ligne('Entrées', courante.entrees, precedente.entrees)}
                ${ligne('Sorties', courante.sorties, precedente.sorties, nb, { inverse: true })}
                ${ligne('Variation nette', courante.variation, precedente.variation)}
                ${ligne('Taux d’entrée', courante.tauxEntree, precedente.tauxEntree, pct, { points: true })}
                ${ligne('Taux de sortie', courante.tauxSortie, precedente.tauxSortie, pct, { inverse: true, points: true })}
                ${ligne('<b>Taux de turn-over</b>', courante.turnover, precedente.turnover, pct, { inverse: true, points: true })}
                ${ligne('Taux de stabilité', courante.tauxStabilite, precedente.tauxStabilite, pct, { points: true })}
              </tbody>
            </table>
          </div>
          <p class="note">Turn-over = (entrées + sorties) ÷ 2, rapporté à l’effectif moyen — lui-même établi sur la moyenne des effectifs relevés en fin de chaque mois.</p>
        </article>

        <article class="carte">
          <h3>Motifs de départ ${anneeTurnover}</h3>
          ${motifs.length ? barres(motifs, 'ambre') : '<p class="vide">Aucun départ enregistré sur l’année.</p>'}
        </article>

        <article class="carte large">
          <h3>Mouvements mensuels ${anneeTurnover}</h3>
          ${colonnes([serieN.map(m => m.entrees), serieN.map(m => m.sorties)], ['Entrées', 'Sorties'])}
        </article>

        <article class="carte large">
          <h3>Détail mois par mois</h3>
          <div class="tableau">
            <table>
              <thead><tr><th>Mois</th><th>Effectif fin de mois</th><th>Entrées</th><th>Sorties</th><th>Turn-over ${anneeTurnover}</th><th>Turn-over ${anneeTurnover - 1}</th><th>Évolution</th></tr></thead>
              <tbody>
                ${serieN.map((m, i) => `
                  <tr>
                    <td>${MOIS_COURTS[i]} ${anneeTurnover}</td>
                    <td>${m.cloture}</td>
                    <td>${m.entrees}</td>
                    <td>${m.sorties}</td>
                    <td><b>${pct(m.turnover)}</b></td>
                    <td>${pct(serieN1[i].turnover)}</td>
                    <td>${ecart(Math.round((m.turnover - serieN1[i].turnover) * 10) / 10, { suffixe: ' %', inverse: true, points: true })}</td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </article>

        <article class="carte large">
          <h3>Turn-over par service</h3>
          <div class="tableau">
            <table>
              <thead><tr><th>Service</th><th>Effectif moyen</th><th>Entrées</th><th>Sorties</th><th>Turn-over ${anneeTurnover}</th><th>${anneeTurnover - 1}</th><th>Évolution</th></tr></thead>
              <tbody>
                ${parService.map(r => `
                  <tr>
                    <td><b>${esc(r.service)}</b></td>
                    <td>${nb(r.n.effectifMoyen)}</td>
                    <td>${r.n.entrees}</td>
                    <td>${r.n.sorties}</td>
                    <td><b>${pct(r.n.turnover)}</b></td>
                    <td>${pct(r.n1.turnover)}</td>
                    <td>${ecart(r.points, { suffixe: ' %', inverse: true, points: true })}</td>
                  </tr>`).join('') || '<tr><td colspan="7" class="vide">Aucune donnée.</td></tr>'}
              </tbody>
            </table>
          </div>
        </article>

        <article class="carte large">
          <h3>Mouvements détaillés ${anneeTurnover}</h3>
          <div class="deux-colonnes">
            <div>
              <h4>Entrées (${courante.entrees})</h4>
              ${courante.listeEntrees.length ? `<ul class="mouvements">${courante.listeEntrees.map(a => `
                <li><span><b>${esc(nomComplet(a))}</b><small>${esc(a.service)} · ${esc(HR.TYPES[a.type].label)}</small></span><em>${dateFR(a.debut)}</em></li>`).join('')}</ul>`
                : '<p class="vide">Aucune entrée.</p>'}
            </div>
            <div>
              <h4>Sorties (${courante.sorties})</h4>
              ${sorties.length ? `<ul class="mouvements">${sorties.map(a => `
                <li><span><b>${esc(nomComplet(a))}</b><small>${esc(a.service)} · ${esc(a.motifSortie || 'Fin de contrat')}</small></span><em>${dateFR(HR.sortieEffective(a, auj()))}</em></li>`).join('')}</ul>`
                : '<p class="vide">Aucune sortie.</p>'}
            </div>
          </div>
        </article>
      </div>`;

    $('#selAnnee').onchange = e => { anneeTurnover = +e.target.value; ecranTurnover(); };
    $('#selPortee').onchange = e => { turnoverPortee = e.target.value; ecranTurnover(); };
  }

  /* ------------------------------------------------------------------ */
  /* Écrans : listes du personnel                                        */
  /* ------------------------------------------------------------------ */

  function ecranListe(espace) {
    const config = HR.ESPACES[espace];
    const f = filtres[espace];
    const tous = parEspace(espace);

    const lignes = tous.filter(a => {
      if (f.type !== 'tous' && a.type !== f.type) return false;
      const s = HR.statut(a, auj()).cle;
      if (f.statut === 'presents' && !HR.presentLe(a, auj(), auj())) return false;
      if (f.statut === 'echeance' && !['urgent', 'proche'].includes(s)) return false;
      if (f.statut === 'sortis' && s !== 'sorti' && s !== 'expire') return false;
      if (f.texte) {
        const cible = [a.prenom, a.nom, a.service, a.poste, a.matricule, a.reference].join(' ').toLowerCase();
        if (!cible.includes(f.texte.toLowerCase())) return false;
      }
      return true;
    }).sort((x, y) => {
      /* Le personnel en poste d'abord, échéance la plus proche en tête ; les dossiers clos ensuite, du plus récent au plus ancien. */
      const enPosteX = HR.presentLe(x, auj(), auj()), enPosteY = HR.presentLe(y, auj(), auj());
      if (enPosteX !== enPosteY) return enPosteX ? -1 : 1;
      if (enPosteX) return (x.fin || '9999').localeCompare(y.fin || '9999');
      return (HR.sortieEffective(y, auj()) || '').localeCompare(HR.sortieEffective(x, auj()) || '');
    });

    const enPoste = tous.filter(a => HR.presentLe(a, auj(), auj()));

    $('#vue-' + espace).innerHTML = `
      <div class="intro">
        <div>
          <span class="chapeau">Dossiers du personnel</span>
          <h2>${esc(config.titre)}</h2>
          <p class="muted">${enPoste.length} agent${enPoste.length > 1 ? 's' : ''} en poste · ${tous.length} dossier${tous.length > 1 ? 's' : ''} au total</p>
        </div>
        <button class="primaire" data-ajouter="${config.types[0]}">＋ Ajouter</button>
      </div>

      ${kpi([
        { titre: 'En poste', valeur: enPoste.length, note: esc(config.label) },
        { titre: 'Échéance sous 30 jours', valeur: enPoste.filter(a => HR.statut(a, auj()).cle === 'urgent').length, ton: 'alerte', note: 'À traiter en priorité' },
        { titre: 'Ancienneté moyenne', valeur: HR.dureeTexte(enPoste.length ? Math.round(enPoste.reduce((s, a) => s + HR.anciennete(a, auj()), 0) / enPoste.length) : 0), note: 'Agents en poste' },
        { titre: 'Sortis / échus', valeur: tous.length - enPoste.length, note: 'Historique conservé' }
      ])}

      <article class="carte large">
        <div class="barre-outils">
          <input class="recherche" id="rech-${espace}" placeholder="Rechercher un nom, un service, un poste…" value="${esc(f.texte)}" aria-label="Rechercher">
          ${config.types.length > 1 ? `<select id="type-${espace}" aria-label="Type de contrat">
            <option value="tous">Tous les types</option>
            ${config.types.map(t => `<option value="${t}" ${f.type === t ? 'selected' : ''}>${HR.TYPES[t].label}</option>`).join('')}
          </select>` : ''}
          <select id="statut-${espace}" aria-label="Situation">
            <option value="tous" ${f.statut === 'tous' ? 'selected' : ''}>Toutes les situations</option>
            <option value="presents" ${f.statut === 'presents' ? 'selected' : ''}>En poste</option>
            <option value="echeance" ${f.statut === 'echeance' ? 'selected' : ''}>Échéance sous 90 jours</option>
            <option value="sortis" ${f.statut === 'sortis' ? 'selected' : ''}>Sortis ou échus</option>
          </select>
        </div>

        <div class="tableau">
          <table>
            <thead>
              <tr><th>Agent</th><th>Service · poste</th><th>Contrat</th><th>Début</th><th>Fin</th><th>Durée</th><th>Situation</th><th></th></tr>
            </thead>
            <tbody>
              ${lignes.map(a => `
                <tr>
                  <td>
                    <b>${esc(nomComplet(a))}</b>
                    <small>${esc(a.matricule || 'Sans matricule')} · ${esc(a.sexe || '—')}${HR.age(a, auj()) !== null ? ' · ' + HR.age(a, auj()) + ' ans' : ''}</small>
                  </td>
                  <td>${esc(a.service)}<small>${esc(a.poste || '—')}</small></td>
                  <td>${esc(HR.TYPES[a.type].label)}${+a.renouvellements ? `<small>${a.renouvellements} renouvellement${a.renouvellements > 1 ? 's' : ''}</small>` : ''}</td>
                  <td>${dateFR(a.debut)}</td>
                  <td>${HR.sansTerme(a.type) && !a.dateSortie ? '<span class="muted">Sans terme</span>' : dateFR(a.dateSortie || a.fin)}</td>
                  <td>${HR.dureeTexte(HR.dureeContrat(a, auj()))}</td>
                  <td>${badge(a)}</td>
                  <td><button class="lien" data-modifier="${a.id}">Ouvrir</button></td>
                </tr>`).join('') || '<tr><td colspan="8" class="vide">Aucun dossier ne correspond à cette recherche.</td></tr>'}
            </tbody>
          </table>
        </div>
      </article>`;

    const rech = $('#rech-' + espace);
    rech.oninput = e => {
      f.texte = e.target.value;
      const position = e.target.selectionStart;
      ecranListe(espace);
      const nouveau = $('#rech-' + espace);
      nouveau.focus();
      nouveau.setSelectionRange(position, position);
    };
    const selType = $('#type-' + espace);
    if (selType) selType.onchange = e => { f.type = e.target.value; ecranListe(espace); };
    $('#statut-' + espace).onchange = e => { f.statut = e.target.value; ecranListe(espace); };
    $$('[data-ajouter]').forEach(b => b.onclick = () => ouvrirFiche(null, b.dataset.ajouter));
    brancherModifications();
  }

  /* ------------------------------------------------------------------ */
  /* Écran : sauvegarde et export                                        */
  /* ------------------------------------------------------------------ */

  function ecranDonnees() {
    $('#vue-donnees').innerHTML = `
      <div class="intro">
        <div><span class="chapeau">Données</span><h2>Sauvegarde, export et restauration</h2></div>
      </div>

      <div class="grille-cartes">
        <article class="carte">
          <h3>Exporter</h3>
          <p class="muted">Le fichier CSV s’ouvre directement dans Excel. La sauvegarde JSON permet de transférer les dossiers vers un autre appareil.</p>
          <div class="pile-boutons">
            <button class="primaire" id="btnCSV">Exporter en CSV (Excel)</button>
            <button class="ghost" id="btnJSON">Télécharger la sauvegarde</button>
          </div>
        </article>

        <article class="carte">
          <h3>Restaurer</h3>
          <p class="muted">Importer une sauvegarde remplace l’intégralité des dossiers présents sur cet appareil.</p>
          <div class="pile-boutons">
            <label class="ghost fichier">Importer une sauvegarde<input type="file" id="fichierJSON" accept="application/json,.json" hidden></label>
          </div>
        </article>

        <article class="carte">
          <h3>Réinitialiser</h3>
          <p class="muted">${agents.length} dossier${agents.length > 1 ? 's' : ''} enregistré${agents.length > 1 ? 's' : ''} sur cet appareil.</p>
          <div class="pile-boutons">
            <button class="ghost" id="btnDemo">Recharger les exemples</button>
            <button class="danger" id="btnVider">Tout effacer</button>
          </div>
        </article>

        <article class="carte large">
          <h3>Bon à savoir</h3>
          <ul class="liste-info">
            <li>Les données sont enregistrées <b>uniquement sur cet appareil</b>, dans le navigateur. Personne d’autre n’y accède.</li>
            <li>Effectuez une sauvegarde régulière : vider l’historique du navigateur efface aussi les dossiers.</li>
            <li>Pour un usage partagé entre plusieurs postes, exportez la sauvegarde et importez-la sur l’autre appareil.</li>
          </ul>
        </article>
      </div>`;

    $('#btnCSV').onclick = exporterCSV;
    $('#btnJSON').onclick = exporterJSON;
    $('#fichierJSON').onchange = importerJSON;
    $('#btnDemo').onclick = () => {
      if (!confirm('Remplacer les dossiers actuels par les exemples de démonstration ?')) return;
      agents = DEMO.slice(); enregistrer(); rendre();
    };
    $('#btnVider').onclick = () => {
      if (!confirm('Effacer définitivement tous les dossiers de cet appareil ?')) return;
      agents = []; enregistrer(); rendre();
    };
  }

  function telecharger(nomFichier, contenu, type) {
    const url = URL.createObjectURL(new Blob([contenu], { type }));
    const lien = document.createElement('a');
    lien.href = url; lien.download = nomFichier;
    document.body.appendChild(lien); lien.click(); lien.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exporterCSV() {
    const entetes = ['Matricule', 'Prénom', 'Nom', 'Sexe', 'Naissance', 'Âge', 'Service', 'Poste', 'Type', 'Début', 'Fin', 'Durée (mois)', 'Ancienneté (mois)', 'Renouvellements', 'Date de départ', 'Motif du départ', 'Situation', 'Référence'];
    const cellule = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
    const lignes = agents.map(a => [
      a.matricule, a.prenom, a.nom, a.sexe, a.naissance, HR.age(a, auj()) ?? '',
      a.service, a.poste, HR.TYPES[a.type] ? HR.TYPES[a.type].label : a.type,
      a.debut, a.fin, HR.dureeContrat(a, auj()), HR.anciennete(a, auj()), a.renouvellements || 0,
      a.dateSortie, a.motifSortie, HR.statut(a, auj()).label, a.reference
    ].map(cellule).join(';'));
    /* Le BOM et le point-virgule garantissent un affichage correct dans Excel en français. */
    telecharger(`amadia-rh-personnel-${auj()}.csv`, '﻿' + [entetes.map(cellule).join(';'), ...lignes].join('\r\n'), 'text/csv;charset=utf-8');
  }

  const exporterJSON = () =>
    telecharger(`amadia-rh-sauvegarde-${auj()}.json`, JSON.stringify({ application: 'Amadia RH', version: 1, date: auj(), agents }, null, 2), 'application/json');

  function importerJSON(e) {
    const fichier = e.target.files && e.target.files[0];
    if (!fichier) return;
    const lecteur = new FileReader();
    lecteur.onload = () => {
      try {
        const contenu = JSON.parse(lecteur.result);
        const liste = Array.isArray(contenu) ? contenu : contenu.agents;
        if (!Array.isArray(liste)) throw new Error('format');
        if (!confirm(`Importer ${liste.length} dossier(s) et remplacer les données actuelles ?`)) return;
        agents = liste.map(a => ({ ...a, id: a.id || Date.now() + Math.random() }));
        enregistrer(); rendre();
        alert('Importation réussie.');
      } catch {
        alert('Fichier illisible : sélectionnez une sauvegarde produite par Amadia RH.');
      }
      e.target.value = '';
    };
    lecteur.readAsText(fichier);
  }

  /* ------------------------------------------------------------------ */
  /* Fiche agent                                                         */
  /* ------------------------------------------------------------------ */

  function appliquerRegles(auto) {
    const type = $('#type').value;
    const infos = HR.TYPES[type] || HR.TYPES.CDD;
    const sans = HR.sansTerme(type);

    $('#champAnnees').hidden = sans;
    $('#champMois').hidden = sans;
    $('#champFin').hidden = sans;
    $('#champRenouvellements').hidden = type === 'Prestation';
    $('#regle').textContent = infos.hint;

    if (sans) {
      $('#fin').value = '';
      $('#annees').value = 0;
      $('#mois').value = 0;
    } else if (type === 'Stage') {
      $('#renouvellements').max = 1;
      if (auto) { $('#annees').value = 0; $('#mois').value = +$('#renouvellements').value ? 6 : 3; }
    } else {
      $('#renouvellements').removeAttribute('max');
    }
    majFin(auto);
  }

  function majFin(auto) {
    const type = $('#type').value;
    if (HR.sansTerme(type)) {
      $('#resumeDuree').textContent = 'Contrat sans terme : la date de fin n’est renseignée qu’en cas de départ.';
      return;
    }
    const calcul = HR.dateFin($('#debut').value, $('#annees').value, $('#mois').value);
    if (auto && calcul) $('#fin').value = calcul;
    const total = (+$('#annees').value || 0) * 12 + (+$('#mois').value || 0);
    $('#resumeDuree').textContent = $('#fin').value
      ? `Durée : ${HR.dureeTexte(total)} — échéance le ${dateFR($('#fin').value)}. La date reste modifiable.`
      : 'Saisissez la date de début et la durée : l’échéance se calcule automatiquement.';
  }

  function ouvrirFiche(id, typeParDefaut) {
    editionId = id ? Number(id) : null;
    const a = editionId ? agents.find(x => Number(x.id) === editionId) : null;
    const form = $('#fiche');

    form.reset();
    $('#erreur').textContent = '';
    $('#titreModale').textContent = a ? 'Dossier de ' + nomComplet(a) : 'Nouvel agent';
    $('#btnSupprimer').classList.toggle('caché', !a);

    const valeurs = a || { type: typeParDefaut || 'CDI', sexe: 'Femme', annees: 0, mois: 0, renouvellements: 0 };
    Object.entries(valeurs).forEach(([k, v]) => {
      const champ = form.elements[k];
      if (champ && v !== null && v !== undefined) champ.value = v;
    });

    remplirListes();
    appliquerRegles(!a);
    $('#modale').classList.remove('caché');
    form.elements.prenom.focus();
  }

  const fermerFiche = () => { $('#modale').classList.add('caché'); editionId = null; };

  function remplirListes() {
    const unique = cle => [...new Set(agents.map(a => a[cle]).filter(Boolean))].sort();
    $('#listeServices').innerHTML = unique('service').map(s => `<option value="${esc(s)}">`).join('');
    $('#listePostes').innerHTML = unique('poste').map(s => `<option value="${esc(s)}">`).join('');
    $('#motifSortie').innerHTML = '<option value="">—</option>' + HR.MOTIFS_SORTIE.map(m => `<option value="${esc(m)}">${esc(m)}</option>`).join('');
  }

  $('#fiche').onsubmit = e => {
    e.preventDefault();
    const a = Object.fromEntries(new FormData(e.target));
    a.annees = +a.annees || 0;
    a.mois = +a.mois || 0;
    a.renouvellements = +a.renouvellements || 0;
    a.anneeNaissance = a.anneeNaissance ? +a.anneeNaissance : '';
    if (HR.sansTerme(a.type)) { a.fin = ''; a.annees = 0; a.mois = 0; }

    const erreur = HR.valider(a);
    $('#erreur').textContent = erreur;
    if (erreur) return;

    if (editionId) {
      const i = agents.findIndex(x => Number(x.id) === editionId);
      a.id = editionId;
      agents[i] = { ...agents[i], ...a };
    } else {
      a.id = Date.now();
      agents.push(a);
    }
    enregistrer();
    fermerFiche();
    rendre();
    aller(HR.TYPES[a.type].espace);
  };

  $('#btnSupprimer').onclick = () => {
    const a = agents.find(x => Number(x.id) === editionId);
    if (!a || !confirm(`Supprimer définitivement le dossier de ${nomComplet(a)} ?`)) return;
    agents = agents.filter(x => Number(x.id) !== editionId);
    enregistrer();
    fermerFiche();
    rendre();
  };

  const brancherModifications = () => $$('[data-modifier]').forEach(b => b.onclick = () => ouvrirFiche(b.dataset.modifier));

  /* ------------------------------------------------------------------ */
  /* Navigation et démarrage                                             */
  /* ------------------------------------------------------------------ */

  const TITRES = {
    bord: 'Tableau de bord', stats: 'Statistiques', turnover: 'Turn-over',
    permanents: 'CDI & CDD', prestations: 'Prestations', stages: 'Stages', donnees: 'Sauvegarde'
  };

  function aller(nouvelle) {
    vue = nouvelle;
    $$('.vue').forEach(v => v.classList.toggle('on', v.id === 'vue-' + vue));
    $$('.nav').forEach(b => b.classList.toggle('on', b.dataset.vue === vue));
    $('#titrePage').textContent = TITRES[vue];
    $('#btnNouveau').hidden = vue === 'donnees';
    fermerMenu();
    window.scrollTo(0, 0);
  }

  function rendre() {
    ecranBord();
    ecranStats();
    ecranTurnover();
    Object.keys(HR.ESPACES).forEach(ecranListe);
    ecranDonnees();
    brancherModifications();
  }

  const fermerMenu = () => { $('#rail').classList.remove('ouvert'); $('#scrim').hidden = true; };

  $('#burger').onclick = () => { $('#rail').classList.toggle('ouvert'); $('#scrim').hidden = !$('#rail').classList.contains('ouvert'); };
  $('#scrim').onclick = fermerMenu;
  $$('.nav').forEach(b => b.onclick = () => aller(b.dataset.vue));
  $('#btnNouveau').onclick = () => ouvrirFiche(null, HR.ESPACES[vue] ? HR.ESPACES[vue].types[0] : 'CDI');
  $('#btnFermer').onclick = $('#btnAnnuler').onclick = fermerFiche;
  $('#modale').onclick = e => { if (e.target.id === 'modale') fermerFiche(); };
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modale').classList.contains('caché')) fermerFiche(); });

  $('#type').onchange = () => appliquerRegles(true);
  ['debut', 'annees', 'mois'].forEach(id => $('#' + id).oninput = () => majFin(true));
  $('#renouvellements').oninput = () => { if ($('#type').value === 'Stage') appliquerRegles(true); };
  $('#fin').oninput = () => majFin(false);

  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    promptInstall = e;
    $('#btnInstaller').classList.remove('caché');
  });
  $('#btnInstaller').onclick = async () => {
    if (!promptInstall) return;
    promptInstall.prompt();
    await promptInstall.userChoice;
    promptInstall = null;
    $('#btnInstaller').classList.add('caché');
  };

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

  rendre();
  aller('bord');
})();
