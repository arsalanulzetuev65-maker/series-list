/* ============================================================
   СериалТрекер — вариант 28: список сериалов
   Функция: фильтр «просмотрено / планирую», рейтинг
   Дополнительно: поиск, сортировка, жанры, статистика,
   обложки через открытый API TVMaze с кэшированием
   ============================================================ */

'use strict';

const STORAGE_KEY = 'seriesListV3';
const POSTER_CACHE_KEY = 'seriesPostersV3';
const POSTER_RETRY_HOURS = 24; // через сколько часов повторить поиск, если обложка не нашлась

const GENRE_EMOJI = {
  'драма': '🎭', 'фантастика': '🚀', 'триллер': '🔪', 'комедия': '😂',
  'фэнтези': '🐉', 'криминал': '🔫', 'детектив': '🔍', 'мистика': '👻',
  'ужасы': '🧟', 'мультсериал': '🎨', 'аниме': '🌸'
};

/* Английские названия для поиска обложек в TVMaze */
const START_SERIES = [
  { title: 'Во все тяжкие', search: 'Breaking Bad', genre: 'драма', year: 2008, status: 'watched', rating: 5 },
  { title: 'Очень странные дела', search: 'Stranger Things', genre: 'фантастика', year: 2016, status: 'watched', rating: 5 },
  { title: 'Игра в кальмара', search: 'Squid Game', genre: 'триллер', year: 2021, status: 'watched', rating: 4 },
  { title: 'Друзья', search: 'Friends', genre: 'комедия', year: 1994, status: 'watched', rating: 5 },
  { title: 'Как я встретил вашу маму', search: 'How I Met Your Mother', genre: 'комедия', year: 2005, status: 'watched', rating: 4 },
  { title: 'Теория большого взрыва', search: 'The Big Bang Theory', genre: 'комедия', year: 2007, status: 'watched', rating: 4 },
  { title: 'Игра престолов', search: 'Game of Thrones', genre: 'фэнтези', year: 2011, status: 'watched', rating: 5 },
  { title: 'Лучше звоните Солу', search: 'Better Call Saul', genre: 'криминал', year: 2015, status: 'watched', rating: 5 },
  { title: 'Тьма', search: 'Dark', genre: 'фантастика', year: 2017, status: 'watched', rating: 5 },
  { title: 'Чернобыль', search: 'Chernobyl', genre: 'драма', year: 2019, status: 'watched', rating: 5 },
  { title: 'Офис', search: 'The Office', genre: 'комедия', year: 2005, status: 'watched', rating: 4 },
  { title: 'Шерлок', search: 'Sherlock', genre: 'детектив', year: 2010, status: 'planned', rating: 0 },
  { title: 'Доктор Хаус', search: 'House', genre: 'драма', year: 2004, status: 'planned', rating: 0 },
  { title: 'Ход королевы', search: "The Queen's Gambit", genre: 'драма', year: 2020, status: 'planned', rating: 0 },
  { title: 'Ведьмак', search: 'The Witcher', genre: 'фэнтези', year: 2019, status: 'planned', rating: 0 },
  { title: 'Разделение', search: 'Severance', genre: 'фантастика', year: 2022, status: 'planned', rating: 0 },
  { title: 'Последний из нас', search: 'The Last of Us', genre: 'драма', year: 2023, status: 'planned', rating: 0 },
  { title: 'Настоящий детектив', search: 'True Detective', genre: 'криминал', year: 2014, status: 'planned', rating: 0 },
  { title: 'Острые козырьки', search: 'Peaky Blinders', genre: 'криминал', year: 2013, status: 'planned', rating: 0 },
  { title: 'Клан Сопрано', search: 'The Sopranos', genre: 'криминал', year: 1999, status: 'planned', rating: 0 },
  { title: 'Пацаны', search: 'The Boys', genre: 'фантастика', year: 2019, status: 'planned', rating: 0 },
  { title: 'Мандалорец', search: 'The Mandalorian', genre: 'фантастика', year: 2019, status: 'planned', rating: 0 },
  { title: 'Бруклин 9-9', search: 'Brooklyn Nine-Nine', genre: 'комедия', year: 2013, status: 'planned', rating: 0 },
  { title: 'Задача трёх тел', search: '3 Body Problem', genre: 'фантастика', year: 2024, status: 'planned', rating: 0 },
  { title: 'Слово пацана. Кровь на асфальте', search: 'Slovo Pazana', genre: 'драма', year: 2023, status: 'planned', rating: 0 },
  { title: 'Эпидемия', search: 'Epidemiya Toads', genre: 'фантастика', year: 2019, status: 'planned', rating: 0 },
  { title: 'Метод', search: 'Metod', genre: 'детектив', year: 2015, status: 'planned', rating: 0 },
  { title: 'Тед Лассо', search: 'Ted Lasso', genre: 'комедия', year: 2020, status: 'planned', rating: 0 },
  { title: 'Фарго', search: 'Fargo', genre: 'криминал', year: 2014, status: 'planned', rating: 0 },
  { title: 'Твин Пикс', search: 'Twin Peaks', genre: 'мистика', year: 1990, status: 'planned', rating: 0 },
  { title: 'Секретные материалы', search: 'The X-Files', genre: 'мистика', year: 1993, status: 'planned', rating: 0 },
  { title: 'Менталист', search: 'The Mentalist', genre: 'детектив', year: 2008, status: 'planned', rating: 0 },
  { title: 'Рик и Морти', search: 'Rick and Morty', genre: 'мультсериал', year: 2013, status: 'planned', rating: 0 },
  { title: 'Гравити Фолз', search: 'Gravity Falls', genre: 'мультсериал', year: 2012, status: 'planned', rating: 0 },
  { title: 'Атака титанов', search: 'Attack on Titan', genre: 'аниме', year: 2013, status: 'planned', rating: 0 },
  { title: 'Тетрадь смерти', search: 'Death Note', genre: 'аниме', year: 2006, status: 'planned', rating: 0 },
  { title: 'Клинок, рассекающий демонов', search: 'Demon Slayer', genre: 'аниме', year: 2019, status: 'planned', rating: 0 },
  { title: 'Стальной алхимик: Братство', search: 'Fullmetal Alchemist Brotherhood', genre: 'аниме', year: 2009, status: 'planned', rating: 0 },
  { title: 'Ходячие мертвецы', search: 'The Walking Dead', genre: 'ужасы', year: 2010, status: 'planned', rating: 0 },
  { title: 'Американская история ужасов', search: 'American Horror Story', genre: 'ужасы', year: 2011, status: 'planned', rating: 0 },
  { title: 'Уэнсдей', search: 'Wednesday', genre: 'мистика', year: 2022, status: 'planned', rating: 0 },
  { title: 'Локи', search: 'Loki', genre: 'фантастика', year: 2021, status: 'planned', rating: 0 },
  { title: 'ВандаВижен', search: 'WandaVision', genre: 'фантастика', year: 2021, status: 'planned', rating: 0 },
  { title: 'Викинги', search: 'Vikings', genre: 'драма', year: 2013, status: 'planned', rating: 0 },
  { title: 'Последнее королевство', search: 'The Last Kingdom', genre: 'драма', year: 2015, status: 'planned', rating: 0 },
  { title: 'Спартак', search: 'Spartacus', genre: 'драма', year: 2010, status: 'planned', rating: 0 },
  { title: 'Тюдоры', search: 'The Tudors', genre: 'драма', year: 2007, status: 'planned', rating: 0 },
  { title: 'Корона', search: 'The Crown', genre: 'драма', year: 2016, status: 'planned', rating: 0 },
  { title: 'Аббатство Даунтон', search: 'Downton Abbey', genre: 'драма', year: 2010, status: 'planned', rating: 0 },
  { title: 'Бриджертоны', search: 'Bridgerton', genre: 'драма', year: 2020, status: 'planned', rating: 0 },
  { title: 'Половое воспитание', search: 'Sex Education', genre: 'комедия', year: 2019, status: 'planned', rating: 0 },
  { title: 'Убийства в одном здании', search: 'Only Murders in the Building', genre: 'комедия', year: 2021, status: 'planned', rating: 0 },
  { title: 'Барри', search: 'Barry', genre: 'криминал', year: 2018, status: 'planned', rating: 0 },
  { title: 'Нарко', search: 'Narcos', genre: 'криминал', year: 2015, status: 'planned', rating: 0 },
  { title: 'Сорвиголова', search: 'Daredevil', genre: 'фантастика', year: 2015, status: 'planned', rating: 0 },
  { title: 'Аватар: Легенда об Аанге', search: 'Avatar The Last Airbender', genre: 'мультсериал', year: 2005, status: 'planned', rating: 0 },
  { title: 'Сотня', search: 'The 100', genre: 'фантастика', year: 2014, status: 'planned', rating: 0 },
  { title: 'Флэш', search: 'The Flash', genre: 'фантастика', year: 2014, status: 'planned', rating: 0 },
  { title: 'Стрела', search: 'Arrow', genre: 'фантастика', year: 2012, status: 'planned', rating: 0 },
  { title: 'Люцифер', search: 'Lucifer', genre: 'мистика', year: 2016, status: 'planned', rating: 0 },
  { title: 'Сверхъестественное', search: 'Supernatural', genre: 'мистика', year: 2005, status: 'planned', rating: 0 },
  { title: 'Дневники вампира', search: 'The Vampire Diaries', genre: 'мистика', year: 2009, status: 'planned', rating: 0 },
  { title: 'Анатомия страсти', search: "Grey's Anatomy", genre: 'драма', year: 2005, status: 'planned', rating: 0 },
  { title: 'Скорая помощь', search: 'ER', genre: 'драма', year: 1994, status: 'planned', rating: 0 },
  { title: 'Клиника', search: 'Scrubs', genre: 'комедия', year: 2001, status: 'planned', rating: 0 },
  { title: 'Пингвин', search: 'The Penguin', genre: 'криминал', year: 2024, status: 'planned', rating: 0 },
  { title: 'Дом дракона', search: 'House of the Dragon', genre: 'фэнтези', year: 2022, status: 'planned', rating: 0 },
  { title: 'Кости', search: 'Bones', genre: 'детектив', year: 2005, status: 'planned', rating: 0 }
];

