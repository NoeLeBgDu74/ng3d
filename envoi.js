const $ = i => document.getElementById(i), f = $('form'), err = $('err'), pret = $('pret');
const k = new URLSearchParams(location.search).get('projet'), r = [...f.querySelectorAll('[data-k]')].find(x => x.dataset.k === k); if (r) r.checked = true;
const a = [...atob(f.dataset.a)].reverse().join(''); let texte = '';
f.addEventListener('submit', e => {
  e.preventDefault(); err.textContent = '';
  const d = Object.fromEntries(new FormData(f)); if (d.botcheck) return; delete d.botcheck;
  for (const n in d) if (!(d[n] = d[n].trim())) delete d[n];
  if (!d.Description || !d.Nom) { err.textContent = 'Il manque la description ou votre nom.'; return; }
  texte = ['Bonjour NG3D,', '', "J'aimerais un devis pour ce projet.", '', ...Object.entries(d).map(([n, v]) => n + ' : ' + v)].join('\r\n');
  $('adr').textContent = a; $('etat').textContent = ''; pret.hidden = false; pret.style.display = 'grid'; pret.scrollIntoView({ block: 'center' }); pret.focus({ preventScroll: true });
  location.href = 'mailto:' + a + '?subject=' + encodeURIComponent('Demande de devis NG3D : ' + d.Nom) + '&body=' + encodeURIComponent(texte);
});
$('copie').addEventListener('click', async () => { try { await navigator.clipboard.writeText(texte); $('etat').textContent = 'Demande copiée. Collez-la dans un nouveau mail.'; } catch { $('etat').textContent = 'La copie est bloquée par votre navigateur. Voici le texte : ' + texte; } });
