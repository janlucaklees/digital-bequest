<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Digital Bequest: {{TITLE}}</title>
<style>
{{FONTS}}
{{BASE}}
{{CSS}}
</style>
</head>
<body>
<input type="radio" name="view" id="t-write" checked /><input type="radio" name="view" id="t-locked" /><input type="radio" name="view" id="t-open" /><input type="radio" name="view" id="t-print" />
<nav class="switch" aria-label="Screens of this proposal"><label for="t-write">Writing</label><label for="t-locked">Unlocking</label><label for="t-open">Unlocked</label><label for="t-print">Printed page</label></nav>

<main class="view write">
{{MAST}}
<section class="step s1"><div class="head"><h2>1. Your Message</h2></div><div class="body"><p>Leave a Message for your loved ones</p><textarea aria-label="Your Message" rows="12">{{MESSAGE}}</textarea></div></section>
<section class="step s2"><div class="head"><h2>2. Your Credentials (Encrypted)</h2></div><div class="body"><p>Enter important credentials that your loved ones will need to access your devices and password managers.</p><textarea aria-label="Your Credentials" rows="12">{{CREDENTIALS}}</textarea></div></section>
<section class="step s3"><div class="head"><h2>3. Your Password</h2></div><div class="body"><p>Protect your credentials with a unique password. Give this password to your loved ones so only they can access your credentials in the event of your death.</p><label for="p1">Enter your Password</label><input id="p1" type="password" autocomplete="off" value="example" /><label for="p2">Repeat your Password</label><input id="p2" type="password" autocomplete="off" value="example" /></div></section>
<section class="step s4"><div class="head"><h2>4. Your PDF</h2></div><div class="body">{{SHEET}}<button type="button">Download PDF</button></div></section>
</main>

<main class="view survivor locked">
{{MAST}}
<section class="step"><div class="head"><h2>Sorry for your loss.</h2></div><div class="body"><p>As you are here, it means you must have lost someone. But they left you something. Enter the password that they have given to you to retrieve it.</p><label for="p3">Enter the Password they gave you</label><input id="p3" type="password" autocomplete="off" /><h3>Here is what was left to you:</h3><pre></pre></div></section>
</main>

<main class="view survivor open">
{{MAST}}
<section class="step"><div class="head"><h2>Sorry for your loss.</h2></div><div class="body"><p>As you are here, it means you must have lost someone. But they left you something. Enter the password that they have given to you to retrieve it.</p><label for="p4">Enter the Password they gave you</label><input id="p4" type="password" autocomplete="off" value="example" /><h3>Here is what was left to you:</h3><pre>{{CREDENTIALS}}</pre></div></section>
</main>

<main class="view print">{{SHEET}}</main>
</body>
</html>