/* ---------- Состояние ---------- */

let series = loadSeries();
let nextId = Math.max(0, ...series.map(s => s.id || 0)) + 1;
const state = { filter: 'all', genre: 'all', sort: 'added', query: '' };

function loadSeries() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* повреждённые данные — используем стартовые */ }
  return START_SERIES.map((s, i) => ({ ...s, id: i + 1 }));
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(series));
}

/* ---------- Утилиты ---------- */

function esc(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

let toastTimer = null;
function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2500);
}

/* ---------- Отрисовка ---------- */

function visibleSeries() {
  let list = series.slice();

  if (state.filter === 'watched') list = list.filter(s => s.status === 'watched');
  if (state.filter === 'planned') list = list.filter(s => s.status === 'planned');
  if (state.genre !== 'all') list = list.filter(s => s.genre === state.genre);
  if (state.query) {
    const q = state.query.toLowerCase();
    list = list.filter(s => s.title.toLowerCase().includes(q));
  }

  if (state.sort === 'title') list.sort((a, b) => a.title.localeCompare(b.title, 'ru'));
  if (state.sort === 'year') list.sort((a, b) => a.year - b.year);
  if (state.sort === 'rating') list.sort((a, b) => b.rating - a.rating);
  /* 'added' — порядок в массиве (по добавлению) */
  return list;
}

