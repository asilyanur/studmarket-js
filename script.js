const STORAGE_CART_KEY = 'studmarket_cart_items';
const STORAGE_ORDERS_KEY = 'studmarket_completed_orders';
const ORDERS_API_URL = ['https:', '', 'https://typicode.com', 'posts'].join('/');

let allProjectsList = [];
let cartItemsList = [];
let completedOrdersList = [];
let currentGeneratedProject = null;

const projectsContainer = document.getElementById('projectsContainer');
const searchInput = document.getElementById('searchInput');
const randomIdeaBtn = document.getElementById('randomIdeaBtn');
const randomIdeaBox = document.getElementById('randomIdeaBox');
const randomIdeaText = document.getElementById('randomIdeaText');
const addGeneratedIdeaBtn = document.getElementById('addGeneratedIdeaBtn');

const cartList = document.getElementById('cartList');
const cartCountBadge = document.getElementById('cartCountBadge');
const totalPriceText = document.getElementById('totalPriceText');
const orderForm = document.getElementById('orderForm');
const studentNameInput = document.getElementById('studentNameInput');
const contactInput = document.getElementById('contactInput');
const submitOrderBtn = document.getElementById('submitOrderBtn');
const orderStatusAlert = document.getElementById('orderStatusAlert');
const ordersHistoryList = document.getElementById('ordersHistoryList');

document.addEventListener('DOMContentLoaded', () => {
  restoreStateFromLocalStorage();
  renderCart();
  renderOrdersHistory();
  fetchCatalogProjects();
  bindEventListeners();
});

function bindEventListeners() {
  searchInput.addEventListener('input', handleSearchInput);
  randomIdeaBtn.addEventListener('click', handleGenerateRandomIdea);
  addGeneratedIdeaBtn.addEventListener('click', handleAddGeneratedProject);
  orderForm.addEventListener('submit', handleOrderFormSubmit);
}

function fetchCatalogProjects() {
  fetch('./projects.json')
    .then((response) => {
      if (!response.ok) {
        throw new Error('Ошибка загрузки каталога проектов');
      }
      return response.json();
    })
    .then((projectsData) => {
      allProjectsList = projectsData;
      renderProjectsCatalog(allProjectsList);
    })
    .catch((error) => {
      projectsContainer.innerHTML = `<div class="status-alert alert-danger">Не удалось загрузить проекты: ${error.message}</div>`;
    });
}

function renderProjectsCatalog(projectsToRender) {
  projectsContainer.innerHTML = '';

  if (projectsToRender.length === 0) {
    projectsContainer.innerHTML = '<p class="empty-text">По вашему запросу ничего не найдено.</p>';
    return;
  }

  projectsToRender.forEach((project) => {
    const isInCart = cartItemsList.some((item) => item.id === project.id);
    const card = document.createElement('article');
    card.className = 'project-card';

    card.innerHTML = `
      <div class="card-badges">
        <span class="badge-stack">${project.stack}</span>
        <span class="badge-diff">${project.difficulty}</span>
      </div>
      <h3 class="card-title">${project.title}</h3>
      <p class="card-desc">${project.description}</p>
      <div class="card-footer">
        <span class="card-price">${project.price} ₽</span>
        <button
          class="btn btn-sm ${isInCart ? 'btn-outline-secondary' : 'btn-primary'}"
          data-project-id="${project.id}"
          ${isInCart ? 'disabled' : ''}
        >
          ${isInCart ? '✓ В корзине' : 'Выбрать'}
        </button>
      </div>
    `;

    const selectButton = card.querySelector('button');
    selectButton.addEventListener('click', () => addProjectToCart(project));
    projectsContainer.appendChild(card);
  });
}

function handleSearchInput(event) {
  const queryText = event.target.value.trim().toLowerCase();
  const filteredProjects = allProjectsList.filter((project) => {
    const matchTitle = project.title.toLowerCase().includes(queryText);
    const matchStack = project.stack.toLowerCase().includes(queryText);
    return matchTitle || matchStack;
  });
  renderProjectsCatalog(filteredProjects);
}

function handleGenerateRandomIdea() {
  if (allProjectsList.length === 0) return;

  const randomIndex = Math.floor(Math.random() * allProjectsList.length);
  currentGeneratedProject = allProjectsList[randomIndex];

  randomIdeaText.textContent = `${currentGeneratedProject.title} (${currentGeneratedProject.stack}) — ${currentGeneratedProject.price} ₽`;
  randomIdeaBox.classList.remove('d-none');
}

function handleAddGeneratedProject() {
  if (currentGeneratedProject) {
    addProjectToCart(currentGeneratedProject);
  }
}

