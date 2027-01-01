import { useEffect, useState } from 'react';

const QUERY = '(max-width: 767px)';

export function useIsPhone() {
  const [isPhone, setIsPhone] = useState(() => Boolean(window.matchMedia?.(QUERY).matches));
  useEffect(() => {
    const media = window.matchMedia?.(QUERY);
    if (!media) return undefined;
    const update = () => setIsPhone(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  return isPhone;
}