function renderStats() {
  const watched = series.filter(s => s.status === 'watched');
  const rated = watched.filter(s => s.rating > 0);
  const avg = rated.length
    ? (rated.reduce((sum, s) => sum + s.rating, 0) / rated.length).toFixed(1)
    : '—';
  document.getElementById('stat-total').textContent = series.length;
  document.getElementById('stat-watched').textContent = watched.length;
  document.getElementById('stat-planned').textContent = series.length - watched.length;
  document.getElementById('stat-rating').textContent = avg;
}

function renderGenreOptions() {
  const select = document.getElementById('genre-filter');
  const current = select.value;
  const genres = [...new Set(series.map(s => s.genre))].sort((a, b) => a.localeCompare(b, 'ru'));
  select.innerHTML = '<option value="all">Все жанры</option>' +
    genres.map(g => '<option value="' + esc(g) + '">' + esc(g) + '</option>').join('');
  select.value = genres.includes(current) ? current : 'all';
}

function starRow(item) {
  let html = '<div class="card-stars" data-id="' + item.id + '" aria-label="Оценка">';
  for (let i = 1; i <= 5; i++) {
    html += '<span class="star' + (i <= item.rating ? ' filled' : '') +
      '" data-value="' + i + '" role="button" tabindex="0">★</span>';
  }
  return html + '</div>';
}

