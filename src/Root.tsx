import {Composition, Still} from 'remotion';
import {Aerea} from './motor/Aerea';
import {Plaza} from './motor/Plaza';
import {DURACION, FPS} from './guion';
import {Pieza} from './Pieza';
import {lienzo} from './theme';

export const Root = () => (
  <>
    <Still id="Plaza" component={Plaza} width={lienzo.ancho} height={lienzo.alto} />
    <Composition id="Pieza" component={Pieza} durationInFrames={DURACION} fps={FPS} width={lienzo.ancho} height={lienzo.alto} />
  </>
);
