import type { JSX } from '@solidjs/web';
import {
	createEffect,
	createSignal,
	Errored,
	lazy,
	Loading,
	Match,
	onSettled,
	Switch
} from 'solid-js';
import { readEntry, type Entry } from './entry';
import { locale } from './i18n/locale';
import { m } from './paraglide/messages.js';
import { ChangePage } from './read/ChangePage';
import { OldLetterPage } from './read/OldLetterPage';
import { QuietPage } from './read/QuietPage';
import { ReadPage } from './read/ReadPage';
import type { Draft } from './write/draft';

const WritePage = lazy(() =>
	import('./write/WritePage').then((module) => ({ default: module.WritePage }))
);

type View = Entry | { kind: 'write'; start?: Draft };

export function App(): JSX.Element {
	const [view, setView] = createSignal<View>(readEntry(location));
	const change = (start: Draft): void => {
		setView({ kind: 'write', start });
		scrollTo(0, 0);
	};

	createEffect(
		() => locale(),
		(language) => {
			document.documentElement.lang = language;
		}
	);
	onSettled(() => {
		const reload = (): void => location.reload();
		addEventListener('hashchange', reload);
		return () => removeEventListener('hashchange', reload);
	});

	return (
		<Errored fallback={<QuietPage title={m.app_load_failed()} />}>
			<Loading fallback={<p>{m.app_loading()}</p>}>
				<Page view={view()} onChange={change} />
			</Loading>
		</Errored>
	);
}

function Page(props: { view: View; onChange: (draft: Draft) => void }): JSX.Element {
	const viewOf = <K extends View['kind']>(kind: K): Extract<View, { kind: K }> | false =>
		props.view.kind === kind && (props.view as Extract<View, { kind: K }>);
	return (
		<Switch>
			<Match when={viewOf('read')}>
				{(view) => <ReadPage collection={view().collection} onChange={props.onChange} />}
			</Match>
			<Match when={viewOf('change')}>
				{(view) => <ChangePage codes={view().codes} onChange={props.onChange} />}
			</Match>
			<Match when={viewOf('old')}>
				{(view) => <OldLetterPage cipher={view().cipher} onChange={props.onChange} />}
			</Match>
			<Match when={viewOf('damaged')}>
				<QuietPage title={m.read_title()} intro={m.read_damaged_link()} />
			</Match>
			<Match when={viewOf('expired')}>
				<QuietPage title={m.read_title()} intro={m.read_expired()} />
			</Match>
			<Match when={viewOf('write')}>
				{(view) => (
					<WritePage start={'start' in view() ? (view() as { start?: Draft }).start : undefined} />
				)}
			</Match>
		</Switch>
	);
}
