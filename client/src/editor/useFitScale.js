import { useLayoutEffect, useState } from 'react';
import { PAGE_WIDTH } from './page.js';

// Shrinks the page to fit the space it is given, and never enlarges it.
export function useFitScale(stage) {
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const fit = () => {
      const space = stage.current?.clientWidth;
      if (space) setScale(Math.min(1, space / PAGE_WIDTH));
    };
    fit();
    if (!window.ResizeObserver || !stage.current) return undefined;
    const observer = new ResizeObserver(fit);
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, [stage]);
  return scale;
}
