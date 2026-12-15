import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';

import { useCopy } from '@/copy';
import { SegmentedTabs } from '@/components/segmented-tabs';
import type { Menu, MenuCategoryId } from '@/order/types';
import { useTheme } from '@/theme/theme-provider';

interface CategoryTabsProps {
  menu: Menu;
  active: MenuCategoryId;
  onPick: (category: MenuCategoryId) => void;
}

export function CategoryTabs({ menu, active, onPick }: CategoryTabsProps) {
  const copy = useCopy();
  const theme = useTheme();
  const window = useWindowDimensions();
  const segments = useMemo(
    () => menu.map((category) => ({ id: category.id, label: category.name })),
    [menu],
  );
  return (
    <SegmentedTabs
      segments={segments}
      active={active}
      onPick={onPick}
      width={window.width - 2 * theme.layout.screenInset}
      accessibilityLabel={copy.order.menu.tabs}
      testID="category"
    />
  );
}
