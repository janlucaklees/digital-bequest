import { m } from '../paraglide/messages.js';
import { locales, type Locale } from '../paraglide/runtime.js';

export type TopicId =
	| 'phone'
	| 'computer'
	| 'manager'
	| 'email'
	| 'codes'
	| 'money'
	| 'insurance'
	| 'papers'
	| 'funeral'
	| 'debts'
	| 'contracts'
	| 'work'
	| 'home'
	| 'people'
	| 'photos'
	| 'wishes'
	| 'other';

/** A line starter the author can add to a topic with one tap. */
export type Prompt = { label: string; text: string };

/** The order in which the author goes through the topics. */
export const writingGroups = [
	{
		title: m.group_keys_title,
		intro: m.group_keys_intro,
		topics: ['phone', 'computer', 'manager', 'email', 'codes']
	},
	{
		title: m.group_find_title,
		intro: m.group_find_intro,
		topics: ['money', 'insurance', 'papers', 'funeral', 'debts', 'contracts', 'work']
	},
	{
		title: m.group_know_title,
		intro: m.group_know_intro,
		topics: ['home', 'people', 'photos', 'wishes', 'other']
	}
] satisfies { title: () => string; intro: () => string; topics: TopicId[] }[];

/**
 * The order in which the survivors need the topics. The wishes come before the devices, so that
 * "do not read my diaries" is seen before anyone looks.
 */
export const readingPhases = [
	{
		title: m.phase_first_days_title,
		intro: m.phase_first_days_intro,
		topics: ['funeral', 'people', 'home', 'papers', 'insurance']
	},
	{
		title: m.phase_when_ready_title,
		intro: m.phase_when_ready_intro,
		topics: ['wishes', 'phone', 'computer', 'manager', 'email', 'codes']
	},
	{
		title: m.phase_weeks_after_title,
		intro: m.phase_weeks_after_intro,
		topics: ['money', 'work', 'debts', 'contracts', 'photos', 'other']
	}
] satisfies { title: () => string; intro: () => string; topics: TopicId[] }[];

export const writingOrder: TopicId[] = writingGroups.flatMap((group) => group.topics);
export const readingOrder: TopicId[] = readingPhases.flatMap((phase) => phase.topics);
export const keyTopics: TopicId[] = writingGroups[0]!.topics;

// Usually hold no secret, so the author may also print them readable on the paper.
const printable = new Set<TopicId>([
	'insurance',
	'papers',
	'funeral',
	'contracts',
	'work',
	'people',
	'wishes'
]);
export const isPrintable = (id: TopicId): boolean => printable.has(id);

/** Needed in the first days, maybe before anyone opens the codes. */
export const isNeededSoon = (id: TopicId): boolean => id === 'funeral';

type Message = (inputs?: object, options?: { locale?: Locale }) => string;
const messages = m as unknown as Record<string, Message | undefined>;

const text = (id: TopicId, part: string, locale?: Locale): string =>
	messages[`topic_${id}_${part}`]?.({}, locale && { locale }) ?? '';

export const topicName = (id: TopicId, locale?: Locale): string => text(id, 'name', locale);
export const topicQuestion = (id: TopicId): string => text(id, 'ask');
export const topicReminder = (id: TopicId): string => text(id, 'forget');
export const topicHelp = (id: TopicId): string => text(id, 'help');

export function topicPrompts(id: TopicId): Prompt[] {
	const prompts: Prompt[] = [];
	for (let number = 1; messages[`topic_${id}_chip_${number}_label`]; number++) {
		prompts.push({
			label: text(id, `chip_${number}_label`),
			text: text(id, `chip_${number}_text`)
		});
	}
	return prompts;
}

const idsByName = new Map(
	locales.flatMap((locale) => writingOrder.map((id) => [topicName(id, locale), id] as const))
);

/**
 * Finds the topic behind a name in any language. The names are stored in the printed codes: whoever
 * changes one has to keep the old name working, see the test.
 */
export const findTopicByName = (name: string): TopicId | undefined => idsByName.get(name);
