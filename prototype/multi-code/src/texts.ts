const en = {
	scanTitle: 'Scan the codes left for you.',
	scanLead: 'Hold the camera over the paper. The order does not matter.',
	scanned: (found: number, count: number) => `${found} of ${count} codes scanned`,
	code: (index: number, state: 'found' | 'missing' | 'damaged') =>
		`Code ${index}: ${{ found: 'scanned', missing: 'missing', damaged: 'damaged, scan again' }[state]}`,
	allowCamera: 'Please allow this page to use the camera.',
	noCamera:
		'The camera cannot be used here. You can also scan each code with the normal camera of your phone: they are collected on this page.',
	startCamera: 'Start the camera',
	usePhoto: 'Use a photo of the paper',
	readingPhoto: 'Reading the photo …',
	noCodeInPhoto: 'No code was found in this photo.',
	notALetter: 'This code does not belong to a letter.',
	otherLetter: (mark: string) =>
		`This code belongs to another letter, perhaps to an older print. You are collecting letter ${mark}.`,
	goToLetter: (mark: string) => `Go to letter ${mark}`,
	goOn: 'Go on without the missing codes',
	passwordTitle: 'These notes are for you.',
	passwordLead: 'To read them, you need the password this person gave you.',
	password: 'Password',
	passwordHint:
		'It is shown while you type, so you can check it. Capital and small letters matter.',
	open: 'Open the notes',
	opening: 'Opening …',
	passwordMissing: 'Please enter the password.',
	passwordWrong: 'This password does not fit. Check capital and small letters.',
	passwordWrongOrDamaged:
		'This password does not fit. Check capital and small letters. If it is right, the code may be damaged: scan another one.',
	browserFailed: (reason: string) => `This browser could not open the notes: ${reason}`,
	letterTitle: 'This was left for you.',
	opened: (milliseconds: number) => `Opened in ${milliseconds} milliseconds.`,
	continued: '(continued)',
	gap: 'A part is missing here, because a code is missing or damaged.',
	scanMissing: 'Scan the missing codes',
	change: 'This is my own letter: change it',
	forget: 'Finished: forget the scanned codes',
	codesGone: 'The scanned codes are no longer here. Please scan them from the paper again.',
	linkDamaged: 'This link is damaged. Please scan the code once more.'
};

const de: typeof en = {
	scanTitle: 'Scannen Sie die hinterlassenen Codes.',
	scanLead: 'Halten Sie die Kamera auf das Papier. Die Reihenfolge ist egal.',
	scanned: (found, count) => `${found} von ${count} Codes gescannt`,
	code: (index, state) =>
		`Code ${index}: ${{ found: 'gescannt', missing: 'fehlt', damaged: 'beschädigt, bitte noch einmal scannen' }[state]}`,
	allowCamera: 'Bitte erlauben Sie dieser Seite, die Kamera zu benutzen.',
	noCamera:
		'Die Kamera lässt sich hier nicht benutzen. Sie können auch jeden Code mit der normalen Kamera Ihres Handys scannen. Die Codes werden auf dieser Seite gesammelt.',
	startCamera: 'Kamera starten',
	usePhoto: 'Foto vom Papier verwenden',
	readingPhoto: 'Das Foto wird gelesen …',
	noCodeInPhoto: 'Auf diesem Foto ist kein Code zu erkennen.',
	notALetter: 'Dieser Code gehört nicht zu einem Brief.',
	otherLetter: (mark) =>
		`Dieser Code gehört zu einem anderen Brief, vielleicht zu einem älteren Ausdruck. Sie sammeln gerade den Brief ${mark}.`,
	goToLetter: (mark) => `Zum Brief ${mark}`,
	goOn: 'Ohne die fehlenden Codes weiter',
	passwordTitle: 'Diese Notizen sind für Sie.',
	passwordLead: 'Zum Lesen brauchen Sie das Passwort, das Sie von diesem Menschen bekommen haben.',
	password: 'Passwort',
	passwordHint:
		'Es ist beim Tippen sichtbar, damit Sie es prüfen können. Groß- und Kleinschreibung zählt.',
	open: 'Notizen öffnen',
	opening: 'Wird geöffnet …',
	passwordMissing: 'Bitte geben Sie das Passwort ein.',
	passwordWrong: 'Dieses Passwort passt nicht. Prüfen Sie die Groß- und Kleinschreibung.',
	passwordWrongOrDamaged:
		'Dieses Passwort passt nicht. Prüfen Sie die Groß- und Kleinschreibung. Wenn es stimmt, ist vielleicht der Code beschädigt: Scannen Sie einen anderen.',
	browserFailed: (reason) => `Dieser Browser konnte die Notizen nicht öffnen: ${reason}`,
	letterTitle: 'Das wurde Ihnen hinterlassen.',
	opened: (milliseconds) => `In ${milliseconds} Millisekunden geöffnet.`,
	continued: '(Fortsetzung)',
	gap: 'Hier fehlt ein Teil, weil ein Code fehlt oder beschädigt ist.',
	scanMissing: 'Fehlende Codes scannen',
	change: 'Das ist mein eigener Brief: ändern',
	forget: 'Fertig: gescannte Codes vergessen',
	codesGone:
		'Die gescannten Codes sind nicht mehr da. Bitte scannen Sie sie noch einmal vom Papier.',
	linkDamaged: 'Dieser Link ist beschädigt. Bitte scannen Sie den Code noch einmal.'
};

const isGerman = navigator.language.toLowerCase().startsWith('de');

/** Texts for the person who opens a letter, in the language of the phone. */
export const texts = isGerman ? de : en;
export const language = isGerman ? 'de' : 'en';
