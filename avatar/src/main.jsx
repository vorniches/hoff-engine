import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.jsx';
import { Saver } from './Saver.jsx';
import './fonts.css';

// ?saver=1 opens the screensaver (the banner scene with a bouncing monitor) instead of the avatar stage.
const saver = new URLSearchParams(location.search).get('saver') === '1';
createRoot(document.getElementById('root')).render(saver ? <Saver /> : <App />);
