// =============================================
// ЛАБОРАТОРНАЯ РАБОТА №3
// Интерактивность: показать/скрыть детали карточки
// =============================================

// 1. Находим ВСЕ кнопки с классом "details-btn"
const allButtons = document.querySelectorAll('.details-btn');

// 2. Для КАЖДОЙ кнопки добавляем обработчик
for (let i = 0; i < allButtons.length; i++) {
    const button = allButtons[i];

    // 3. Событие "клик"на кнопку
    button.addEventListener('click', function() {
        // Находим блок с деталями (соседний div)
        const detailsBlock = button.nextElementSibling;

        // Если блок скрыт - показываем, если виден - скрываем
        if (detailsBlock.style.display === 'none') {
            detailsBlock.style.display = 'block';
            button.textContent = 'Скрыть'; // меняем текст
        } else {
            detailsBlock.style.display = 'none';
            button.textContent = 'Подробнее';
        }
    });

    // 4. Событие "наведение мыши"на кнопку
    button.addEventListener('mouseover', function() {
        button.style.backgroundColor = '#ab47bc'; // меняем цвет
    });

    // 5. Событие "уход мыши"с кнопки
    button.addEventListener('mouseout', function() {
        button.style.backgroundColor = ''; // возвращаем цвет
    });
}

// Вывод в консоль (для проверки)
console.log('Скрипт работает!');

// =============================================
// ЛАБОРАТОРНАЯ РАБОТА №5
// Чтение данных из Firestore и вывод списка игр
// =============================================

// Картинка по умолчанию, если у игры нет imageUrl
let allGames = [];
const PLACEHOLDER_IMG = 'data:image/svg+xml;utf8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="280" height="150"><rect width="280" height="150" fill="#bdc3c7"/><text x="140" y="80" font-size="20" text-anchor="middle" fill="white" font-family="Arial">Нет картинки</text></svg>'
);

