import { render } from '@solidjs/web';
import './main.css';
import { App } from './App';

const root = document.getElementById('app')!;
root.replaceChildren();
render(() => <App />, root);
