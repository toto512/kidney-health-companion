import { createContext, useContext } from 'react';

// Every ReadText inside a Screen signs up here. The Read aloud button asks them for their text and their place on screen.
export type ReadEntry = { text: string; measure: (cb: (x: number, y: number, w: number, h: number) => void) => void };
export type ReadScopeValue = { add: (id: number, e: ReadEntry) => void; remove: (id: number) => void };
export const ReadScope = createContext<ReadScopeValue | null>(null);
export const InsideText = createContext(false);
export const useReadScope = () => useContext(ReadScope);
