/**
 * Email Generator — creates probable email addresses from name + domain
 * using common corporate email patterns, ranked by frequency.
 */

const EMAIL_FORMATS = [
  { fn: (f, l) => `${f}.${l}`, label: 'firstname.lastname@domain', score: 80 },
  { fn: (f, l) => `${f}${l}`, label: 'firstnamelastname@domain', score: 65 },
  { fn: (f, l) => `${f[0]}${l}`, label: 'flastname@domain', score: 70 },
  { fn: (f, l) => `${f[0]}.${l}`, label: 'f.lastname@domain', score: 68 },
  { fn: (f, l) => `${f}`, label: 'firstname@domain', score: 55 },
  { fn: (f, l) => `${l}`, label: 'lastname@domain', score: 45 },
  { fn: (f, l) => `${l}.${f}`, label: 'lastname.firstname@domain', score: 40 },
  { fn: (f, l) => `${f[0]}${l[0]}`, label: 'fl@domain', score: 35 },
];

const cleanPart = (s = '') =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // remove accents
    .replace(/[^a-z0-9]/g, '');     // keep only alphanumeric

const splitName = (fullName = '') => {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length >= 2) {
    return {
      firstName: cleanPart(parts[0]),
      lastName: cleanPart(parts[parts.length - 1]),
    };
  }
  return { firstName: cleanPart(fullName), lastName: '' };
};

/** Returns array of { email, format, confidence } sorted by confidence desc */
const generateEmails = (name, domain) => {
  if (!name || !domain) return [];
  const { firstName, lastName } = splitName(name);
  if (!firstName || !lastName) return [];

  return EMAIL_FORMATS.map(({ fn, label, score }) => ({
    email: `${fn(firstName, lastName)}@${domain}`,
    format: label,
    confidence: score,
  })).sort((a, b) => b.confidence - a.confidence);
};

module.exports = { generateEmails, splitName };
