import { createContext, use } from 'react';

export const LayerShown = createContext(true);

/** False while Order is put away: what loops for ever waits meanwhile. */
export const useLayerShown = () => use(LayerShown);
