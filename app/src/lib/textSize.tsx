import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, Fragment, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { isTextStep, TextStep } from '../theme/textSize';
import { setTextSize } from '../theme/tokens';

// The chosen text size is a device setting (not sensitive), kept in plain local storage.
const KEY = 'ui.textSize';
const EASY_KEY = 'ui.easyRead'; // Easy read is a device setting too: nothing goes to a server.
type Ctx = { step: TextStep; setStep: (s: TextStep) => void; easy: boolean; setEasy: (on: boolean) => void };
const TextSizeCtx = createContext<Ctx>({ step: 'normal', setStep: () => {}, easy: false, setEasy: () => {} });
export const useTextSize = () => useContext(TextSizeCtx);

// Renders children only after the saved size is applied. Children are keyed by the size, so changing it redraws every screen.
export function TextSizeProvider({ children }: { children: ReactNode }) {
  const [step, setStepState] = useState<TextStep>('normal');
  const [easy, setEasyState] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    Promise.all([AsyncStorage.getItem(KEY), AsyncStorage.getItem(EASY_KEY)]).then(([v, e]) => {
      const st: TextStep = isTextStep(v) ? v : 'normal';
      const on = e === 'true';
      setTextSize(st, on); setStepState(st); setEasyState(on);
    }).catch(() => {}).finally(() => setReady(true));
  }, []);
  const setStep = useCallback((s: TextStep) => {
    setTextSize(s, easy); setStepState(s);
    AsyncStorage.setItem(KEY, s).catch(() => {});
  }, [easy]);
  const setEasy = useCallback((on: boolean) => {
    setTextSize(step, on); setEasyState(on);
    AsyncStorage.setItem(EASY_KEY, String(on)).catch(() => {});
  }, [step]);
  if (!ready) return null;
  return <TextSizeCtx.Provider value={{ step, setStep, easy, setEasy }}><Fragment key={`${step}-${easy}`}>{children}</Fragment></TextSizeCtx.Provider>;
}
