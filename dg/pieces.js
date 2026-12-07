/* The catalogue. Each entry is one piece: a name, a category, a sentence saying
   how it works, and a build function that writes it into the card's stage. */
(function(){
'use strict';
var K = window.DGK, T = K.T, TA = K.TA, mk = K.mk, q = K.q, qa = K.qa, on = K.on, clamp = K.clamp, say = K.say, loop = K.loop, later = K.later, clock = K.clock;

window.DG_CATS = [
  ['btn', 'أزرار', 'Buttons', 'paper'],
  ['field', 'حقول', 'Fields', 'paper'],
  ['toggle', 'مفاتيح', 'Toggles', 'chalk'],
  ['range', 'شرائح', 'Sliders', 'paper'],
  ['audio', 'صوت', 'Audio', 'ink'],
  ['shape', 'أشكال', 'Shapes', 'ink'],
  ['motion', 'حركة', 'Motion', 'paper'],
  ['card', 'بطاقات', 'Cards', 'kraft'],
  ['nav', 'تنقّل', 'Navigation', 'chalk'],
  ['overlay', 'تراكبات', 'Overlays', 'paper'],
  ['data', 'بيانات', 'Data', 'ink'],
  ['type', 'نص', 'Type', 'paper'],
  ['list', 'قوائم', 'Lists', 'kraft']
];


var P = window.DGP = window.DGP || [];
window.DG_PIECES = P;
function piece(o){ P.push(o); }

/* Pieces are added by b1..b7 in category order. */
})();
