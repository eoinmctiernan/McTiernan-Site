export const site = {
  name: 'McTiernan',
  person: 'Eoin McTiernan',
  tagline: 'Market builder by day. Maker, picker and film shooter the rest of the time.',
  linkedin: 'https://www.linkedin.com/in/eoin-mc-tiernan',
  soundcloud: 'https://soundcloud.com/mackmctiernan',
  // Where the Contact button goes. Swap for a mailto: once a public address is chosen.
  contactHref: 'https://www.linkedin.com/in/eoin-mc-tiernan',
};

export type Section = {
  id: string;
  href: string;
  label: string;
  motto: string;
};

/** The six fields of the shield, in reading order (two across, three down). */
export const sections: Section[] = [
  { id: 'cv', href: '/cv', label: 'Curriculum Vitae', motto: 'The official record' },
  { id: 'projects', href: '/projects', label: 'Projects', motto: 'Schemes, built and brewing' },
  { id: 'woodwork', href: '/woodwork', label: 'Woodwork', motto: 'Measure twice, cut once' },
  { id: 'restorations', href: '/restorations', label: 'Restorations', motto: 'Old things, new life' },
  { id: 'music', href: '/music', label: 'Music', motto: 'Covers and originals' },
  { id: 'photography', href: '/photography', label: 'Photography', motto: 'Thirty-six frames at a time' },
];
