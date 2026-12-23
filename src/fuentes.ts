import {useEffect, useState} from 'react';
import {cancelRender, continueRender, delayRender} from 'remotion';
import '@fontsource/cormorant-garamond/600.css';
import '@fontsource/cormorant-garamond/700.css';
import {fuente} from './theme';

// El canvas de la esfera se pinta una sola vez: sin la fuente cargada saldría con la del sistema.
export const useFuentes = () => {
  const [listas, setListas] = useState(false);
  const [espera] = useState(() => delayRender('Cargando tipografías'));

  useEffect(() => {
    Promise.all(
      [600, 700].map((peso) => document.fonts.load(`${peso} 100px "${fuente.familia}"`)),
    )
      .then(() => {
        setListas(true);
        continueRender(espera);
      })
      .catch(cancelRender);
  }, [espera]);

  return listas;
};
