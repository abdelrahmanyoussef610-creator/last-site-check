/* Hand-made pages for the cases a live site rarely gives you in one place. */
module.exports = {
  bare: '<!doctype html>\n<html>\n<head>\n<meta charset="utf-8">\n</head>\n<body><h1>مخبز أبو خالد</h1><p>خبز بلدي طازج كل صباح في المنصورة. اطلب قبل العاشرة صباحًا.</p></body>\n</html>\n',
  noHead: '<!doctype html><html lang="en"><body><h1>Shop</h1><p>Hand made things.</p><img src="http://cdn.example.net/a.png"></body></html>',
  upper: '<!DOCTYPE HTML>\n<HTML LANG="EN">\n<HEAD><TITLE>Old page</TITLE></HEAD>\n<BODY><P>Hello</P></BODY>\n</HTML>\n',
  metaOrder: '<!doctype html><html lang="en"><head><meta content="a description that is here already" name="description"><title>Fine title here</title></head><body><p>x</p></body></html>',
  fonts: '<!doctype html><html lang="en"><head><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cairo"><link rel="stylesheet" href="/s.css"><script src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"></script><title>A page with fonts and an ad script</title><meta name="description" content="A description that is long enough to be fine for the checker."><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><p>Body text here.</p></body></html>',
  arabicNoLang: '<!doctype html><html><head><meta charset="utf-8"><title>متجر</title></head><body><p>هذا نص عربي طويل لاختبار اكتشاف اللغة في الصفحة، ونسبة الحروف العربية فيه أعلى بكثير من الحروف اللاتينية.</p></body></html>',
  links: '<!doctype html><html lang="en"><head><title>Site with links</title></head><body><a href="/privacy.html">Privacy</a><p>Text.</p></body></html>'
};
