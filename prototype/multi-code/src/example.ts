import type { Topic } from './letter';

export const topicTitles = ['Phone', 'Computer', 'Password manager', 'Bank', 'Contracts', 'Wishes'];

/** Made-up text that is long enough for several codes. */
export const example: Topic[] = [
	{
		title: 'Phone',
		text: 'PIN of the phone: 482913\nPIN of the SIM card: 7730, PUK 55810276\nPlease keep the contract running for three months. Many login codes arrive by text message on this number.'
	},
	{
		title: 'Computer',
		text: 'The grey laptop on the desk.\nDisk password at start: copper-lantern-93-Vq!x\nLogin: robin / wR7#pLm2-tulip\nThe backup disk is in the left drawer. It has the same disk password.'
	},
	{
		title: 'Password manager',
		text: 'Almost everything is in here, start with it.\nAddress: https://vault.example.org\nEmail: robin@example.org\nSecret key: A3-K7QX2M-9TRW4P-LC6ZH-8VNDJ-F2YBS-5GEXU\nPassword: marble-otter-window-46-Kp\nRecovery codes: 8h3k-29dm-xq71, p0vz-6t4w-ls85, m9rc-1yfb-e27u, 4gja-n53x-oh60'
	},
	{
		title: 'Bank',
		text: 'Current account: Example Bank, IBAN DE00 1234 5678 9012 3456 78\nOnline login: 2291847 / Zf4!mossy-Ramp\nSavings: Sample Savings Bank, account 88120457, adviser Kim Sample, phone 0123 456789\nShares: Demo Broker, login robin.demo, password 7Lq_harbour-Tint, second factor in the app on my phone.\nThe safe deposit box is number 317. The key is on the hook behind the boiler.\nPlease do not close the current account before the insurance has paid out.'
	},
	{
		title: 'Contracts',
		text: 'Electricity: Demo Energy, customer 5521-90, runs until March\nInternet: Sample Net, customer 73004418, hotline 0800 0000000\nInsurance: life insurance at Example Life, policy LV-2219-88-C, folder "Insurance", second shelf\nHousehold insurance: policy HR-7781-04-Q\nStreaming: Demo Films, paid from the current account on the 5th, just cancel it\nWeb address example.org: registered at Demo Domains, login robin77 / Bv9-pepper-Quill. Keep it for a year, the family email runs on it.\nGym: cancel in writing, member 40417'
	},
	{
		title: 'Wishes',
		text: 'Please do not read my diaries, burn them.\nThe photos are on the computer in "Pictures". Copy them before you close any account.\nThe cat goes to Alex, we talked about it. She only eats the food with the blue label.\nNo black clothes, please. Play the long version of the song from the holiday in Norway.\nAnd take your time. None of this has to happen in the first week.'
	}
];
