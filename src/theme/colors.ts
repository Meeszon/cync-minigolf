// Shared by every venue; each venue's own colours are in src/venue/venues/.

export const sharedColors = {
  text: '#FFFFFF',
  textSecondary: 'rgba(255,255,255,0.85)',
  textTertiary: 'rgba(255,255,255,0.6)',
  primaryFill: '#FFFFFF',
  field: 'rgba(0,0,0,0.16)',
  fieldFocused: 'rgba(0,0,0,0.24)',
  fieldRing: 'rgba(255,255,255,0.2)',
  fieldRingActive: '#FFFFFF',
  fieldRingFocused: 'rgba(255,255,255,0.6)',
  placeholder: 'rgba(255,255,255,0.5)',
  rowJoined: 'rgba(255,255,255,0.10)',
  seatRing: '#FFFFFF',
  placeholderDot: 'rgba(255,255,255,0.3)',
  keyPressed: 'rgba(255,255,255,0.12)',
  cameraWindow: 'rgba(0,0,0,0.2)',
  cameraBackdrop: '#2A2A2A',
  shadow: '#000000',
  highlight: 'rgba(255,255,255,0.16)',
  listBox: 'rgba(0,0,0,0.16)',
  dialLine: 'rgba(255,255,255,0.2)',
  ballShadow: 'rgba(0,0,0,0.32)',
  scrim: 'rgba(0,0,0,0.5)',
  sheetEdge: 'rgba(255,255,255,0.16)',
  mediaBackdrop: 'rgba(0,0,0,0.16)',
  stepperFill: 'rgba(255,255,255,0.12)',
  /** Under a stepperFill layer: 20% white together, while pressed. */
  chipPressed: 'rgba(255,255,255,0.09)',
  cardRing: 'rgba(255,255,255,0.18)',
} as const;

export const fade = { taken: 0.35, dimmed: 0.45, openSeat: 0.45 } as const;

export const inactiveTabOpacity = 0.45;

export const roundFade = { tab: 0.7, done: 0.6, tee: 0.5, chevron: 0.8 } as const;

export const toastShadow = '0 8px 24px rgba(0,0,0,0.25)';

export const buttonShadow = '0 6px 16px rgba(0,0,0,0.2)';
