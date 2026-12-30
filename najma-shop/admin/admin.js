(() => {
  const overlay = document.getElementById('admin-guide');
  const openButton = document.getElementById('admin-guide-open');
  const closeButton = document.getElementById('admin-guide-close');
  const doneButton = document.getElementById('admin-guide-done');
  if (!overlay || !openButton || !closeButton || !doneButton) return;

  let returnFocus = null;
  const closeGuide = () => {
    localStorage.setItem('najmaAdminGuideSeen', 'true');
    overlay.hidden = true;
    document.body.classList.remove('admin-guide-open');
    returnFocus?.focus();
  };
  const openGuide = () => {
    returnFocus = document.activeElement;
    overlay.hidden = false;
    document.body.classList.add('admin-guide-open');
    closeButton.focus();
  };

  openButton.addEventListener('click', openGuide);
  closeButton.addEventListener('click', closeGuide);
  doneButton.addEventListener('click', closeGuide);
  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) closeGuide();
  });
  document.addEventListener('keydown', (event) => {
    if (overlay.hidden) return;
    if (event.key === 'Escape') {
      closeGuide();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = [...overlay.querySelectorAll('button:not(:disabled)')]
      .filter((element) => element.getClientRects().length);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
  if (localStorage.getItem('najmaAdminGuideSeen') !== 'true') openGuide();
})();