// Защита от вставки HTML из базы данных
function escapeHtml(value) {
    return String(value === undefined || value === null ? '' : value)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// Ждем загрузки страницы
document.addEventListener('DOMContentLoaded', function () {
    console.log('Страница загружена');

    // Загружаем игры только там, где есть контейнер для карточек из Firestore
    if (document.getElementById('games-container')) {
        // Ждем, пока Firebase инициализируется (window.firebaseReady = true в index.html)
        waitForFirebase();
    }
});

// Функция ожидания Firebase
function waitForFirebase() {
    if (window.firebaseReady && window.db) {
        console.log(' Firebase готов, начинаем загрузку игр');
        loadGames();
    } else {
        // Проверяем каждые 100 мс
        setTimeout(waitForFirebase, 100);
    }
}

// =============================================
// ЗАГРУЗКА ИГР ИЗ FIRESTORE
// =============================================
async function loadGames() {
    showSkeletons();
    try {
        // 1. Импортируем нужные функции
        const { collection, getDocs } = await import('https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js');

        // 2. Получаем ссылку на коллекцию "games"
        const gamesCollection = collection(window.db, 'games');
        console.log('Запрашиваем игры из коллекции "games"...');

        // 3. Получаем все документы из коллекции
        const querySnapshot = await getDocs(gamesCollection);
        console.log('Получено документов:', querySnapshot.size);

        // 4. Преобразуем документы в массив объектов
        const games = [];
        querySnapshot.forEach(function (doc) {
            // doc.id — ID документа, doc.data() — данные документа
            games.push({
                id: doc.id,
                ...doc.data()
            });
        });
        console.log('Игры:', games);

        // 5. Отрисовываем игры на странице
        allGames = games;
        updateGenreFilter();
        applyFilters();
    } catch (error) {
        console.error('Ошибка при загрузке игр:', error);
        showError();
    }
}

// =============================================
// ОТРИСОВКА КАРТОЧЕК ИГР
// =============================================
function renderGames(games) {
    // 1. Находим контейнер для карточек
    const container = document.getElementById('games-container');
    if (!container) return;

    // 2. Очищаем контейнер от старого содержимого
    container.innerHTML = '';

    // 3. Если игр нет — показываем сообщение
    if (games.length === 0) {
        container.innerHTML = '<p>Пока нет игр в базе данных</p>';
        return;
    }

    // 4. Для каждой игры создаем карточку
    games.forEach(function (game) {
        const card = document.createElement('div');
        card.className = 'game-card';
        card.setAttribute('data-id', game.id); // сохраняем ID для удаления/редактирования

        // Заполняем карточку данными из Firestore
        card.innerHTML = `
            <img src="${escapeHtml(game.imageUrl) || PLACEHOLDER_IMG}"
                 alt="${escapeHtml(game.title)}"
                 class="game-image" onerror="this.onerror=null;this.src='img/placeholder.svg'">
            <h3 class="game-title">${escapeHtml(game.title)}</h3>
            <p class="game-short">Жанр: ${escapeHtml(game.genre)}</p>
            <p class="game-rating">Рейтинг: ${escapeHtml(game.rating)}/10</p>
            <button class="details-btn" type="button">Подробнее</button>
            <div class="details" style="display:none"><p>Дата выхода: ${escapeHtml(game.releaseDate || 'Не указана')}</p></div>

            <!-- КНОПКИ УПРАВЛЕНИЯ -->
            <div class="card-actions" style="display: ${window.auth?.currentUser?.email === 'polinka@games.com' ? 'flex' : 'none'}">
                <button class="edit-btn" data-id="${escapeHtml(game.id)}">Изменить</button>
                <button class="delete-btn" data-id="${escapeHtml(game.id)}">Удалить</button>
            </div>
        `;

        // Добавляем карточку в контейнер
        container.appendChild(card);
    });

    // 5. Навешиваем обработчики на кнопки
    attachCardHandlers();

    console.log('Отрисовано карточек:', games.length);
}

// =============================================
// СООБЩЕНИЕ ОБ ОШИБКЕ
// =============================================
function showError() {
    const container = document.getElementById('games-container');
    container.innerHTML = `
        <p style="color: red;">
             Ошибка загрузки игр. Проверь консоль (F12).
        </p>
    `;
}

// =============================================
// ЛАБОРАТОРНАЯ №6: форма перенесена в admin.js (ЛР10)
// ЛАБОРАТОРНАЯ №7: Удаление и редактирование
// =============================================

// ==========================================
// ФУНКЦИЯ УДАЛЕНИЯ
// ==========================================
async function deleteGame(id) {
    console.log('Удаляем игру с ID:', id);

    // Спрашиваем подтверждение
    const confirmed = confirm('Вы уверены, что хотите удалить эту игру?');
    if (!confirmed) {
        console.log('Удаление отменено');
        return;
    }

    try {
        const { doc, deleteDoc } = await import(
            'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js'
        );

        // Удаляем документ по ID
        await deleteDoc(doc(window.db, 'games', id));

        console.log('Игра удалена!');
        alert('Игра успешно удалена!');

        // Самостоятельная работа: находим карточку по data-id и удаляем её из DOM без перезагрузки
        const cardToRemove = document.querySelector(`.game-card[data-id="${id}"]`);
        if (cardToRemove) {
            cardToRemove.style.transition = 'opacity 0.3s, transform 0.3s';
            cardToRemove.style.opacity = '0';
            cardToRemove.style.transform = 'scale(0.8)';
            setTimeout(function() {
                cardToRemove.remove();
                allGames = allGames.filter(game => game.id !== id);
                updateGenreFilter();
                applyFilters();
                console.log('Карточка удалена из DOM');
            }, 300);
        }
    } catch (error) {
        console.error('Ошибка удаления:', error);
        alert('Ошибка при удалении: ' + error.message);
    }
}

// ==========================================
// ФУНКЦИЯ ОТКРЫТИЯ МОДАЛЬНОГО ОКНА
// ==========================================
async function openEditModal(id) {
    console.log('Открываем редактирование для ID:', id);

    try {
        const { doc, getDoc } = await import(
            'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js'
        );

        // Получаем текущие данные документа
        const docSnap = await getDoc(doc(window.db, 'games', id));

        if (!docSnap.exists()) {
            alert('Игра не найдена');
            return;
        }

        const game = docSnap.data();
        console.log('Текущие данные:', game);

        // Заполняем форму текущими данными
        document.getElementById('edit-id').value = id;
        document.getElementById('edit-title').value = game.title || '';
        document.getElementById('edit-genre').value = game.genre || '';
        document.getElementById('edit-rating').value = game.rating || 0;
        document.getElementById('edit-imageUrl').value = game.imageUrl || '';
        document.getElementById('edit-releaseDate').value = game.releaseDate || '';

        // Показываем модальное окно
        document.getElementById('edit-modal').classList.add('active');
    } catch (error) {
        console.error('Ошибка:', error);
        alert('Ошибка загрузки данных: ' + error.message);
    }
}

// ==========================================
// НАВЕШИВАЕМ ОБРАБОТЧИКИ НА КНОПКИ КАРТОЧЕК
// ==========================================
function attachCardHandlers() {
    document.querySelectorAll('#games-container .details-btn').forEach(function(button) {
        button.addEventListener('click', function() {
            const details = button.nextElementSibling;
            const hidden = details.style.display === 'none';
            details.style.display = hidden ? 'block' : 'none';
            button.textContent = hidden ? 'Скрыть' : 'Подробнее';
        });
    });
    // Кнопки «Удалить»
    const deleteButtons = document.querySelectorAll('.delete-btn');
    deleteButtons.forEach(function(button) {
        button.addEventListener('click', function(event) {
            event.stopPropagation();
            const gameId = button.getAttribute('data-id');
            deleteGame(gameId);
        });
    });

    // Кнопки «Изменить»
    const editButtons = document.querySelectorAll('.edit-btn');
    editButtons.forEach(function(button) {
        button.addEventListener('click', function(event) {
            event.stopPropagation();
            const gameId = button.getAttribute('data-id');
            openEditModal(gameId);
        });
    });
}

// ==========================================
// ОБРАБОТКА ФОРМЫ РЕДАКТИРОВАНИЯ
// ==========================================
document.addEventListener('DOMContentLoaded', function() {
    const editForm = document.getElementById('edit-form');
    const modal = document.getElementById('edit-modal');
    const cancelBtn = document.getElementById('cancel-edit');

    // Отправка формы редактирования
    if (editForm) {
        editForm.addEventListener('submit', async function(event) {
            event.preventDefault();

            // Собираем данные из формы
            const id = document.getElementById('edit-id').value;
            const title = document.getElementById('edit-title').value.trim();
            const genre = document.getElementById('edit-genre').value.trim();
            const rating = parseFloat(document.getElementById('edit-rating').value);
            const imageUrl = document.getElementById('edit-imageUrl').value.trim();

            // Проверка
            if (!title || !genre || isNaN(rating)) {
                alert('Заполните все обязательные поля!');
                return;
            }

            try {
                const { doc, updateDoc } = await import(
                    'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js'
                );

                // Обновляем документ
                await updateDoc(doc(window.db, 'games', id), {
                    title: title,
                    genre: genre,
                    rating: rating,
                    imageUrl: imageUrl,
                    releaseDate: document.getElementById('edit-releaseDate').value
                });

                console.log('Игра обновлена!');
                alert('Игра успешно обновлена!');

                // Закрываем модальное окно
                modal.classList.remove('active');
                editForm.reset();

                // Обновляем список
                loadGames();
            } catch (error) {
                console.error('Ошибка обновления:', error);
                alert('Ошибка при обновлении: ' + error.message);
            }
        });
    }

    // Кнопка «Отмена»
    if (cancelBtn) {
        cancelBtn.addEventListener('click', function() {
            modal.classList.remove('active');
            editForm.reset();
        });
    }

    // Клик по фону — закрыть модальное окно
    if (modal) {
        modal.addEventListener('click', function(event) {
            if (event.target === modal) {
                modal.classList.remove('active');
                editForm.reset();
            }
        });
    }

    // Esc — закрыть модальное окно
    document.addEventListener('keydown', function(event) {
        if (event.key === 'Escape' && modal && modal.classList.contains('active')) {
            modal.classList.remove('active');
            editForm.reset();
        }
    });
});

// =============================================
// ЛАБОРАТОРНАЯ №8: Аутентификация (модальное окно)
// =============================================
document.addEventListener('DOMContentLoaded', function() {
    // ==========================================
    // ЭЛЕМЕНТЫ
    // ==========================================
    const loginBtn = document.getElementById('login-btn');
    const authModal = document.getElementById('auth-modal');
    const modalClose = document.getElementById('modal-close');

    // Авторизация подключена только на странице с модальным окном
    if (!authModal) return;

    // ==========================================
    // ОТКРЫТИЕ МОДАЛЬНОГО ОКНА
    // ==========================================
    if (loginBtn) {
        loginBtn.addEventListener('click', function() {
            authModal.classList.add('active');
            console.log('Открыто модальное окно аутентификации');
        });
    }

    // ==========================================
    // ЗАКРЫТИЕ МОДАЛЬНОГО ОКНА
    // ==========================================
    if (modalClose) {
        modalClose.addEventListener('click', function() {
            authModal.classList.remove('active');
        });
    }

    authModal.addEventListener('click', function(event) {
        if (event.target === authModal) {
            authModal.classList.remove('active');
        }
    });

    document.addEventListener('keydown', function(event) {
        if (event.key === 'Escape' && authModal.classList.contains('active')) {
            authModal.classList.remove('active');
        }
    });

    // ==========================================
    // ПЕРЕКЛЮЧЕНИЕ ВКЛАДОК
    // ==========================================
    const tabs = document.querySelectorAll('.auth-tab');
    tabs.forEach(function(tab) {
        tab.addEventListener('click', function() {
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');

            const tabName = tab.getAttribute('data-tab');
            document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
            document.getElementById(tabName + '-form').classList.add('active');
        });
    });

    // ==========================================
    // РЕГИСТРАЦИЯ
    // ==========================================
    const registerForm = document.getElementById('register-form');
    if (registerForm) {
        registerForm.addEventListener('submit', async function(event) {
            event.preventDefault();

            const name = document.getElementById('register-name').value.trim();
            const email = document.getElementById('register-email').value.trim();
            const password = document.getElementById('register-password').value;

            try {
                const { createUserWithEmailAndPassword, updateProfile } = await import(
                    'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js'
                );

                const userCredential = await createUserWithEmailAndPassword(
                    window.auth, email, password
                );

                await updateProfile(userCredential.user, {
                    displayName: name
                });

                console.log('Регистрация успешна:', userCredential.user.email);
                alert('Вы успешно зарегистрированы!');
                registerForm.reset();
                authModal.classList.remove('active');

                // Обновляем имя в навигации (displayName задан после создания пользователя)
                const nameEl = document.getElementById('user-display-name');
                if (nameEl) nameEl.textContent = name;
            } catch (error) {
                console.error('Ошибка регистрации:', error);
                handleAuthError(error);
            }
        });
    }

    // ==========================================
    // ВХОД
    // ==========================================
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', async function(event) {
            event.preventDefault();

            const email = document.getElementById('login-email').value.trim();
            const password = document.getElementById('login-password').value;

            try {
                const { signInWithEmailAndPassword } = await import(
                    'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js'
                );

                const userCredential = await signInWithEmailAndPassword(
                    window.auth, email, password
                );

                console.log('Вход выполнен:', userCredential.user.email);
                alert('Вы успешно вошли!');
                loginForm.reset();
                authModal.classList.remove('active');
            } catch (error) {
                console.error('Ошибка входа:', error);
                handleAuthError(error);
            }
        });
    }

    // ==========================================
    // ВЫХОД
    // ==========================================
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async function() {
            try {
                const { signOut } = await import(
                    'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js'
                );

                await signOut(window.auth);
                console.log('Выход выполнен');
                alert('Вы вышли из аккаунта');
            } catch (error) {
                console.error('Ошибка выхода:', error);
            }
        });
    }

    // ==========================================
    // ОТСЛЕЖИВАНИЕ СОСТОЯНИЯ
    // ==========================================
    waitForAuthForModal();
});

