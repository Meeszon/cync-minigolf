import { useWindowDimensions } from 'react-native';

import { SegmentedTabs } from '@/components/segmented-tabs';
import { MENU } from '@/order/menu';
import type { MenuCategoryId } from '@/order/types';
import { useTheme } from '@/theme/theme-provider';

const SEGMENTS = MENU.map((category) => ({ id: category.id, label: category.name }));

interface CategoryTabsProps {
  active: MenuCategoryId;
  onPick: (category: MenuCategoryId) => void;
}

export function CategoryTabs({ active, onPick }: CategoryTabsProps) {
  const theme = useTheme();
  const window = useWindowDimensions();
  return (
    <SegmentedTabs
      segments={SEGMENTS}
      active={active}
      onPick={onPick}
      width={window.width - 2 * theme.layout.screenInset}
      accessibilityLabel="Menu"
      testID="category"
    />
  );
}
