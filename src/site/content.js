// Every word about the projects. Facts only: no invented numbers, clients or results.
// Words ~between these signs~ show on wide screens only, so the cards stay small on a phone.
export const QUESTIONS = [
  ['show', "Customers can't see what we sell", '#nature-care'],
  ['look', 'Our work looks better in real life~ than online~', '#nature-touch'],
  ['papers', 'We make the same papers by hand', '#techno-creations'],
  ['calls', 'We forget to call people back', '#demos'],
  ['other', 'Something else', '#contact'],
];
// ?from=portfolio opens the real site while the "website is down" page is up (E:/ahira group/site-offline).
export const CLIENTS = [
  {
    id: 'nature-care', scene: 'nursery', inside: 'nursery-inside', name: 'Nature Care Nursery', site: 'https://natureecarenursery.in/?from=portfolio',
    alt: 'Loop presents a small greenhouse full of plants, with a sign that says Nature Care.',
    short: 'Nature Care', line: 'Too many plants to send on WhatsApp. Now customers send the list.',
    problem: 'Too many plants to send on WhatsApp.',
    about: 'Nature Care Nursery in Raipur sells plants, pots, soil and garden tools.~ The price of a plant depends on its size.~',
    before: [['plant', 'Many plants'], ['sizes', 'A price for each size'], ['chat', 'Too much for one chat']],
    fix: 'Now customers send the list.',
    how: ['~They pick plants on the website and send one list on WhatsApp. The staff add photos and products themselves.~', '895 products were online on launch day.'],
    after: [['plant', 'Pick the plants'], ['list', 'Make one list'], ['chat', 'Send on WhatsApp']],
    told: 'They told me ~they are very satisfied, and that ~the website looks really cool.', live: 'nature-care',
    built: ['A website with every plant, pot and tool~, easy to search~', 'A list that customers send on WhatsApp~, so the nursery can reply with the price~', 'A page for the staff to add products~, change photos and hide what is not available~'],
  },
  {
    id: 'nature-touch', scene: 'garden', inside: 'garden-inside', name: 'Nature Touch', site: 'https://naturetouch.co.in/?from=portfolio',
    alt: 'Loop presents a garden with trees, flowers and a pond, with a sign that says Nature Touch.',
    short: 'Nature Touch', line: 'Beautiful gardens, tiny photos. So I built photos you can walk into.',
    problem: 'Beautiful gardens. Tiny photos.',
    about: 'Nature Touch has been building gardens in Raipur since 2010.~ On a normal website, a whole garden becomes one small picture.~',
    before: [['tree', 'A whole garden'], ['photo', 'One flat photo'], ['phone', 'Tiny on a phone']],
    fix: 'So I built photos you can walk into.',
    how: ['~You scroll, and you move from one part of the garden to the next.~'],
    after: [['scroll', 'You scroll'], ['open', 'The photo opens'], ['tree', 'You walk through']],
    told: 'They told me ~they are very satisfied, and that ~the website looks really cool.', live: 'nature-touch',
    built: ['A new website built around their real gardens', 'Garden photos that open up in 3D~ as you scroll~', 'Their work and their phone number~, easy to find on a phone~'],
  },
  {
    id: 'techno-creations', scene: 'office', inside: 'office-inside', name: 'Techno Creations',
    alt: 'Loop gives a thumbs up in a small office with paper on the desk and a sign that says Techno Creations.',
    short: 'Techno Creations', line: 'Wage slips, made by hand. Now they choose the file and print.',
    problem: 'Wage slips, made by hand.',
    about: 'Techno Creations is a construction company.~ The wages were already in Excel, but every worker needs a proper slip.~',
    before: [['sheet', 'Wages in Excel'], ['pencil', 'Slips by hand'], ['slip', 'One for each worker']],
    fix: 'Choose the file. Print the slips.',
    how: ['~The tool makes three slips on a page, sorted by work order. ~The file never leaves the computer.'],
    after: [['sheet', 'Choose the file'], ['three', 'Three on a page'], ['print', 'Print']],
    told: 'They told me I made their work very easy.',
    built: ['Choose the Excel file~ you already have~', 'Get finished slips, three on a page~, ready to print~', 'Every work order in its own file~, all in one download~', 'Nothing is uploaded~, so the wages stay private~'],
  },
];
export const DEMOS = [
  { name: 'BuildFlow', who: 'For construction companies.', what: 'Every enquiry in one place~, and you see who to call first~.', image: 'buildflow', w: 1200, h: 520, alt: 'BuildFlow on a laptop and a phone: a chart of every lead, and one customer with the next step to take. Sample data.', link: 'https://buildflow-crm.nature-care-backend.workers.dev/demo' },
  { name: 'Assetra', who: 'For law firms.', what: 'It reads a long PDF and shows ~the people, the dates and ~the points to check~. The demo uses sample answers~.', image: 'assetra', w: 1200, h: 520, alt: 'Assetra on a laptop and a phone: two pie charts for the whole firm, and one document with its people, date and points to check. Sample data.', link: 'https://assetra-beta-two.vercel.app/demo/' },
];
/* Trust: what is on the public Upwork profile (read on 27 December 2026), clients' own words, and two wins. */
export const UPWORK = 'https://www.upwork.com/freelancers/~011ca5d599f9690429';
export const NUMBERS = [['4.9', 'out of 5, from 35 ratings'], ['61', 'jobs on Upwork'], ['2', 'hackathon wins']];
export const PRAISE = [ // exact words; [...] marks what is left out
  ['5.0', 'The most professional talent I’ve hired on Upwork. Everything was completed according to the contract and instructions. [...] Highly recommended'],
  ['5.0', 'Krish was excellent to work with. [...] He understood the brief well and implemented feedback straightaway.'],
  ['5.0', 'Great working with Krish!'],
];
export const WINS = [
  ['Khetri', 'A farming app I made with a team.~ It says what to plant and when to water.~'],
  ['ShECURE', 'An app that finds safer routes for women. Deepti Singh and others started it. I added safety reports and better routes.'],
];
export const KHETRI = [['field', 'Add your farm'], ['weather', 'It checks weather, soil and water'], ['done', 'Know what to do today']];
export const STEPS = [
  ['You tell me the problem.', 'In your own words.'],
  ['I show you a plan.', ''],
  ['I build it, and you try it', 'before it goes live.'],
  ["I'm still here after launch.", '~If something breaks, I fix it.~'],
];
