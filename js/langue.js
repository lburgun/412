// Le sélecteur de langue (la bouche).
(() => {
  'use strict';
  const L = window.LANGUES_412;

  const boite = document.getElementById('langues');
  const bouche = document.getElementById('bouche');
  const code = document.getElementById('bouche-code');
  const liste = document.getElementById('langue-liste');
  const montreActive = () => {
    code.textContent = L.langue().toUpperCase();
    for (const b of liste.querySelectorAll('button')) {
      if (b.lang === L.langue()) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    }
  };
  for (const [l, nom] of Object.entries(L.NOMS)) {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.lang = l;
    b.textContent = nom;
    li.append(b);
    liste.append(li);
  }
  montreActive();
  const ouvre = (oui) => {
    boite.classList.toggle('tiree', oui);
    bouche.setAttribute('aria-expanded', String(oui));
  };
  bouche.addEventListener('click', () => ouvre(!boite.classList.contains('tiree')));
  liste.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    L.choisit(b.lang);
    montreActive();
    ouvre(false);
    bouche.focus({ preventScroll: true });
  });
  document.addEventListener('click', (e) => { if (!boite.contains(e.target)) ouvre(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !boite.classList.contains('tiree')) return;
    ouvre(false);
    bouche.focus({ preventScroll: true });
  });

})();