function addProjectToCart(project) {
  const alreadyExists = cartItemsList.some((item) => item.id === project.id);
  if (alreadyExists) return;

  cartItemsList.push(project);
  saveStateToLocalStorage();
  renderCart();
  renderProjectsCatalog(allProjectsList);
}

function removeProjectFromCart(projectId) {
  cartItemsList = cartItemsList.filter((item) => item.id !== projectId);
  saveStateToLocalStorage();
  renderCart();
  renderProjectsCatalog(allProjectsList);
}

function renderCart() {
  cartList.innerHTML = '';
  cartCountBadge.textContent = cartItemsList.length;

  if (cartItemsList.length === 0) {
    cartList.innerHTML = '<li class="empty-text">Корзина пока пуста</li>';
    totalPriceText.textContent = '0 ₽';
    submitOrderBtn.disabled = true;
    return;
  }

  let totalSum = 0;
  cartItemsList.forEach((item) => {
    totalSum += item.price;
    const listItem = document.createElement('li');
    listItem.className = 'cart-item';
    listItem.innerHTML = `
      <div>
        <div class="cart-item-title">${item.title}</div>
        <div class="cart-item-price">${item.price} ₽</div>
      </div>
      <button class="btn-remove" title="Удалить">×</button>
    `;

    listItem.querySelector('button').addEventListener('click', () => removeProjectFromCart(item.id));
    cartList.appendChild(listItem);
  });

  totalPriceText.textContent = `${totalSum} ₽`;
  submitOrderBtn.disabled = false;
}

function handleOrderFormSubmit(event) {
  event.preventDefault();
  if (cartItemsList.length === 0) return;

  const orderPayload = {
    student: studentNameInput.value.trim(),
    contact: contactInput.value.trim(),
    projects: cartItemsList.map((item) => item.title),
    totalPrice: cartItemsList.reduce((sum, item) => sum + item.price, 0),
    createdAt: new Date().toLocaleString('ru-RU')
  };

  submitOrderBtn.disabled = true;
  submitOrderBtn.textContent = 'Отправка заказа...';

  fetch(ORDERS_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=UTF-8' },
    body: JSON.stringify(orderPayload)
  })
    .then((response) => {
      if (!response.ok) {
        throw new Error('Сервер вернул ошибку при оформлении');
      }
      return response.json();
    })
    .then((serverResponse) => {
      const savedOrder = {
        orderId: serverResponse.id || Date.now(),
        ...orderPayload
      };

      completedOrdersList.unshift(savedOrder);
      cartItemsList = [];
      saveStateToLocalStorage();

      orderForm.reset();
      renderCart();
      renderOrdersHistory();
      renderProjectsCatalog(allProjectsList);

      showStatusMessage(`Заказ №${savedOrder.orderId} успешно оформлен!`, 'alert-success');
    })
    .catch((error) => {
      showStatusMessage(`Ошибка отправки: ${error.message}`, 'alert-danger');
    })
    .finally(() => {
      submitOrderBtn.textContent = 'Оформить заказ';
      submitOrderBtn.disabled = cartItemsList.length === 0;
    });
}

function showStatusMessage(message, alertClass) {
  orderStatusAlert.textContent = message;
  orderStatusAlert.className = `status-alert ${alertClass}`;
  orderStatusAlert.classList.remove('d-none');

  setTimeout(() => {
    orderStatusAlert.classList.add('d-none');
  }, 5000);
}

function renderOrdersHistory() {
  ordersHistoryList.innerHTML = '';

  if (completedOrdersList.length === 0) {
    ordersHistoryList.innerHTML = '<li class="empty-text">Заказов пока нет</li>';
    return;
  }

  completedOrdersList.forEach((order) => {
    const li = document.createElement('li');
    li.className = 'order-item';
    li.innerHTML = `
      <div class="order-item-head">Заказ №${order.orderId} (${order.totalPrice} ₽)</div>
      <div class="order-item-meta">${order.student} • ${order.createdAt}</div>
      <div>${order.projects.join(', ')}</div>
    `;
    ordersHistoryList.appendChild(li);
  });
}

function saveStateToLocalStorage() {
  localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(cartItemsList));
  localStorage.setItem(STORAGE_ORDERS_KEY, JSON.stringify(completedOrdersList));
}

function restoreStateFromLocalStorage() {
  const savedCart = localStorage.getItem(STORAGE_CART_KEY);
  const savedOrders = localStorage.getItem(STORAGE_ORDERS_KEY);

  if (savedCart) {
    cartItemsList = JSON.parse(savedCart);
  }
  if (savedOrders) {
    completedOrdersList = JSON.parse(savedOrders);
  }
}
