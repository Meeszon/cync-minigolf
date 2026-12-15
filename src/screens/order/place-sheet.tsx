import { useEffect, useRef } from 'react';

import { Icon } from '@/components/icon';
import { Sheet } from '@/components/sheet/sheet';
import { useOutOfSight } from '@/components/sheet/use-out-of-sight';
import { useOrder } from '@/order/app-order';
import { useTheme } from '@/theme/theme-provider';

import { ChoiceRow } from '@/components/sheet/choice-row';
import { orderSheetLayout as layout } from './order-sheets-layout';
import { placeView, type PlaceRow } from './place-view';
import { QuietButton, SheetBox, SheetStack } from '@/components/sheet/sheet-parts';
import { useKept } from './use-kept';

interface PlaceSheetProps {
  open: boolean;
  onClose: () => void;
  onScan: () => void;
}

/** Where the order is brought: where you play, or a table. */
export function PlaceSheet({ open, onClose, onScan }: PlaceSheetProps) {
  const theme = useTheme();
  const { away } = useOutOfSight(open, theme.motion.sheet.out);
  const table = useOrder((s) => s.table);
  const inRound = useOrder((s) => s.round !== null);
  const setTable = useOrder((s) => s.setTable);
  const leaving = !open && !away;
  const keptInRound = useKept(inRound, !leaving);
  const keptTable = useKept(table, !leaving);
  const view = placeView(keptInRound, keptTable);
  const scanner = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(scanner.current), []);

  const pick = (place: PlaceRow['place']) => {
    if (place === 'table') {
      clearTimeout(scanner.current);
      scanner.current = setTimeout(onScan, layout.scannerDelay);
    } else if (table !== null) {
      setTable(null);
    }
    onClose();
  };

  return (
    <Sheet open={open} onClose={onClose} accessibilityLabel={view.title}>
      <SheetStack title={view.title}>
        <SheetBox rows>
          {view.rows.map((row) => (
            <ChoiceRow
              key={row.place}
              mark={
                <Icon
                  name={row.place === 'hole' ? 'flag' : 'mapPin'}
                  size={20}
                  color={theme.colors.ink}
                />
              }
              title={row.title}
              line={row.line}
              height={layout.placeHeight}
              // Not the kept table: the tick goes to your pick as the sheet leaves.
              selected={row.info ? undefined : (row.place === 'table') === (table !== null)}
              onPress={row.info ? undefined : () => pick(row.place)}
              testID={`place-${row.place}`}
            />
          ))}
        </SheetBox>
        <QuietButton label={view.close} onPress={onClose} />
      </SheetStack>
    </Sheet>
  );
}