// ==========================================
// ОЖИДАНИЕ FIREBASE AUTH
// ==========================================
function waitForAuthForModal() {
    if (window.firebaseReady && window.auth) {
        trackAuthStateForModal();
    } else {
        setTimeout(waitForAuthForModal, 100);
    }
}

// ==========================================
// ОТСЛЕЖИВАНИЕ ВХОДА/ВЫХОДА
// ==========================================
async function trackAuthStateForModal() {
    const { onAuthStateChanged } = await import(
        'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js'
    );

    onAuthStateChanged(window.auth, function(user) {
        const loginBtn = document.getElementById('login-btn');
        const userMenu = document.getElementById('user-menu');
        
        document.querySelectorAll('.card-actions').forEach(el => el.style.display = user?.email === 'polinka@games.com' ? 'flex' : 'none');

        if (user) {
            // Пользователь вошёл
            console.log('Пользователь авторизован:', user.email);
            loginBtn.style.display = 'none';
            userMenu.style.display = 'flex';
            document.getElementById('user-display-name').textContent =
                user.displayName || user.email.split('@')[0];


        } else {
            // Пользователь вышел
            console.log('Пользователь не авторизован');
            loginBtn.style.display = 'block';
            userMenu.style.display = 'none';


        }
    });
}

// ==========================================
// ОБРАБОТКА ОШИБОК
// ==========================================
function handleAuthError(error) {
    switch (error.code) {
        case 'auth/email-already-in-use':
            alert('Этот email уже используется');
            break;
        case 'auth/invalid-email':
            alert('Неверный формат email');
            break;
        case 'auth/weak-password':
            alert('Пароль слишком простой (мин. 6 символов)');
            break;
        case 'auth/user-not-found':
            alert('Пользователь не найден');
            break;
        case 'auth/wrong-password':
            alert('Неверный пароль');
            break;
        case 'auth/invalid-credential':
            alert('Неверный email или пароль');
            break;
        default:
            alert('Ошибка: ' + error.message);
    }
}
// =============================================
// ЛАБОРАТОРНАЯ №9: Лидерборд
// =============================================

