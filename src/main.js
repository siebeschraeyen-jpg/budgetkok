import '@fontsource-variable/manrope';
import '@fontsource-variable/inter';
import './app.css';
import { mount } from 'svelte';
import App from './App.svelte';
import { laad } from './lib/staat.svelte.js';
import { startOffline } from './lib/app.svelte.js';

await laad();
mount(App, { target: document.getElementById('app') });
startOffline();
