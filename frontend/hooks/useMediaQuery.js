import { useState, useEffect } from 'react';

/**
 * Hook personalizado para detectar si una media query de CSS coincide.
 * @param {string} query - La media query a evaluar (ej. '(min-width: 1024px)').
 * @returns {boolean} - `true` si la query coincide, `false` en caso contrario.
 */
export const useMediaQuery = (query) => {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(query);
    if (media.matches !== matches) {
      setMatches(media.matches);
    }
    const listener = () => setMatches(media.matches);
    window.addEventListener('resize', listener);
    return () => window.removeEventListener('resize', listener);
  }, [matches, query]);

  return matches;
};