// ==========================================
// ЗАГРУЗКА ТОП-10 РЕКОРДОВ
// ==========================================

async function loadLeaderboard(gameFilter) {
    const tbody = document.getElementById('leaderboard-body');
    if (!tbody) return;
    
    tbody.innerHTML = '<tr><td colspan="4" style="text-align: center;">Загрузка...</td></tr>';
    
    try {
        const { collection, query, orderBy, limit, where, getDocs } = await import(
            'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js'
        );
        
        // Собираем запрос
        let q;
        
        if (gameFilter) {
            // С фильтром по игре
            q = query(
                collection(window.db, 'scores'),
                where('gameTitle', '==', gameFilter),
                orderBy('score', 'desc'),
                limit(10)
            );
        } else {
            // Без фильтра
            q = query(
                collection(window.db, 'scores'),
                orderBy('score', 'desc'),
                limit(10)
            );
        }
        
        const querySnapshot = await getDocs(q);
        
        const scores = [];
        querySnapshot.forEach(function(doc) {
            scores.push(doc.data());
        });
        
        console.log('Загружено рекордов:', scores.length);
        
        renderLeaderboard(scores);
        
    } catch (error) {
        console.error('Ошибка загрузки лидерборда:', error);
        
        // Если нужен индекс — показываем ссылку
        if (error.message && error.message.includes('index')) {
            tbody.innerHTML = `
                <tr><td colspan="4" style="text-align: center; color: #e74c3c;">
                     Требуется создать индекс в Firestore.<br>
                    Проверь консоль (F12) и перейди по ссылке.
                </td></tr>
            `;
        } else {
            tbody.innerHTML = `
                <tr><td colspan="4" style="text-align: center; color: #e74c3c;">
                     Ошибка загрузки: ${escapeHtml(error.message)}
                </td></tr>
            `;
        }
    }
}

