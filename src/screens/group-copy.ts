import type { GroupListCopy } from '@/components/group/group-list';
import type { GroupRow } from '@/components/group/group-rows';

export const GROUP_COPY = {
  title: 'Who’s playing?',
  line: 'Add a name to every open ball.',
  button: 'Join the round',
} as const;

export const GROUP_MESSAGES = {
  unreachable: "Couldn't reach the round. Check your connection and try again.",
} as const;

export function joinedTag(row: GroupRow): string {
  return row.named ? 'Joined' : 'Joining';
}

/** VoiceOver: an open seat's field. */
export function openSeatLabel(row: GroupRow): string {
  return `${row.colorName} ball, name (left empty, this player is called ${row.colorName})`;
}

/** VoiceOver: a name field, your own or an open seat's. */
export function seatFieldLabel(row: GroupRow): string {
  if (row.kind !== 'you') return openSeatLabel(row);
  return `${row.colorName} ball, your name (left empty, this player is called ${row.colorName})`;
}

export const GROUP_ROUND_COPY = {
  header: 'Your group',
  title: 'Who’s playing?',
  line: 'Tap a name to change it.',
  button: 'Back to the round',
  close: 'Back to the round',
  help: 'Adding or removing a player',
} as const;

const LIST_COPY = {
  list: 'Players in this round',
  you: 'You',
  joinedTag,
  fieldLabel: seatFieldLabel,
};

export const GROUP_LIST_COPY: GroupListCopy = {
  ...LIST_COPY,
  title: GROUP_COPY.title,
  line: GROUP_COPY.line,
};

export const GROUP_ROUND_LIST_COPY: GroupListCopy = {
  ...LIST_COPY,
  title: GROUP_ROUND_COPY.title,
  line: GROUP_ROUND_COPY.line,
};
