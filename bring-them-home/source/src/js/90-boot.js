// Pick a role: a phone, or a link with a join code, opens the gun pad; anything else is the big screen.
(function boot() {
  const h = (location.hash || '').toLowerCase(), m = /^#join-([a-z0-9]{4})$/.exec(h);
  let phone = false;
  try { phone = matchMedia('(pointer: coarse)').matches && Math.min(window.screen.width, window.screen.height) < 700; } catch (e) { }
  if (m || h === '#join' || phone) Pad.show(m ? m[1].toUpperCase() : ''); else Host.show();
  window.addEventListener('hashchange', () => {
    const k = /^#join-([a-z0-9]{4})$/.exec((location.hash || '').toLowerCase());
    if (k && $('pad').hidden) { Host.hide(); Pad.show(k[1].toUpperCase()); }
  });
})();
