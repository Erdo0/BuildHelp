const componentLinks = document.querySelectorAll('.parts-page .jump-nav a');
const componentCards = document.querySelectorAll('.parts-page .component-card');

function showComponent(id) {
  const selectedId = document.getElementById(id)?.classList.contains('component-card') ? id : 'cpu';

  componentCards.forEach((card) => {
    card.hidden = card.id !== selectedId;
  });

  componentLinks.forEach((link) => {
    if (link.hash === `#${selectedId}`) {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
  });
}

componentLinks.forEach((link) => {
  link.addEventListener('click', (event) => {
    event.preventDefault();
    history.pushState(null, '', link.hash);
    showComponent(link.hash.slice(1));
  });
});

window.addEventListener('popstate', () => showComponent(location.hash.slice(1)));
window.addEventListener('hashchange', () => showComponent(location.hash.slice(1)));
showComponent(location.hash.slice(1));

const motherboardTabs = document.querySelectorAll('.motherboard-platform-tab');
const motherboardPanels = document.querySelectorAll('.motherboard-platform-panel');

function showMotherboardPlatform(platform) {
  motherboardTabs.forEach((tab) => {
    const selected = tab.dataset.platform === platform;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
  });
  motherboardPanels.forEach((panel) => {
    panel.hidden = panel.dataset.platform !== platform;
  });
}

motherboardTabs.forEach((tab, index) => {
  tab.addEventListener('click', () => showMotherboardPlatform(tab.dataset.platform));
  tab.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const next = (index + (event.key === 'ArrowRight' ? 1 : motherboardTabs.length - 1)) % motherboardTabs.length;
    showMotherboardPlatform(motherboardTabs[next].dataset.platform);
    motherboardTabs[next].focus();
  });
});
showMotherboardPlatform('amd');

const ramTabs = document.querySelectorAll('.ram-generation-tab');
const ramPanels = document.querySelectorAll('.ram-generation-panel');

function showRamGeneration(generation) {
  ramTabs.forEach((tab) => {
    const selected = tab.dataset.generation === generation;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
  });
  ramPanels.forEach((panel) => {
    panel.hidden = panel.dataset.generation !== generation;
  });
}

ramTabs.forEach((tab, index) => {
  tab.addEventListener('click', () => showRamGeneration(tab.dataset.generation));
  tab.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const next = (index + (event.key === 'ArrowRight' ? 1 : ramTabs.length - 1)) % ramTabs.length;
    showRamGeneration(ramTabs[next].dataset.generation);
    ramTabs[next].focus();
  });
});
showRamGeneration('ddr5');
