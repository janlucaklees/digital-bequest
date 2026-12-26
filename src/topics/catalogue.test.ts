import { describe, expect, it } from 'bun:test';
import { locales } from '../paraglide/runtime.js';
import { findTopicByName, readingOrder, topicName, writingOrder } from './catalogue';

describe('topics', () => {
	// Printed codes hold these names. When a name changes, the old one has to be found as well.
	it('should recognise every name that was ever printed.', () => {
		const printed = {
			phone: ['Phone', 'Handy', 'スマートフォン'],
			manager: ['Password manager', 'Passwortmanager', 'パスワード管理アプリ'],
			money: ['Banks and money', 'Banken und Geld', '銀行とお金'],
			wishes: ['Personal wishes', 'Persönliche Wünsche', '希望と伝えたいこと']
		};
		for (const [id, names] of Object.entries(printed))
			for (const name of names) expect(findTopicByName(name)).toBe(id as 'phone');
	});

	it('should have a name of its own for every topic in every language.', () => {
		for (const locale of locales)
			for (const id of writingOrder) {
				expect(topicName(id, locale)).not.toBe('');
				expect(findTopicByName(topicName(id, locale))).toBe(id);
			}
	});

	it('should show the survivors every topic the author can write.', () => {
		expect(readingOrder.toSorted()).toEqual(writingOrder.toSorted());
	});
});