// ==========================================
// ОТРИСОВКА ТАБЛИЦЫ
// ==========================================

function renderLeaderboard(scores) {
    const tbody = document.getElementById('leaderboard-body');
    
    if (scores.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align: center;">Пока нет рекордов</td></tr>';
        return;
    }
    
    // Медали для топ-3
    
    
    tbody.innerHTML = '';
    
    scores.forEach(function(score, index) {
        const tr = document.createElement('tr');
        
        const place = index + 1;
        
        tr.innerHTML = `
            <td><strong>${place}</strong></td>
            <td>${escapeHtml(score.playerName)}</td>
            <td><strong>${score.score.toLocaleString()}</strong></td>
            <td>${escapeHtml(score.gameTitle)}</td>
        `;
        
        tbody.appendChild(tr);
    });
}

// ==========================================
// ДОБАВЛЕНИЕ НОВОГО РЕКОРДА
// ==========================================

document.addEventListener('DOMContentLoaded', function() {
    
    const scoreForm = document.getElementById('score-form');
    
    if (scoreForm) {
        scoreForm.addEventListener('submit', async function(event) {
            event.preventDefault();
            
            const playerName = document.getElementById('player-name').value.trim();
            const score = parseInt(document.getElementById('player-score').value);
            const gameTitle = document.getElementById('game-title').value;
            
            if (!window.auth?.currentUser) { alert('Войдите, чтобы добавить рекорд'); return; }
            if (!playerName || isNaN(score) || score < 0 || !gameTitle) {
                alert('Заполните все поля!');
                return;
            }
            
            try {
                const { collection, addDoc } = await import(
                    'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js'
                );
                
                await addDoc(collection(window.db, 'scores'), {
                    playerName: playerName,
                    score: score,
                    gameTitle: gameTitle,
                    createdAt: new Date()
                });
                
                console.log('Рекорд добавлен!');
                alert('Рекорд успешно добавлен!');
                
                scoreForm.reset();
                
                // Обновляем таблицу
                const filter = document.getElementById('leaderboard-game-filter').value;
                loadLeaderboard(filter);
                
            } catch (error) {
                console.error('Ошибка:', error);
                alert('Ошибка: ' + error.message);
            }
        });
    }
    
    // Фильтр по игре
    const gameFilter = document.getElementById('leaderboard-game-filter');
    if (gameFilter) {
        gameFilter.addEventListener('change', function() {
            loadLeaderboard(this.value);
        });
    }
    
    // Загружаем лидерборд при старте
    if (document.getElementById('leaderboard-body')) {
        (function startLeaderboard() {
            if (window.firebaseReady) loadLeaderboard('');
            else setTimeout(startLeaderboard, 100);
        })();
    }
});


