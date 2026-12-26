// The first version of the app had its code in a file of this name. Browsers keep its page for a few
// minutes after a release and would stay blank without this file: reloading brings the current page.
if (performance.getEntriesByType('navigation')[0]?.type !== 'reload') location.reload();
