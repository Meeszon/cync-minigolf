import { useOrderRoute } from '@/screens/order/use-order-route';

/** A table's code scanned with the phone's camera: sets the table, then Order opens as a layer. */
export default function OrderLink() {
  useOrderRoute();
  return null;
}
