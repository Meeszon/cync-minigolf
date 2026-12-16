import { createContext, use } from 'react';

export const LayerShown = createContext(true);

export const useLayerShown = () => use(LayerShown);
