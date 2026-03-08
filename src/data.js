// Exact colors extracted from original SVG
export const C = {
  teal:        '#48b6a8',   // left sidebar background
  orangeDark:  '#e46c0a',   // title bar background + section borders
  orangeName:  '#e06721',   // couleur du nom
  orangeSub:   '#ec974c',   // subtitle text
  black:       '#000000',
  white:       '#ffffff',
}

export const initialCV = {
  prenom:    'Marie',
  nom:       'DUPONT',
  titre1:    'ASSISTANTE DE DIRECTION',
  titre2:    'ADMINISTRATIVE ET COMMERCIALE',
  sousTitre: "Plus de 10 ans d'expériences dans le\nsecrétariat administratif et commercial",
  adresse:   '12, Rue des Lilas',
  ville:     '75010 PARIS',
  telephone: '06 00 00 00 00',
  naissance: '01/01/1990',
  permis:    'Permis B',
  profil:
    "Assistante de direction polyvalente, je mets mes compétences organisationnelles et relationnelles au service de votre entreprise.\nRigoureux·se, autonome et à l'aise avec les outils bureautiques, je m'adapte rapidement à de nouveaux environnements de travail.",
  competences: {
    'GESTION ADMINISTRATIVE': [
      "Accueil physique et téléphonique",
      "Gestion des agendas et prise de rendez-vous",
      "Rédaction de courriers, comptes-rendus et rapports",
      "Classement, archivage et gestion documentaire",
    ],
    'GESTION COMMERCIALE': [
      "Suivi des commandes et des livraisons",
      "Réalisation de devis et suivi clients",
      "Gestion des réclamations",
    ],
    'GESTION COMPTABLE': [
      "Facturation clients et fournisseurs",
      "Rapprochements bancaires",
      "Suivi des règlements",
    ],
    'INFORMATIQUE': [
      "Maîtrise Pack Office (Word, Excel, PowerPoint)",
      "Outils de gestion (ERP, CRM)",
      "Adaptation rapide aux nouveaux logiciels",
    ],
  },
  formations: [
    { annee: '2012', description: "BTS Assistant de manager – Lycée exemple, PARIS" },
    { annee: '2010', description: "BAC Sciences et Technologies du Management – Lycée exemple, PARIS" },
  ],
  experiences: [
    { periode: '2022/2024', entreprise: 'Entreprise Exemple A',  poste: 'Assistante de direction' },
    { periode: '2018/2022', entreprise: 'Entreprise Exemple B',  poste: 'Secrétaire administrative polyvalente' },
    { periode: '2015/2018', entreprise: 'Entreprise Exemple C',  poste: 'Assistante commerciale' },
    { periode: '2012/2015', entreprise: 'Entreprise Exemple D',  poste: 'Secrétaire comptable' },
  ],
}