function posterHTML(item) {
  const url = getPosterFromCache(item.search);
  const emoji = GENRE_EMOJI[item.genre] || '🎬';
  const imgTag = url
    ? '<img src="' + esc(url) + '" alt="Обложка: ' + esc(item.title) + '">'
    : '<div class="poster-fallback"><span class="poster-emoji">' + emoji + '</span><span>' +
      esc(item.title) + '</span></div>';
  return imgTag;
}

function renderCards() {
  const grid = document.getElementById('cards');
  const list = visibleSeries();
  document.getElementById('empty-note').hidden = list.length > 0;

  grid.innerHTML = list.map(item => {
    const badge = item.status === 'watched'
      ? '<span class="status-badge status-watched">Просмотрено</span>'
      : '<span class="status-badge status-planned">Планирую</span>';
    const toggleLabel = item.status === 'watched' ? 'В планы' : 'Просмотрено';
    return (
      '<article class="card" data-id="' + item.id + '">' +
      '<div class="poster">' + badge + posterHTML(item) + '</div>' +
      '<div class="card-body">' +
      '<h3 class="card-title">' + esc(item.title) + '</h3>' +
      '<p class="card-meta">' + esc(item.genre || 'жанр не указан') + ' · ' + item.year + '</p>' +
      starRow(item) +
      '<div class="card-actions">' +
      '<button class="btn btn-toggle" data-action="toggle">' + toggleLabel + '</button>' +
      '<button class="btn btn-danger" data-action="delete">Удалить</button>' +
      '</div></div></article>'
    );
  }).join('');
}

function renderAll() {
  renderStats();
  renderGenreOptions();
  renderCards();
}

/* ---------- Обложки через TVMaze ---------- */

