// DEV TOOL: the dev tools' own plain controls. A neutral dark debug look in the system font, on
// purpose nothing like the product (no venue colours, fonts, glass or round buttons), so a dev
// control is never mistaken for part of the app.

import type { ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Switch, Text, View, type TextStyle } from 'react-native';

export const devColors = {
  background: '#0e0e10',
  surface: '#1c1c1f',
  raised: '#2c2c30',
  separator: '#3a3a3e',
  text: '#f2f2f5',
  secondary: '#8e8e93',
  accent: '#0a84ff',
  danger: '#ff453a',
  good: '#30d158',
  warn: '#ff9f0a',
} as const;

export const devMono = Platform.select({ ios: 'Menlo', default: 'monospace' });

/** The smallest tappable height (pt). */
export const DEV_ROW = 44;

type Tone = 'default' | 'accent' | 'danger';

export function DevText({
  children,
  size = 15,
  color = devColors.text,
  weight,
  mono = false,
  style,
  numberOfLines,
  accessibilityRole,
}: {
  children: ReactNode;
  size?: number;
  color?: string;
  weight?: TextStyle['fontWeight'];
  mono?: boolean;
  style?: TextStyle;
  numberOfLines?: number;
  accessibilityRole?: 'header';
}) {
  return (
    <Text
      numberOfLines={numberOfLines}
      accessibilityRole={accessibilityRole}
      style={[
        { fontSize: size, lineHeight: Math.round(size * 1.3), color, fontWeight: weight },
        mono && { fontFamily: devMono },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

/** A group: a small header over a card of rows. */
export function DevSection({
  title,
  detail,
  children,
}: {
  title: string;
  /** Short state on the header's right (e.g. "step 12/80"). */
  detail?: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <DevText size={12} weight="600" color={devColors.secondary} style={styles.caps}>
          {title}
        </DevText>
        {detail ? (
          <DevText size={12} color={devColors.secondary} mono>
            {detail}
          </DevText>
        ) : null}
      </View>
      <View style={styles.card}>{children}</View>
    </View>
  );
}

/** A flat row: a label on the left, a control on the right. Rows after the first get a hairline. */
export function DevRow({
  label,
  detail,
  children,
  first = false,
}: {
  label: string;
  detail?: string;
  children?: ReactNode;
  first?: boolean;
}) {
  return (
    <View style={[styles.row, !first && styles.rule]}>
      <View style={styles.rowLabel}>
        <DevText>{label}</DevText>
        {detail ? (
          <DevText size={12} color={devColors.secondary}>
            {detail}
          </DevText>
        ) : null}
      </View>
      {children}
    </View>
  );
}

/** Small flat buttons that wrap, in a card. */
export function DevActions({ children, first = false }: { children: ReactNode; first?: boolean }) {
  return <View style={[styles.actions, !first && styles.rule]}>{children}</View>;
}

/** A small flat action button. */
export function DevAction({
  label,
  onPress,
  disabled = false,
  selected = false,
  tone = 'default',
  compact = false,
  grow = false,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  /** On (a toggle shown as a button). */
  selected?: boolean;
  tone?: Tone;
  /** The dev strip's denser size. */
  compact?: boolean;
  /** Fills its share of a row. */
  grow?: boolean;
  accessibilityLabel?: string;
}) {
  const color =
    tone === 'danger' ? devColors.danger : tone === 'accent' ? devColors.accent : devColors.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={compact ? 2 : 0}
      style={({ pressed }) => [
        styles.action,
        compact && styles.actionCompact,
        grow && styles.grow,
        {
          backgroundColor: selected
            ? devColors.accent
            : pressed
              ? devColors.separator
              : devColors.raised,
          opacity: disabled ? 0.35 : 1,
        },
      ]}
    >
      <DevText
        size={compact ? 13 : 14}
        weight="500"
        color={selected ? '#fff' : color}
        numberOfLines={1}
      >
        {label}
      </DevText>
    </Pressable>
  );
}

export interface DevOption<T> {
  value: T;
  label: string;
}

/** A segmented control: one of a few choices. */
export function DevSegmented<T extends string | number>({
  options,
  value,
  onChange,
  disabled = false,
  compact = false,
  accessibilityLabel,
}: {
  options: readonly DevOption<T>[];
  /** Null: none selected. */
  value: T | null;
  onChange: (value: T) => void;
  disabled?: boolean;
  compact?: boolean;
  accessibilityLabel: string;
}) {
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      style={[styles.segmented, compact && styles.segmentedCompact, disabled && styles.dim]}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={String(option.value)}
            accessibilityRole="radio"
            accessibilityLabel={`${accessibilityLabel}: ${option.label}`}
            accessibilityState={{ checked: selected, disabled }}
            disabled={disabled}
            onPress={() => onChange(option.value)}
            hitSlop={{ top: 4, bottom: 4 }}
            style={[styles.segment, compact && styles.segmentCompact, selected && styles.segmentOn]}
          >
            <DevText size={compact ? 13 : 14} weight={selected ? '600' : '400'}>
              {option.label}
            </DevText>
          </Pressable>
        );
      })}
    </View>
  );
}

export function DevSwitch({
  value,
  onChange,
  accessibilityLabel,
}: {
  value: boolean;
  onChange: (value: boolean) => void;
  accessibilityLabel: string;
}) {
  return (
    <Switch
      value={value}
      onValueChange={onChange}
      accessibilityLabel={accessibilityLabel}
      trackColor={{ true: devColors.good, false: devColors.raised }}
      ios_backgroundColor={devColors.raised}
    />
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 6,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: 4,
  },
  caps: {
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  card: {
    backgroundColor: devColors.surface,
    borderRadius: 10,
    overflow: 'hidden',
  },
  row: {
    minHeight: DEV_ROW,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  rule: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: devColors.separator,
  },
  rowLabel: {
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    padding: 8,
  },
  action: {
    minHeight: DEV_ROW,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionCompact: {
    minHeight: 40,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  grow: {
    flexGrow: 1,
    flexBasis: 0,
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: devColors.raised,
    borderRadius: 8,
    padding: 2,
  },
  segmentedCompact: {
    borderRadius: 6,
  },
  segment: {
    minHeight: 36,
    minWidth: 40,
    paddingHorizontal: 10,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentCompact: {
    flexGrow: 1,
    minWidth: 0,
    paddingHorizontal: 4,
    borderRadius: 5,
  },
  segmentOn: {
    backgroundColor: devColors.separator,
  },
  dim: {
    opacity: 0.35,
  },
});
