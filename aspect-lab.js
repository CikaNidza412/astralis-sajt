'use strict';

const angles = [0, 60, 90, 120, 180];
function measureAspect(a, b, orb) {
  const direct = Math.abs(a - b);
  const distance = Math.min(direct, 360 - direct);
  const nearest = angles.reduce((best, next) => (
    Math.abs(next - distance) < Math.abs(best - distance) ? next : best
  ));
  const difference = Math.abs(nearest - distance);
  return { distance, nearest, difference, matches: difference <= orb + 1e-10 };
}

if (typeof module !== 'undefined') module.exports = { measureAspect };

if (typeof document !== 'undefined') {
  const form = document.querySelector('#aspect-form');
  const sr = document.documentElement.lang === 'sr';
  const names = sr
    ? {0:'konjunkcija',60:'sekstil',90:'kvadrat',120:'trigon',180:'opozicija'}
    : {0:'conjunction',60:'sextile',90:'square',120:'trine',180:'opposition'};
  const format = new Intl.NumberFormat(sr ? 'sr-Latn-RS' : 'en', { maximumFractionDigits: 3 });
  const fmt = n => format.format(n) + '°';
  const fields = ['a', 'b', 'orb'].map(n => form.elements.namedItem(n));
  const output = document.querySelector('#aspect-result');
  const plot = document.querySelector('#aspect-plot');
  const samples = { wrap: [359, 2, 4], trine: [45, 167, 2], square: [28, 121, 2] };
  const point = (angle, r) => [120 + r * Math.sin(angle * Math.PI / 180), 120 - r * Math.cos(angle * Math.PI / 180)];
  function draw(a,b) {
    const p = [point(a,74), point(b,88)];
    p.forEach(([x,y],i) => {
      const circle = plot.querySelectorAll('circle[data-point]')[i];
      circle.setAttribute('cx', x);
      circle.setAttribute('cy', y);
      const label = plot.querySelectorAll('text[data-point]')[i];
      const [tx,ty] = point(i ? b : a, i ? 101 : 61);
      label.setAttribute('x', tx);
      label.setAttribute('y', ty);
    });
  }
  function render() {
    if (!form.checkValidity()) return;
    const [a,b,orb] = fields.map(el => el.valueAsNumber);
    const r = measureAspect(a,b,orb);
    output.textContent = sr
      ? `Kraći luk: ${fmt(r.distance)}. Najbliži aspekt: ${names[r.nearest]} (${fmt(r.nearest)}), odstupanje ${fmt(r.difference)}. ${r.matches ? 'U granicama je' : 'Van je granica'} izabranog orbisa (${fmt(orb)}).`
      : `Shorter arc: ${fmt(r.distance)}. Nearest aspect: ${names[r.nearest]} (${fmt(r.nearest)}), off by ${fmt(r.difference)}. ${r.matches ? 'Inside' : 'Outside'} your chosen orb (${fmt(orb)}).`;
    draw(a,b);
  }
  form.addEventListener('submit', e => { e.preventDefault(); render(); });
  form.addEventListener('input', () => { if (!fields.every(el => el.validity.valid)) output.textContent = sr ? 'Unesite vrednosti u označenim rasponima, pa izmerite ugao.' : 'Enter values in the ranges shown, then measure the angle.'; });
  form.querySelectorAll('[data-sample]').forEach(b => b.addEventListener('click', () => {
    fields.forEach((el,i) => { el.value = samples[b.dataset.sample][i]; });
    render();
  }));
  form.hidden = false;
  render();
}
