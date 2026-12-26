// The first version of the app had its code in a file of this name. Browsers keep its page for a few
// minutes after a release and would stay blank without this file: reloading brings the current page.
// Once is enough to try: if the old page comes back all the same, a sentence stands there instead.
const visit = performance.getEntriesByType('navigation')[0]?.type;
if (visit && visit !== 'reload') location.reload();
else {
	// This page has none of the texts of the app, and whoever opens it may hold a paper in their hands.
	const texts = {
		de: 'Diese Seite wird gerade erneuert. Es ist nichts verloren. Bitte öffnen Sie sie in ein paar Minuten noch einmal.',
		en: 'This page is being renewed. Nothing is lost. Please open it again in a few minutes.',
		ja: 'このページは現在更新中です。何も失われていません。数分後にもう一度開いてください。'
	};
	const language = navigator.language.slice(0, 2);
	document.body.textContent = texts[language] ?? texts.en;
}
