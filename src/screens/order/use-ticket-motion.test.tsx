import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';

import { couponLanding } from '@/navigation/coupon-landing';

import { useTicketMotion } from './use-ticket-motion';

jest.mock('@/order/app-order', () => ({ orderStore: { subscribe: () => () => undefined } }));

function Ticket() {
  const motion = useTicketMotion(true, false);
  return <Animated.View testID="ticket" style={motion.ticket} />;
}

const style = () => StyleSheet.flatten(screen.getByTestId('ticket').props.style);

it('lands the first time Order shows a coupon', async () => {
  await render(<Ticket />);
  expect(style()).toMatchObject({ opacity: 0, transform: [{ translateY: -14 }, { scale: 0.97 }] });
});

it('rests in its place at once once landed, as Order your drink opens on it', async () => {
  couponLanding.finish();
  await render(<Ticket />);
  expect(style().opacity).toBe(1);
  expect(style().transform).toContainEqual({ scale: 1 });
});
