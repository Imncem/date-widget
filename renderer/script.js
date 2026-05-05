const dayElement = document.getElementById('day');
const dateElement = document.getElementById('date');
const timeElement = document.getElementById('time');

const dayFormatter = new Intl.DateTimeFormat(undefined, {
  weekday: 'long'
});

const monthFormatter = new Intl.DateTimeFormat(undefined, {
  month: 'long'
});

const timeFormatter = new Intl.DateTimeFormat(undefined, {
  hour: 'numeric',
  minute: '2-digit',
  second: '2-digit',
  hour12: true
});

function renderClock() {
  const now = new Date();

  dayElement.textContent = dayFormatter.format(now).toUpperCase();
  dateElement.textContent =
    `${String(now.getDate()).padStart(2, '0')} ` +
    `${monthFormatter.format(now)} ${now.getFullYear()}`.toUpperCase();
  timeElement.textContent = timeFormatter.format(now).toUpperCase();
}

renderClock();
setInterval(renderClock, 1000);
