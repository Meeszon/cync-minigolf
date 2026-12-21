import type { Gradient, VenueColors } from '@/venue/types';

export interface MomentColors {
  momentDim: string;
  ticketDash: string;
}

const DASH_LIGHTEN = 0.58;

export function momentColors(colors: VenueColors, ground: Gradient): MomentColors {
  return {
    momentDim: colors.momentDim ?? darkestOf(ground),
    ticketDash: colors.ticketDash ?? towardWhite(colors.ink, DASH_LIGHTEN),
  };
}

function darkestOf(ground: Gradient): string {
  const lightness = (hex: string) => channels(hex).reduce((sum, c) => sum + c, 0);
  return ground.colors.reduce((dark, c) => (lightness(c) < lightness(dark) ? c : dark));
}

function towardWhite(hex: string, amount: number): string {
  const mixed = channels(hex).map((c) => Math.round(c + (255 - c) * amount));
  return `#${mixed.map((c) => c.toString(16).padStart(2, '0').toUpperCase()).join('')}`;
}

function channels(hex: string): number[] {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
}