function loadPosterCache() {
  try {
    const raw = localStorage.getItem(POSTER_CACHE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* нет кэша — загрузим заново */ }
  return {};
}

function savePosterCache(cache) {
  try {
    localStorage.setItem(POSTER_CACHE_KEY, JSON.stringify(cache));
  } catch (e) { /* переполнение хранилища — обложки просто не сохранятся */ }
}

function getPosterFromCache(search) {
  const cache = loadPosterCache();
  const entry = cache[search];
  if (!entry) return null;
  if (entry.url) return entry.url;
  /* «не найдено» кэшируем с ограничением по времени, чтобы позже повторить поиск */
  const ageHours = (Date.now() - entry.ts) / 3600000;
  return ageHours < POSTER_RETRY_HOURS ? null : null; /* null = заглушка; повтор через TTL */
}

function fetchPoster(search) {
  const url = 'https://api.tvmaze.com/search/shows?q=' + encodeURIComponent(search);
  return fetch(url)
    .then(response => {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.json();
    })
    .then(results => {
      let found = null;
      for (const item of results) {
        if (item.show && item.show.image && item.show.image.medium) {
          found = item.show.image.medium;
          break;
        }
      }
      return found;
    })
    .catch(() => null); /* без интернета просто остаёмся на заглушках */
}

/* Загружаем обложки группами по 5, чтобы не создавать длинную очередь запросов */
async function loadPosters() {
  const cache = loadPosterCache();
  const now = Date.now();
  const need = [];

  for (const item of series) {
    const entry = cache[item.search];
    const isFreshMiss = entry && !entry.url && (now - entry.ts) / 3600000 < POSTER_RETRY_HOURS;
    if (!entry || (!entry.url && !isFreshMiss)) need.push(item.search);
  }

  const unique = [...new Set(need)];
  for (let i = 0; i < unique.length; i += 5) {
    const batch = unique.slice(i, i + 5);
    const results = await Promise.all(batch.map(q => fetchPoster(q)));
    batch.forEach((q, idx) => { cache[q] = { url: results[idx], ts: now }; });
    savePosterCache(cache);
    applyPosters();
  }
}

/* Обновляем только картинки на уже отрисованных карточках — без перезагрузки */
function applyPosters() {
  document.querySelectorAll('.card').forEach(cardEl => {
    const id = Number(cardEl.dataset.id);
    const item = series.find(s => s.id === id);
    if (!item) return;
    const url = getPosterFromCache(item.search);
    if (!url) return;
    const poster = cardEl.querySelector('.poster');
    if (poster && !poster.querySelector('img')) {
      const img = document.createElement('img');
      img.src = url;
      img.alt = 'Обложка: ' + item.title;
      poster.appendChild(img);
      const fallback = poster.querySelector('.poster-fallback');
      if (fallback) fallback.remove();
    }
  });
}

/* ---------- События ---------- */

function initEvents() {
  /* Фильтры статуса */
  document.getElementById('status-filters').addEventListener('click', e => {
    const btn = e.target.closest('.chip');
    if (!btn) return;
    document.querySelectorAll('#status-filters .chip').forEach(c => c.classList.remove('active'));
    btn.classList.add('active');
    state.filter = btn.dataset.filter;
    renderCards();
  });

  /* Жанр и сортировка */
  document.getElementById('genre-filter').addEventListener('change', e => {
    state.genre = e.target.value;
    renderCards();
  });
  document.getElementById('sort-select').addEventListener('change', e => {
    state.sort = e.target.value;
    renderCards();
  });

  /* Поиск */
  document.getElementById('search').addEventListener('input', e => {
    state.query = e.target.value.trim();
    renderCards();
  });

  /* Делегирование: звёзды и кнопки на карточках */
  document.getElementById('cards').addEventListener('click', e => {
    const star = e.target.closest('.card-stars .star');
    if (star) {
      const row = star.closest('.card-stars');
      const id = Number(row.dataset.id);
      const value = Number(star.dataset.value);
      const item = series.find(s => s.id === id);
      if (!item) return;
      item.rating = item.rating === value ? 0 : value; /* повторный клик — сброс */
      if (item.rating > 0) item.status = 'watched';
      save();
      renderStats();
      renderCards();
      return;
    }
    const btn = e.target.closest('.card-actions .btn');
    if (btn) {
      const id = Number(btn.closest('.card').dataset.id);
      const item = series.find(s => s.id === id);
      if (!item) return;
      if (btn.dataset.action === 'toggle') {
        item.status = item.status === 'watched' ? 'planned' : 'watched';
        save();
        renderStats();
        renderCards();
        showToast(item.status === 'watched'
          ? '«' + item.title + '» — просмотрено!'
          : '«' + item.title + '» перенесён в планы');
      }
      if (btn.dataset.action === 'delete') {
        series = series.filter(s => s.id !== id);
        save();
        renderAll();
        showToast('«' + item.title + '» удалён');
      }
    }
  });

  /* Клавиатура для звёзд на карточках */
  document.getElementById('cards').addEventListener('keydown', e => {
    if (e.target.matches('.card-stars .star') && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      e.target.click();
    }
  });

  /* Звёзды в форме добавления */
  const formStars = document.getElementById('form-stars');
  let formRating = 0;

  formStars.addEventListener('mouseover', e => {
    const btn = e.target.closest('.star-btn');
    if (!btn) return;
    const value = Number(btn.dataset.value);
    formStars.querySelectorAll('.star-btn').forEach(b =>
      b.classList.toggle('hovered', Number(b.dataset.value) <= value));
  });
  formStars.addEventListener('mouseleave', () =>
    formStars.querySelectorAll('.star-btn').forEach(b => b.classList.remove('hovered')));
  formStars.addEventListener('click', e => {
    const btn = e.target.closest('.star-btn');
    if (!btn) return;
    const value = Number(btn.dataset.value);
    formRating = formRating === value ? 0 : value;
    formStars.querySelectorAll('.star-btn').forEach(b =>
      b.classList.toggle('active', Number(b.dataset.value) <= formRating));
  });

  /* Добавление сериала */
  document.getElementById('add-form').addEventListener('submit', e => {
    e.preventDefault();
    const titleInput = document.getElementById('input-title');
    const genreInput = document.getElementById('input-genre');
    const title = titleInput.value.trim();
    if (!title) return;
    const genre = genreInput.value.trim() || 'другое';
    series.push({
      id: nextId++,
      title: title,
      search: title, /* поиск обложки по названию, как ввёл пользователь */
      genre: genre,
      year: new Date().getFullYear(),
      status: formRating > 0 ? 'watched' : 'planned',
      rating: formRating
    });
    save();
    titleInput.value = '';
    genreInput.value = '';
    formRating = 0;
    formStars.querySelectorAll('.star-btn').forEach(b => b.classList.remove('active'));
    renderAll();
    showToast('«' + title + '» добавлен в список');
    loadPosters();
  });
}

/* ---------- Запуск ---------- */

document.addEventListener('DOMContentLoaded', () => {
  renderAll();
  initEvents();
  loadPosters(); /* обложки подтягиваются после первой отрисовки */
});
