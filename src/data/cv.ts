// Source: "Eoin McTiernan CV - 2025-10-12.docx". Phone number and postal address are deliberately left out.
// The Revive role and the Enterprise Ireland end date come from LinkedIn (December 2026).

export const profile =
  'Strategic market-development and digital-growth professional, fluent in English and French, with experience advising technology companies on European expansion and managing agency partnerships. Now at The Revive Group, leading Revive Live’s software and product development and the company’s expansion into France and Switzerland, after leading Enterprise Ireland’s strategy for Irish tech exports to France, where I partnered with C-suite leaders, corporates and a Paris-based communications agency to co-create market-entry, digital-adoption and brand-growth initiatives.';

export type Role = {
  title: string;
  org: string;
  place: string;
  dates: string;
  points: string[];
};

export const experience: Role[] = [
  {
    title: 'Business Development',
    org: 'The Revive Group',
    place: 'County Tipperary, Ireland',
    dates: 'April 2026 – Present',
    points: [
      'Lead Revive Live’s software and product development team, integrating new technology into business processes to improve performance and scalability.',
      'Coordinate the company’s expansion into the French and Swiss markets, promoting the efficiency and sustainability of its products.',
      'Help shape Revive’s carbon-neutral strategy, aligning technological advances with practical sustainable solutions.',
    ],
  },
  {
    title: 'Market Executive',
    org: 'Enterprise Ireland France',
    place: 'Paris, France',
    dates: 'August 2024 – April 2026',
    points: [
      'Managed a portfolio of 40 high-growth Irish technology firms across RetailTech, EdTech, TalentTech, DeepTech and Sustainability Solutions, supporting market entry and commercial expansion.',
      'Advised founders and senior executives on strategy, business development and French market positioning.',
      'Co-developed Enterprise Ireland France’s social-media and PR strategy with a local agency; managed briefs, campaign alignment and KPI tracking.',
      'Led engagement with French corporates, investors and institutions to establish strategic partnerships, contributing to national export growth of €10.63bn (8%) to the Eurozone in 2024.',
      'Led Enterprise Ireland’s participation in flagship trade and technology events, including Tech for Retail Paris, the first European edition of NRF Retail’s Big Show, and several government trade missions.',
      'Developed internal dashboards, custom AI agents and Power Automate workflows to streamline day-to-day work and performance analysis at scale.',
    ],
  },
  {
    title: 'Academic Lecturer',
    org: 'Sorbonne Université & Excelia Group',
    place: 'Paris, France',
    dates: 'September 2021 – August 2023',
    points: [
      'Delivered English and Communication modules across two Paris institutions, specialising in presentation, networking and public-speaking skills in a cross-cultural environment.',
      'Designed and assessed academic programmes for undergraduate and BBA students, developing leadership and global communication competencies in a commercial context.',
    ],
  },
  {
    title: 'Co-Founder',
    org: 'EntsPay',
    place: 'Dublin, Ireland',
    dates: 'September 2017 – October 2019',
    points: [
      'Co-founded and scaled an online event-ticketing startup during undergraduate studies, facilitating over €1m in transactions across 1,500+ events nationwide.',
    ],
  },
];

export const education = [
  {
    title: 'MSc in Business Management',
    org: 'UCD Michael Smurfit Graduate Business School',
    dates: '2023 – 2024',
    points: [
      'First Class Honours (1:1).',
      'Key modules: Global Strategy, Leadership & Communication, Corporate Finance, Data Analytics.',
    ],
  },
  {
    title: 'BA International, Joint Honours French & Music',
    org: 'University College Dublin',
    dates: '2017 – 2021',
    points: [
      'Second Class Honours, Grade One (2:1).',
      'President, UCD French Society: grew it to Ireland’s largest foreign-language society (1,200+ members) through partnership with the French Embassy in Ireland.',
      'Erasmus year at the University of Bordeaux.',
    ],
  },
];

export const skills = [
  'Strategic Partnerships',
  'Agency Relationship Management',
  'Digital Transformation',
  'Data-Driven Insights',
  'Business Growth Strategy',
  'Go-to-Market Planning',
  'Cross-Functional Collaboration',
  'Stakeholder Engagement',
  'Performance Marketing',
];

export const tools = ['Microsoft Excel (advanced)', 'Power BI', 'Power Automate', 'Python (data analysis)'];

export const languages = [
  { name: 'English', level: 'Native' },
  { name: 'French', level: 'Full professional proficiency' },
  { name: 'Irish', level: 'Fluent' },
];

export const community = [
  {
    title: 'UCD Alumni, Paris chapter',
    text: 'Erasmus coordinator from 2021 to 2023, organising events such as the annual Newman debate and Erasmus picnics with the Centre Culturel Irlandais.',
  },
  {
    title: 'Paris Gaels GAA',
    text: 'Connections Officer, working with French and Irish networks to run club events.',
  },
];

/** Shown on /projects above anything published from the Keep. */
export const achievements = [
  { figure: '€1m+', text: 'in ticket sales through EntsPay, a startup co-founded during undergraduate studies, across 1,500+ events.' },
  { figure: '1:1', text: 'First Class Honours, MSc in Business Management, UCD Smurfit.' },
  { figure: '1,200+', text: 'members in the UCD French Society as President: the largest foreign-language society in Ireland.' },
  { figure: '3', text: 'languages worked in: English, French and Irish.' },
];
