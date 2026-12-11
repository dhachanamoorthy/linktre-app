import { createContext, useContext } from 'react';
import { SHIPPED, type DesignConfig } from './options';

export interface DesignState {
  config: DesignConfig;
  setConfig: (c: DesignConfig) => void;
  /** Changes when the lab's "Replay" button is pressed: keys the animated page so its entrance runs again. */
  replayKey: number;
  replay: () => void;
}

export const DesignContext = createContext<DesignState>({
  config: SHIPPED,
  setConfig: () => undefined,
  replayKey: 0,
  replay: () => undefined,
});

export const useDesign = () => useContext(DesignContext);