// ЛАБОРАТОРНАЯ №11: Поиск, фильтры и сортировка
// =============================================

// Применяет все фильтры к массиву allGames и перерисовывает карточки
function applyFilters() {
  const searchInput = document.getElementById("search-input");
  const genreFilter = document.getElementById("genre-filter");
  const ratingFilter = document.getElementById("rating-filter");
  const sortFilter = document.getElementById("sort-filter");
  const resultsCount = document.getElementById("results-count");

  const searchText = searchInput ? searchInput.value.trim().toLowerCase() : "";
  const genre = genreFilter ? genreFilter.value : "";
  const minRating =
    ratingFilter && ratingFilter.value !== ""
      ? parseFloat(ratingFilter.value)
      : 0;
  const sortValue = sortFilter ? sortFilter.value : "default";

  let filtered = allGames.slice();

  // 1. Поиск по названию и жанру
  if (searchText) {
    filtered = filtered.filter(function (g) {
      return (
        String(g.title || "")
          .toLowerCase()
          .includes(searchText) ||
        String(g.genre || "")
          .toLowerCase()
          .includes(searchText)
      );
    });
  }

  // 2. Фильтр по жанру
  if (genre) {
    filtered = filtered.filter(function (g) {
      return String(g.genre || "").toLowerCase() === genre.toLowerCase();
    });
  }

  // 3. Минимальный рейтинг
  if (minRating > 0) {
    filtered = filtered.filter(function (g) {
      return Number(g.rating) >= minRating;
    });
  }

  // 4. Сортировка
  if (sortValue === "rating-desc") {
    filtered.sort(function (a, b) {
      return Number(b.rating) - Number(a.rating);
    });
  } else if (sortValue === "rating-asc") {
    filtered.sort(function (a, b) {
      return Number(a.rating) - Number(b.rating);
    });
  } else if (sortValue === "title-asc") {
    filtered.sort(function (a, b) {
      return String(a.title).localeCompare(String(b.title), "ru");
    });
  } else if (sortValue === "title-desc") {
    filtered.sort(function (a, b) {
      return String(b.title).localeCompare(String(a.title), "ru");
    });
  }

  // 5. Отрисовка и счётчик
  if (resultsCount) {
    resultsCount.textContent = "Найдено игр: " + filtered.length;
  }
  if (filtered.length === 0 && allGames.length > 0) {
    const container = document.getElementById("games-container");
    if (container)
      container.innerHTML =
        '<p class="no-results">По вашему запросу ничего не найдено</p>';
    return;
  }
  renderGames(filtered);
}

