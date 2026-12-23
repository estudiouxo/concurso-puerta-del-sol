import {Still} from 'remotion';
import {Medianoche} from './escenas/Medianoche';
import {lienzo} from './theme';

export const Root = () => (
  <Still id="Medianoche" component={Medianoche} width={lienzo.ancho} height={lienzo.alto} />
);
