import { itemOf } from './menu';
import type { MenuItemId } from './types';

const TICKET_TITLE = 'Free drink';

export function ticketView(freeItem: MenuItemId | null) {
  if (freeItem === null) {
    return {
      title: TICKET_TITLE,
      line: 'Any drink, on the house',
      label: 'Free drink, any drink, on the house',
    };
  }
  const { name } = itemOf(freeItem);
  return {
    title: TICKET_TITLE,
    line: `On your ${name}`,
    label: `Free drink, on the house, used on your ${name}`,
  };
}
