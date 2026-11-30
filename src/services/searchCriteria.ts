// Lecture et vérification des critères de recherche communs aux écrans métier
// (trésorerie, remises, impayés). Chaque fonction ajoute ses erreurs à la liste reçue.

export type Query = Record<string, unknown>;

export const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

// N° de SIREN : 9 chiffres, saisie avec espaces acceptée (ex. « 456 278 556 »)
export function readSiren(value: unknown, errors: string[]): string | undefined {
  const siren = text(value).replace(/\s/g, '');
  if (!siren) {
    return undefined;
  }
  if (!/^\d{9}$/.test(siren)) {
    errors.push('Le N° de SIREN doit contenir exactement 9 chiffres.');
    return undefined;
  }
  return siren;
}

// Date au format AAAA-MM-JJ (valeur envoyée par un champ <input type="date">)
export function readIsoDate(value: unknown, label: string, errors: string[]): string | undefined {
  const date = text(value);
  if (!date) {
    return undefined;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(Date.parse(date))) {
    errors.push(`${label} est invalide.`);
    return undefined;
  }
  return date;
}

// Période de recherche : les deux dates ou aucune, la première avant la seconde
export function readPeriod(query: Query, errors: string[]) {
  const previousErrors = errors.length;
  const dateDebut = readIsoDate(query.dateDebut, 'La date de début', errors);
  const dateFin = readIsoDate(query.dateFin, 'La date de fin', errors);

  // Une date mal saisie a déjà son message : pas de second reproche
  if (errors.length === previousErrors) {
    if (Boolean(dateDebut) !== Boolean(dateFin)) {
      errors.push('Indiquez à la fois la date de début et la date de fin.');
    } else if (dateDebut && dateFin && dateDebut > dateFin) {
      errors.push('La date de début doit être antérieure ou égale à la date de fin.');
    }
  }
  return { dateDebut, dateFin };
}

// Devises gérées par l'application (voir le seed). Absente = toutes les devises.
export const DEVISES = ['EUR', 'USD', 'GBP'];

export function readDevise(value: unknown, errors: string[]): string | undefined {
  const devise = text(value).toUpperCase();
  if (!devise) {
    return undefined;
  }
  if (!DEVISES.includes(devise)) {
    errors.push('La devise est inconnue.');
    return undefined;
  }
  return devise;
}
