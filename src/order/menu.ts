import type { MenuCategory, MenuItem, MenuItemId } from './types';

// OPEN: Menu per venue
export const MENU: readonly MenuCategory[] = [
  {
    id: 'drinks',
    name: 'Drinks',
    items: [
      { id: 'cola', name: 'Coca-Cola', detail: 'Bottle, 12 oz', price: 350 },
      { id: 'lemonade', name: 'Lemonade', detail: 'Pink, bottle', price: 400 },
      { id: 'icedTea', name: 'Iced tea', detail: 'Green tea', price: 375 },
      { id: 'water', name: 'Water', detail: 'Still, bottle', price: 250 },
      { id: 'cappuccino', name: 'Cappuccino', detail: 'Oat or dairy milk', price: 450 },
      { id: 'draftBeer', name: 'Draft beer', detail: 'Lager, 16 oz', price: 700 },
      { id: 'beer', name: 'Beer', detail: 'Bottle, 12 oz', price: 650 },
      { id: 'whiteWine', name: 'White wine', detail: 'Dry, glass', price: 900 },
      { id: 'redWine', name: 'Red wine', detail: 'House, glass', price: 900 },
    ],
  },
  {
    id: 'snacks',
    name: 'Snacks',
    items: [
      { id: 'fries', name: 'Fries', detail: 'With ketchup', price: 550 },
      { id: 'popcorn', name: 'Popcorn', detail: 'Sweet or salty', price: 400 },
      { id: 'grilledCheese', name: 'Grilled cheese', detail: 'Ham optional', price: 650 },
      { id: 'hotDog', name: 'Hot dog', detail: 'Fried onions', price: 600 },
      { id: 'miniPizza', name: 'Mini pizza', detail: 'Margherita', price: 950 },
    ],
  },
  {
    id: 'sweets',
    name: 'Sweets',
    items: [
      { id: 'iceCreamBar', name: 'Ice cream bar', detail: 'Chocolate dipped', price: 400 },
      { id: 'cookie', name: 'Choc chip cookie', detail: 'Baked today', price: 300 },
      { id: 'softServe', name: 'Soft serve', detail: 'Vanilla, cone', price: 375 },
    ],
  },
];

const items = new Map(MENU.flatMap((category) => category.items).map((item) => [item.id, item]));
const drinks = new Set(MENU[0].items.map((item) => item.id));

export function itemOf(id: MenuItemId): MenuItem {
  const item = items.get(id);
  if (!item) throw new Error(`Not on the menu: ${id}`);
  return item;
}

export const isDrink = (id: MenuItemId): boolean => drinks.has(id);

export const isOnMenu = (id: unknown): id is MenuItemId => items.has(id as MenuItemId);
