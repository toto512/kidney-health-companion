import { ComponentRef, useContext, useEffect, useRef } from 'react';
import { Text as RNText, TextProps } from 'react-native';
import { textOf } from '@/lib/readText';
import { InsideText, useReadScope } from '@/lib/readScope';

let nextId = 1;

// Same as the React Native Text. Inside a Screen it also tells "Read this page aloud" what it says.
// Icons and other text marked accessible={false} are not read. Text inside another Text is read as part of the outer one.
export function Text(props: TextProps & { children?: unknown }) {
  const scope = useReadScope();
  const inside = useContext(InsideText);
  const id = useRef(0);
  const ref = useRef<ComponentRef<typeof RNText>>(null);
  const entry = useRef({ text: '' });
  entry.current.text = props.accessible === false || props.importantForAccessibility === 'no-hide-descendants' ? '' : textOf(props.children);
  useEffect(() => {
    if (!scope || inside) return;
    if (!id.current) id.current = nextId++;
    const my = id.current;
    scope.add(my, {
      get text() { return entry.current.text; },
      measure: (cb) => { const n = ref.current; if (!n) return cb(0, 0, 0, 0); n.measureInWindow((x, y, w, h) => cb(x, y, w, h)); },
    });
    return () => scope.remove(my);
  }, [scope, inside]);
  const node = <RNText ref={ref} {...(props as TextProps)} />;
  return inside ? node : <InsideText.Provider value={true}>{node}</InsideText.Provider>;
}
