(() => {
  'use strict';

  const products = (typeof window !== 'undefined' && window.BUILDHELP_PARTS) || [];
  const slots = [
    ['cpu', 'Processor', 'Choose the platform first'],
    ['motherboard', 'Motherboard', 'Match the CPU socket'],
    ['ram', 'Memory', 'Match DDR generation'],
    ['gpu', 'Graphics card', 'Uses a PCIe graphics slot'],
    ['storage', 'M.2 storage', 'Requires an M.2 slot'],
    ['psu', 'Power supply', 'Check wattage and connectors'],
    ['case', 'PC case', 'Check board and cooler clearance'],
    ['cooling', 'CPU cooler', 'Match socket and case space']
  ];
  const slotNames = Object.fromEntries(slots.map(([key, label]) => [key, label]));
  const byId = new Map(products.map((product) => [product.id, product]));
  const selected = {};

  function numberFrom(value) {
    const match = String(value || '').match(/\d+/);
    return match ? Number(match[0]) : null;
  }

  function memoryType(product) {
    return product.attrs.memory || (product.specs.Memory || '').match(/DDR[45]/i)?.[0].toUpperCase() || '';
  }

  function supportsMemory(product, type) {
    return (product.attrs.memory || product.specs.Memory || '').includes(type);
  }

  function socket(product) {
    return product.attrs.socket || product.specs.Socket || '';
  }

  function supportsSocket(cooler, targetSocket) {
    return (cooler.specs.Socket || '').replaceAll('LGA', '').includes(targetSocket.replace('LGA', ''));
  }

  function pairReasons(first, second) {
    const pair = [first, second];
    const get = (category) => pair.find((part) => part.category === category);
    const cpu = get('cpu');
    const board = get('motherboard');
    const ram = get('ram');
    const cooler = get('cooling');
    const pcCase = get('case');
    const psu = get('psu');
    const storage = get('storage');
    const gpu = get('gpu');
    const reasons = [];

    if (cpu && board && socket(cpu) !== socket(board)) {
      reasons.push(`CPU uses ${socket(cpu)}; motherboard uses ${socket(board)}.`);
    }
    if (cpu && ram && !supportsMemory(cpu, memoryType(ram))) {
      reasons.push(`CPU platform does not support ${memoryType(ram)} memory.`);
    }
    if (cpu && ram) {
      const cpuMax = Number((cpu.specs.Memory || '').match(/up to\s+(\d+)\s*GB/i)?.[1]);
      if (cpuMax && Number(ram.attrs.capacity) > cpuMax) {
        reasons.push(`Memory kit exceeds the CPU's ${cpuMax} GB limit.`);
      }
    }
    if (board && ram) {
      if (memoryType(board) !== memoryType(ram)) {
        reasons.push(`Motherboard uses ${memoryType(board)}, not ${memoryType(ram)}.`);
      }
      const boardMax = Number((board.specs.Memory || '').match(/up to\s+(\d+)\s*GB/i)?.[1]);
      const kitSize = Number(ram.attrs.capacity);
      if (boardMax && kitSize > boardMax) {
        reasons.push(`Memory kit exceeds the motherboard's ${boardMax} GB limit.`);
      }
    }
    if (cooler && cpu && !supportsSocket(cooler, socket(cpu))) {
      reasons.push(`Cooler does not list the CPU's ${socket(cpu)} socket.`);
    }
    if (cooler && board && !supportsSocket(cooler, socket(board))) {
      reasons.push(`Cooler does not list the motherboard's ${socket(board)} socket.`);
    }
    if (board && pcCase) {
      const caseFormats = (pcCase.specs.Motherboard || '').toLowerCase();
      const boardFormat = (board.attrs['form-factor'] || '').toLowerCase();
      if (boardFormat === 'micro-atx' && !caseFormats.includes('matx') && !caseFormats.includes('micro-atx')) {
        reasons.push('Case does not list micro-ATX motherboard support.');
      }
      if (boardFormat === 'atx' && !/(^|[^a-z])atx([^a-z]|$)/i.test(caseFormats)) {
        reasons.push('Case does not list ATX motherboard support.');
      }
    }
    if (cooler && pcCase && cooler.specs.Height) {
      const coolerHeight = numberFrom(cooler.specs.Height);
      const caseLimit = numberFrom(pcCase.specs['CPU cooler']);
      if (coolerHeight && caseLimit && coolerHeight > caseLimit) {
        reasons.push(`Cooler is ${coolerHeight} mm high; case allows ${caseLimit} mm.`);
      }
    }
    if (psu && pcCase) {
      const psuDepth = numberFrom(psu.specs['Case depth']);
      const caseLimit = numberFrom(pcCase.specs['PSU length']);
      if (psuDepth && caseLimit && psuDepth > caseLimit) {
        reasons.push(`PSU is ${psuDepth} mm deep; case allows ${caseLimit} mm.`);
      }
    }
    if (storage && board && numberFrom(board.specs['M.2 slots']) === 0) {
      reasons.push('Motherboard has no M.2 storage slot.');
    }
    if (gpu && board && !(board.specs['GPU slot'] || '').includes('x16')) {
      reasons.push('Motherboard does not list a PCIe x16 graphics slot.');
    }
    return reasons;
  }

  function reasonsFor(candidate, build = selected) {
    return Object.entries(build)
      .filter(([category, part]) => category !== candidate.category && part)
      .flatMap(([, part]) => pairReasons(candidate, part));
  }

  // Keep the compatibility rules usable in a small Node check as well as in the page.
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { pairReasons, reasonsFor, products };
  }
  if (typeof document === 'undefined') return;

  const slotContainer = document.getElementById('selector-slots');
  const summaryContainer = document.getElementById('selector-summary-items');
  const checksContainer = document.getElementById('selector-checks');
  const dialog = document.getElementById('selector-dialog');
  const dialogTitle = document.getElementById('selector-dialog-title');
  const dialogHelp = document.getElementById('selector-dialog-help');
  const optionsContainer = document.getElementById('selector-options');
  const search = document.getElementById('selector-search');
  const resultCount = document.getElementById('selector-result-count');
  let activeCategory = 'cpu';

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function partImage(part) {
    const image = element('img', 'selector-part-image');
    image.src = part.image;
    image.alt = part.name;
    image.loading = 'lazy';
    return image;
  }

  function save() {
    try {
      localStorage.setItem('buildhelp-selector-v1', JSON.stringify(
        Object.fromEntries(Object.entries(selected).map(([category, part]) => [category, part.id]))
      ));
    } catch (_) {
      // The selector still works when local storage is unavailable.
    }
  }

  function restore() {
    try {
      const saved = JSON.parse(localStorage.getItem('buildhelp-selector-v1') || '{}');
      for (const [category] of slots) {
        const part = byId.get(saved[category]);
        if (part && part.category === category && reasonsFor(part).length === 0) selected[category] = part;
      }
    } catch (_) {
      // Ignore malformed or unavailable saved selections.
    }
  }

  function renderSlots() {
    slotContainer.replaceChildren();
    for (const [category, label, hint] of slots) {
      const part = selected[category];
      const row = element('button', `selector-slot${part ? ' is-selected' : ''}`);
      row.type = 'button';
      row.addEventListener('click', () => openPicker(category));
      const media = element('span', 'selector-slot-media');
      if (part) media.append(partImage(part));
      else media.append(element('span', 'selector-slot-letter', label.charAt(0)));
      const copy = element('span', 'selector-slot-copy');
      copy.append(element('span', 'selector-slot-label', label));
      copy.append(element('strong', 'selector-slot-name', part ? part.name : 'No part selected'));
      copy.append(element('span', 'selector-slot-hint', part ? part.subtitle : hint));
      const action = element('span', 'selector-choose', part ? 'Change' : 'Choose');
      action.setAttribute('aria-hidden', 'true');
      row.append(media, copy, action);
      slotContainer.append(row);
    }
    const count = Object.keys(selected).length;
    document.getElementById('selector-progress').textContent = `${count} of ${slots.length} selected`;
    document.getElementById('selector-summary-count').textContent = `${count} / ${slots.length} parts`;
  }

  function renderSummary() {
    summaryContainer.replaceChildren();
    for (const [category, label] of slots) {
      const part = selected[category];
      const row = element('div', 'selector-summary-row');
      const media = element('span', 'selector-summary-media');
      if (part) media.append(partImage(part));
      else media.append(element('span', 'selector-summary-empty-icon', '—'));
      const copy = element('div', 'selector-summary-copy');
      copy.append(element('span', 'selector-summary-label', label));
      copy.append(element('strong', '', part ? part.name : 'Not selected'));
      row.append(media, copy);
      if (part) {
        const remove = element('button', 'selector-remove', 'Remove');
        remove.type = 'button';
        remove.setAttribute('aria-label', `Remove ${label}`);
        remove.addEventListener('click', () => {
          delete selected[category];
          save();
          render();
        });
        row.append(remove);
      }
      summaryContainer.append(row);
    }
  }

  function renderChecks() {
    checksContainer.replaceChildren();
    const title = element('h3', '', 'Compatibility checks');
    const list = element('ul', '');
    const add = (kind, message) => {
      const item = element('li', `selector-check ${kind}`, message);
      list.append(item);
    };
    const { cpu, motherboard: board, ram, gpu, storage, psu, case: pcCase, cooling: cooler } = selected;
    if (cpu && board) add('is-good', `CPU and motherboard use ${socket(cpu)}.`);
    if (board && ram) add('is-good', `Motherboard and memory use ${memoryType(ram)}.`);
    if (board && pcCase) add('is-good', 'Motherboard form factor fits the selected case.');
    if (storage && board) add('is-good', 'Motherboard has an M.2 slot for this SSD.');
    if (cooler && (cpu || board)) add('is-good', 'Cooler mounting matches the selected socket.');
    if (cooler && pcCase && cooler.specs.Height) add('is-good', 'Air cooler height fits the case limit.');
    if (psu && pcCase && numberFrom(pcCase.specs['PSU length'])) add('is-good', 'PSU depth fits the case limit.');
    if (psu && pcCase && !numberFrom(pcCase.specs['PSU length'])) add('is-pending', 'Check the case manual for the PSU depth limit.');
    if (gpu && board) add('is-good', 'The graphics card uses the motherboard PCIe graphics slot; CPU and GPU brands need not match.');
    if (cpu && board) add('is-pending', 'Check the motherboard CPU support list and BIOS version for this exact processor.');
    if (gpu && pcCase) add('is-pending', 'Check the exact graphics card length against the case limit; card dimensions vary by manufacturer.');
    if (gpu && psu) add('is-pending', 'Check GPU power plugs and the PSU wattage for the exact card version.');
    if (cooler && pcCase && cooler.specs.Radiator) add('is-pending', 'Check the case manual for a radiator mounting position and total radiator thickness.');
    if (!list.children.length) add('is-pending', 'Choose parts to see socket, memory and case checks.');
    checksContainer.append(title, list);
  }

  function render() {
    renderSlots();
    renderSummary();
    renderChecks();
  }

  function renderOptions() {
    optionsContainer.replaceChildren();
    const query = search.value.trim().toLowerCase();
    const matches = products.filter((part) => part.category === activeCategory &&
      `${part.name} ${part.subtitle} ${Object.values(part.specs).join(' ')}`.toLowerCase().includes(query));
    const compatibleCount = matches.filter((part) => reasonsFor(part).length === 0).length;
    resultCount.textContent = `${compatibleCount} compatible of ${matches.length} shown`;
    for (const part of matches) {
      const reasons = reasonsFor(part);
      const card = element('div', `selector-option${reasons.length ? ' is-incompatible' : ''}`);
      const media = element('span', 'selector-option-media');
      media.append(partImage(part));
      const copy = element('div', 'selector-option-copy');
      copy.append(element('strong', '', part.name));
      copy.append(element('span', 'selector-option-subtitle', part.subtitle));
      copy.append(element('span', 'selector-option-specs',
        Object.entries(part.specs).slice(0, 3).map(([key, value]) => `${key}: ${value}`).join(' · ')));
      if (reasons.length) copy.append(element('span', 'selector-option-reason', reasons.join(' ')));
      const button = element('button', 'selector-option-button', selected[activeCategory]?.id === part.id ? 'Selected' : 'Select');
      button.type = 'button';
      button.disabled = reasons.length > 0 || selected[activeCategory]?.id === part.id;
      button.addEventListener('click', () => {
        if (reasonsFor(part).length) return;
        selected[activeCategory] = part;
        save();
        render();
        dialog.close();
      });
      card.append(media, copy, button);
      optionsContainer.append(card);
    }
    if (!matches.length) optionsContainer.append(element('p', 'selector-no-results', 'No models match this search.'));
  }

  function openPicker(category) {
    activeCategory = category;
    dialogTitle.textContent = `Select ${slotNames[category]}`;
    dialogHelp.textContent = 'Incompatible options stay visible with an explanation. Remove a conflicting part from Your build to change platform.';
    search.value = '';
    renderOptions();
    dialog.showModal();
    search.focus();
  }

  document.getElementById('selector-dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  search.addEventListener('input', renderOptions);
  restore();
  render();
})();
