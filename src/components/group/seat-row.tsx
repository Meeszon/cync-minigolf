import type { ComponentProps } from 'react';

import type { BallArt } from '@/components/ball';
import { useNameTyping } from '@/components/fields/use-name-typing';
import { PlayerRow } from '@/components/players/player-row';

import {
  isNameField,
  ONBOARDING_NAMING,
  ROUND_NAMING,
  type GroupListCopy,
  type GroupRow,
} from './group-rows';
import type { useGroupNames } from './use-group-names';

// Always the same PlayerRow, so a seat a friend claims live stays mounted and plays its arrival.
export function SeatRow({
  row,
  art,
  names,
  copy,
  editable,
  round,
  ballHidden,
  cardStyle,
  nameStyle,
  tagStyle,
}: {
  row: GroupRow;
  art: BallArt | null;
  names: ReturnType<typeof useGroupNames>;
  copy: GroupListCopy;
  editable: boolean;
  round: boolean;
  ballHidden?: boolean;
  cardStyle?: AnimatedViewStyle;
  nameStyle?: AnimatedViewStyle;
  tagStyle?: AnimatedViewStyle;
}) {
  const typing = useNameTyping((text) => names.type(row.ball, text));
  const shared = {
    art,
    color: row.print,
    ballHidden,
    cardStyle,
    nameStyle,
    tagStyle,
    testID: `group-row-${row.ball}`,
  };
  if (!isNameField(row, round ? ROUND_NAMING : ONBOARDING_NAMING)) {
    return (
      <PlayerRow
        {...shared}
        kind="joined"
        name={row.name}
        tag={row.kind === 'you' ? copy.you : copy.joinedTag(row.named)}
      />
    );
  }
  const value = names.valueOf(row);
  const empty = value.trim() === '';
  return (
    <PlayerRow
      {...shared}
      kind="field"
      value={value}
      placeholder={row.colorName}
      tag={row.kind === 'you' ? copy.you : undefined}
      filled={round && !empty}
      ballDimmed={empty}
      {...typing}
      onFocus={() => names.focus(row.ball)}
      onBlur={() => names.blur(row.ball)}
      onSubmitEditing={() => names.submit(row.ball)}
      submitBehavior="submit"
      returnKeyType={names.returnKey(row.ball)}
      editable={editable}
      inputRef={names.inputRef(row.ball)}
      accessibilityLabel={copy.fieldLabel(row.colorName, row.kind === 'you')}
    />
  );
}

type AnimatedViewStyle = ComponentProps<typeof PlayerRow>['cardStyle'];
