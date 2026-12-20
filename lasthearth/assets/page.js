'use strict';
const menu = document.getElementById('menu');
const links = document.getElementById('links');
function toggleMenu(visible) {
  links.classList.toggle('open', visible);
  menu.setAttribute('aria-expanded', String(visible));
}
menu.addEventListener('click', event => {
  const opening = !links.classList.contains('open');
  toggleMenu(opening);
  if (opening && !event.detail) links.querySelector('a').focus();
});
links.addEventListener('click', () => toggleMenu(false));
document.documentElement.classList.add('enhanced');
menu.hidden = false;

const dialog = document.querySelector('dialog');
const shots = Array.from(document.querySelectorAll('.shot'));
const image = dialog.querySelector('img');
let current = 0;
function show(index) {
  current = (index + shots.length) % shots.length;
  const shot = shots[current];
  image.src = shot.href;
  image.alt = shot.querySelector('img').alt;
  dialog.querySelector('span').textContent = (current + 1) + ' / ' + shots.length;
}
if (typeof dialog.showModal === 'function') {
  shots.forEach((shot, i) => shot.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    show(i);
    dialog.showModal();
  }));
  document.getElementById('close').onclick = () => dialog.close();
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  for (const [id, delta] of [['prev',-1], ['next',1]]) {
    const button = document.getElementById(id);
    button.hidden = shots.length < 2;
    button.onclick = () => show(current + delta);
  }
  dialog.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') show(current - 1);
    if (e.key === 'ArrowRight') show(current + 1);
  });
}
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && links.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});
