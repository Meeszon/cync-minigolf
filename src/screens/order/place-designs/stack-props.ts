import type { TileView } from '../your-order-view';

export interface StackProps {
  place: TileView;
  card: TileView;
  cardRinged: boolean;
  onPlace: () => void;
  onCard: () => void;
}
