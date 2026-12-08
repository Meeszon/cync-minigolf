import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { MENU } from '@/order/menu';
import type { MenuCategoryId } from '@/order/types';

import { ItemCard } from './item-card';
import { menuLayout } from './order-menu-layout';
import { SideGlideView } from './side-glide-view';
import type { Place } from './use-side-glide';

const AFTER_OPENING_MS = 500;

/** The other categories mount once the page has come in, so their pictures are ready on a tap. */
export function ItemLists({ active }: { active: MenuCategoryId }) {
  const [all, setAll] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setAll(true), AFTER_OPENING_MS);
    return () => clearTimeout(timer);
  }, []);

  const index = MENU.findIndex((category) => category.id === active);
  return (
    <View>
      {MENU.map((category, i) => {
        const place = Math.sign(i - index) as Place;
        if (place !== 0 && !all) return null;
        return (
          <SideGlideView
            key={category.id}
            testID={`items-${category.id}`}
            place={place}
            inDelay={0}
            style={[styles.list, place !== 0 && styles.away]}
          >
            {category.items.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </SideGlideView>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: menuLayout.card.gap,
  },
  away: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
});
