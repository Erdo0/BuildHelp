const sockets = document.querySelectorAll('.board-hotspot');
const connectorList = document.getElementById('connector-list');
const details = document.querySelectorAll('.connector-details');

function showConnector(id) {
  connectorList.hidden = Boolean(id);
  details.forEach((panel) => { panel.hidden = panel.id !== id; });
  sockets.forEach((socket) => {
    socket.setAttribute('aria-expanded', String(socket.getAttribute('aria-controls') === id));
  });
}

sockets.forEach((socket) => {
  socket.addEventListener('click', () => {
    const id = socket.getAttribute('aria-controls');
    showConnector(socket.getAttribute('aria-expanded') === 'true' ? null : id);
  });
});

connectorList.querySelectorAll('[data-connector]').forEach((button) => {
  button.addEventListener('click', () => showConnector(button.dataset.connector));
});

document.querySelectorAll('.connector-back').forEach((button) => {
  button.addEventListener('click', () => showConnector(null));
});
