import type { Piece, Topic } from '../lib/letter/letter';
import { m } from '../paraglide/messages.js';
import {
	findTopicByName,
	readingOrder,
	topicName,
	writingOrder,
	type TopicId
} from '../topics/catalogue';

export type Draft = {
	texts: Partial<Record<TopicId, string>>;
	/** Topics the author does not need. */
	skipped: Partial<Record<TopicId, boolean>>;
	/** Topics that are also printed readable on the paper. */
	printed: Partial<Record<TopicId, boolean>>;
	/** Null as long as the author keeps the suggested letter, which then follows the language. */
	letter: string | null;
	password: string;
	repetition: string;
};

export const emptyDraft = (): Draft => ({
	texts: {},
	skipped: {},
	printed: {},
	letter: null,
	password: '',
	repetition: ''
});

export const isWritten = (draft: Draft, id: TopicId): boolean => !!draft.texts[id]?.trim();
export const isPrinted = (draft: Draft, id: TopicId): boolean =>
	!!draft.printed[id] && isWritten(draft, id);

/** The letter as it is printed. */
export const letterOf = (draft: Draft): string => draft.letter ?? m.letter_default();

// Everything that is not a topic travels in one last part with an empty title, so that changing the
// notes later brings back all of it. No topic has an empty name.
const SETTINGS_TITLE = '';
type Settings = { letter?: string; printed?: string[]; skipped?: string[] };

export const isSettings = (part: { title: string }): boolean => part.title === SETTINGS_TITLE;

const marked = (flags: Partial<Record<TopicId, boolean>>): TopicId[] =>
	writingOrder.filter((id) => flags[id]);

/** The text stays exactly as typed: a space at the end can be the end of a password. */
export function writtenTopics(draft: Draft): Topic[] {
	return readingOrder
		.filter((id) => isWritten(draft, id))
		.map((id) => ({ title: topicName(id), text: draft.texts[id]! }));
}

/** Everything the author wrote, in the form that goes into the codes. */
export function toLetter(draft: Draft): Topic[] {
	const settings: Settings = {
		// Also the suggested one: it would come back in another language or with other words.
		letter: letterOf(draft),
		printed: marked(draft.printed),
		skipped: marked(draft.skipped)
	};
	return [...writtenTopics(draft), { title: SETTINGS_TITLE, text: JSON.stringify(settings) }];
}

function parseSettings(text: string | undefined): Settings {
	try {
		return JSON.parse(text ?? '{}') as Settings;
	} catch {
		return {};
	}
}

const flags = (ids: string[] = []): Partial<Record<TopicId, boolean>> =>
	Object.fromEntries(writingOrder.filter((id) => ids.includes(id)).map((id) => [id, true]));

/** Brings back what the author wrote from an opened letter. */
export function toDraft(pieces: Piece[], password: string): Draft {
	const settings = parseSettings(pieces.find(isSettings)?.text);
	const texts: Draft['texts'] = {};
	for (const { title, text } of pieces.filter((piece) => !isSettings(piece))) {
		const id = findTopicByName(title);
		// A name this version does not know keeps its text and its name under "anything else".
		const [target, addition]: [TopicId, string] = id ? [id, text] : ['other', `${title}\n${text}`];
		texts[target] = texts[target] ? `${texts[target]}\n\n${addition}` : addition;
	}
	return {
		texts,
		skipped: flags(settings.skipped),
		printed: flags(settings.printed),
		letter: settings.letter ?? null,
		password,
		repetition: password
	};
}

/** Whether an opened letter holds every written topic exactly as the author typed it. */
export function comesBackWhole(draft: Draft, pieces: Piece[]): boolean {
	const { texts } = toDraft(pieces, draft.password);
	return writingOrder.every((id) => !isWritten(draft, id) || texts[id] === draft.texts[id]);
}
