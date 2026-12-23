import {Composition, Still} from 'remotion';
import {Medianoche} from './escenas/Medianoche';
import {Plaza} from './motor/Plaza';
import {FPS} from './guion';
import {lienzo} from './theme';

export const Root = () => (
  <>
    <Still id="Medianoche" component={Medianoche} width={lienzo.ancho} height={lienzo.alto} />
    <Still id="Plaza" component={Plaza} width={lienzo.ancho} height={lienzo.alto} />
    <Composition id="PruebaPlaza" component={Plaza} durationInFrames={60} fps={FPS} width={lienzo.ancho} height={lienzo.alto} />
  </>
);
