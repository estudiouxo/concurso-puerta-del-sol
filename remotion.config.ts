import {Config} from '@remotion/cli/config';

// El Chrome que descarga Remotion se cuelga en Mac Intel con macOS 13; en otro equipo se puede quitar.
Config.setBrowserExecutable('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
Config.setChromeMode('chrome-for-testing');
Config.setChromiumOpenGlRenderer('angle');
