import type { Cents, Menu, MenuItem } from '@/order/types';

type Row = [id: string, name: string, description: string, price: Cents, picture: string];

const items = (rows: Row[], freeWithCoupon = false): MenuItem[] =>
  rows.map(([id, name, description, price, picture]) => ({
    id,
    name,
    description,
    price,
    picture,
    freeWithCoupon,
  }));

const BREWERIES = [
  'Hop Valley',
  'Old Mill',
  'Three Rivers',
  'Schwarzwälder Klosterbräu',
  'Lighthouse',
  'Brouwerij De Vrolijke Molen',
  'Copper Kettle',
];
const STYLES: [name: string, description: string, price: Cents][] = [
  ['pale ale', 'Bottle, 12 oz, 5.2%', 750],
  ['double dry-hopped IPA', 'Can, 16 oz, 8.4%, unfiltered', 1150],
  ['stout', 'Draft, 16 oz, 6.1%', 900],
  ['lager', 'Bottle, 12 oz, 4.6%', 650],
  ['wheat beer', 'Draft, 16 oz, served with orange', 850],
  ['barrel-aged sour with raspberries', 'Bottle to share, 25 oz, 7.0%', 2400],
];

const beers = BREWERIES.flatMap((brewery, b) =>
  STYLES.map(([style, description, price], s): Row => [
    `beer-${b}-${s}`,
    `${brewery} ${style}`,
    description,
    price,
    'beer',
  ]),
);

export const worstMenu: Menu = [
  {
    id: 'drinks',
    name: 'Drinks',
    items: [
      ...items([
        [
          'champagne',
          'Champagne grand cru blanc de blancs, magnum',
          'Bottle for the table, 50 oz, on ice with eight glasses and fresh strawberries',
          12850,
          'cola',
        ],
      ]),
      ...items(
        [
          ['tea', 'Tea', '', 95, 'icedTea'],
          [
            'rhubarb',
            'Rhabarberschorle',
            'Sparkling rhubarb juice from the Alte Land, bottle, 11 oz',
            525,
            'lemonade',
          ],
          ['caPhe', 'Cà phê sữa đá', 'Iced coffee, condensed milk', 575, 'cola'],
          ['ramune', 'ラムネ (レモンライム)', 'Bottle, 7 oz', 450, 'water'],
          [
            'cocktail',
            'Passion fruit, chili and lime margarita without alcohol',
            'With a salted rim, dried lime and a paper umbrella',
            1475,
            'lemonade',
          ],
        ],
        true,
      ),
    ],
  },
  {
    id: 'beers',
    name: 'Craft beers & ciders from around here',
    items: items(beers, true),
  },
  {
    id: 'warm',
    name: 'Warm snacks to share',
    items: items([
      [
        'schnitzel',
        'Rindfleischetikettierungsburger',
        'Beef burger, named after the longest word in German law',
        1895,
        'beer',
      ],
      [
        'bitterballen',
        'Bitterballenproeverij',
        'Dutch meatballs: beef, veal, cheese, shrimp and mushroom, with three mustards',
        1650,
        'water',
      ],
      ['dip', 'Dip', 'Mayo', 50, 'cola'],
      [
        'platter',
        'Whole-group sharing platter for eight to ten hungry players',
        'Ribs, wings, sliders, fries, onion rings, slaw, pickles and four sauces',
        18900,
        'lemonade',
      ],
    ]),
  },
  {
    id: 'pizza',
    name: 'Pizza',
    items: items([
      [
        'quattro',
        'Quattro formaggi con prosciutto crudo e rucola',
        'Mozzarella, gorgonzola, taleggio, parmigiano',
        2195,
        'water',
      ],
      ['pie', 'Pie', '', 400, 'icedTea'],
    ]),
  },
  {
    id: 'vegan',
    name: 'Vegan & gluten-free',
    items: items([['bowl', 'Açaí bowl', 'Granola, banana, crème fraîche', 1150, 'beer']]),
  },
  {
    id: 'kids',
    name: 'Kids',
    items: items([['toast', 'Ham and cheese toast', 'No crusts', 495, 'cola']]),
  },
  {
    id: 'sweets',
    name: 'Sweets & ice cream',
    items: items([
      [
        'cake',
        'Schwarzwälder Kirschtorte',
        'Black Forest cake with cherries, cream and dark chocolate',
        875,
        'lemonade',
      ],
    ]),
  },
];
