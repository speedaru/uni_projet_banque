// Page « Statistiques » : charge les données en JSON puis dessine les graphiques.
// Changer le type de graphique (histogramme / courbe) redessine sans recharger la page.
(async function () {
  const page = document.querySelector('[data-donnees]');
  if (!page) {
    return;
  }

  // Impression des graphiques (Epic 4, US4) : la feuille de style d'impression masque le reste
  document.getElementById('bouton-imprimer').addEventListener('click', () => window.print());

  const zoneEtat = document.getElementById('etat-graphiques');
  let donnees;
  try {
    const reponse = await fetch(page.dataset.donnees, { headers: { Accept: 'application/json' } });
    if (!reponse.ok) {
      throw new Error(`HTTP ${reponse.status}`);
    }
    donnees = await reponse.json();
  } catch {
    zoneEtat.textContent = 'Impossible de charger les données des graphiques.';
    return;
  }
  zoneEtat.hidden = true;

  const euros = (valeur) => valeur.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });

  // Indicateurs
  document.getElementById('total-impayes').textContent = euros(donnees.totals.unpaid);
  document.getElementById('nombre-impayes').textContent = donnees.totals.unpaidCount;
  document.getElementById('total-ca').textContent = euros(donnees.totals.revenue);
  document.getElementById('taux-impayes').textContent =
    `${donnees.totals.rate.toLocaleString('fr-FR')} %`;

  // Graphique d'évolution
  let evolution;
  const dessiner = (type) => {
    evolution?.destroy();
    evolution = window.Graphiques.dessinerEvolution(
      document.getElementById('graphique-evolution'),
      donnees,
      type,
    );
  };
  const choixType = document.querySelectorAll('input[name="type"]');
  dessiner([...choixType].find((choix) => choix.checked)?.value ?? 'histogramme');
  choixType.forEach((choix) => choix.addEventListener('change', () => dessiner(choix.value)));

  // Camembert et tableau des motifs (triés par montant décroissant)
  const tableau = document.getElementById('tableau-motifs');
  if (donnees.motifs.length === 0) {
    const message = document.createElement('p');
    message.className = 'texte-secondaire';
    message.textContent = 'Aucun impayé sur la période.';
    document.getElementById('bloc-motifs').replaceChildren(message);
    return;
  }
  // Liste des impayés d'un motif sur la même période (Epic 4, US5)
  const listeMotif = (motif) => {
    const url = new URL(page.dataset.listeImpayes, window.location.href);
    url.searchParams.set('motifCode', motif.code);
    return url.pathname + url.search;
  };

  window.Graphiques.dessinerMotifs(document.getElementById('graphique-motifs'), donnees, {
    surClic: (motif) => window.location.assign(listeMotif(motif)),
  });

  // Cellule construite sans innerHTML : toutes les valeurs sont insérées en texte,
  // pour qu'aucune donnée venant du serveur ne puisse être interprétée comme du HTML
  const cellule = (ligne, texte, classe) => {
    const cell = ligne.insertCell();
    if (classe) {
      cell.className = classe;
    }
    if (texte !== undefined) {
      cell.textContent = texte;
    }
    return cell;
  };

  const total = donnees.motifs.reduce((somme, motif) => somme + motif.amount, 0);
  donnees.motifs.forEach((motif, index) => {
    const ligne = tableau.insertRow();

    const pastille = document.createElement('span');
    pastille.className = 'pastille-tranche';
    pastille.style.background = window.Graphiques.COULEURS_MOTIFS[index % 8];
    cellule(ligne).append(pastille);

    const code = document.createElement('span');
    code.className = 'motif-code';
    code.textContent = motif.code;
    cellule(ligne).append(code);

    const lien = document.createElement('a');
    lien.textContent = motif.libelle;
    lien.href = listeMotif(motif);
    lien.title = 'Voir la liste des impayés de ce motif';
    cellule(ligne, undefined, 'libelle').append(lien);

    cellule(ligne, motif.count, 'nombre');
    cellule(ligne, euros(-motif.amount), 'nombre negatif');
    cellule(ligne, `${Math.round((motif.amount / total) * 100)} %`, 'nombre');
  });
})();
