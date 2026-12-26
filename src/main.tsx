import { render } from '@solidjs/web';
import './main.css';
import { App } from './App';
import { removeExpiredCodes } from './lib/letter/collection';

const root = document.getElementById('app')!;
root.replaceChildren();
render(() => <App />, root);
removeExpiredCodes();
