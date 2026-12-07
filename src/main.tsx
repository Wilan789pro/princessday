import './utils/epochBoot';
import { installChunkRecovery } from './utils/chunks';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { MotionConfig } from 'framer-motion';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/500-italic.css';
import '@fontsource/cormorant-garamond/600.css';
import '@fontsource-variable/manrope';
import '@fontsource-variable/jetbrains-mono';
import './styles/theme.css';
import './styles/animations.css';
import App from './App';
import { SoundProvider } from './audio/SoundContext';

// A tab from before a deploy asks for chunks that no longer exist: reload once instead of a blank screen.
installChunkRecovery();
(window as unknown as { __prismBooted?: boolean }).__prismBooted = true;

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <MotionConfig reducedMotion="user">
      <SoundProvider>
        <App />
      </SoundProvider>
    </MotionConfig>
  </React.StrictMode>,
);