document.addEventListener("DOMContentLoaded", function () {
  const searchInput = document.getElementById("search-input");
  const genreFilter = document.getElementById("genre-filter");
  const ratingFilter = document.getElementById("rating-filter");
  const sortFilter = document.getElementById("sort-filter");
  const resetBtn = document.getElementById("reset-filters");

  // Live-поиск при вводе текста
  if (searchInput) searchInput.addEventListener("input", applyFilters);
  if (genreFilter) genreFilter.addEventListener("change", applyFilters);
  if (ratingFilter) ratingFilter.addEventListener("input", applyFilters);
  if (sortFilter) sortFilter.addEventListener("change", applyFilters);

  // Сброс фильтров
  if (resetBtn) {
    resetBtn.addEventListener("click", function () {
      if (searchInput) searchInput.value = "";
      if (genreFilter) genreFilter.value = "";
      if (ratingFilter) ratingFilter.value = "";
      if (sortFilter) sortFilter.value = "default";
      applyFilters();
    });
  }
});

// =============================================
// ЛАБОРАТОРНАЯ №12: Бургер-меню и skeleton screens
// =============================================

// Закрываем бургер-меню при клике на пункт меню
document.addEventListener("DOMContentLoaded", function () {
  const burgerToggle = document.getElementById("burger-toggle");
  const navItems = document.querySelectorAll(".main-nav a, .main-nav button");

  if (burgerToggle) {
    navItems.forEach(function (item) {
      item.addEventListener("click", function () {
        burgerToggle.checked = false;
      });
    });
  }
});

// Skeleton screens — заглушки, пока загружаются данные
function showSkeletons(count = 3) {
  const container = document.getElementById("games-container");
  if (!container) return;

  container.innerHTML = "";
  for (let i = 0; i < count; i++) {
    const skeleton = document.createElement("div");
    skeleton.className = "skeleton-card";
    skeleton.innerHTML = `
      <div class="skeleton skeleton-image"></div>
      <div class="skeleton skeleton-title"></div>
      <div class="skeleton skeleton-text"></div>
      <div class="skeleton skeleton-text"></div>
    `;
    container.appendChild(skeleton);
  }
}

// Жанры из текущей коллекции Firestore
function updateGenreFilter() {
    const select = document.getElementById('genre-filter');
    if (!select) return;
    const previous = select.value;
    select.replaceChildren(new Option('Все жанры', ''));
    [...new Set(allGames.map(game => game.genre).filter(Boolean))].sort().forEach(genre => select.add(new Option(genre, genre)));
    if ([...select.options].some(option => option.value === previous)) select.value = previous;
}

// Сообщение, если Firebase не загрузился (например, нет интернета).
setTimeout(function() {
    if (window.firebaseReady) return;
    const container = document.getElementById('games-container');
    if (container) container.innerHTML = '<p>Не удалось подключиться к Firebase. Проверьте интернет и обновите страницу.</p>';
    const leaderboard = document.getElementById('leaderboard-body');
    if (leaderboard) leaderboard.innerHTML = '<tr><td colspan="4">Не удалось подключиться к Firebase.</td></tr>';
    const denied = document.getElementById('access-denied');
    if (denied) { denied.style.display = 'block'; denied.querySelector('p').textContent = 'Не удалось подключиться к Firebase. Проверьте интернет.'; }
}, 15000);
