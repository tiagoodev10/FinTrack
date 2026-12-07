const stores = [
  { name: "Assaí Atacadista", shortName: "Assaí", logo: "A", logoBg: "#f5b828", logoInk: "#1b2b1d", color: "#188c57", delivery: "Retirada hoje", rating: "4,8", stock: "Em estoque" },
  { name: "Carrefour", shortName: "Carrefour", logo: "C", logoBg: "#075fb7", logoInk: "#fff", color: "#2474c7", delivery: "Entrega amanhã", rating: "4,7", stock: "Em estoque" },
  { name: "Atacadão", shortName: "Atacadão", logo: "AT", logoBg: "#e07043", logoInk: "#fff", color: "#e07043", delivery: "Retirada hoje", rating: "4,6", stock: "Em estoque" },
  { name: "Pão de Açúcar", shortName: "Pão de Açúcar", logo: "P", logoBg: "#74429b", logoInk: "#fff", color: "#728d42", delivery: "Entrega em 2 dias", rating: "4,8", stock: "Em estoque" }
];

const productProfiles = [
  { match: ["leite"], name: "Leite integral", icon: "🥛", prices: [5.79, 6.29, 6.49, 6.89] },
  { match: ["arroz"], name: "Arroz", icon: "🍚", prices: [27.9, 29.49, 30.9, 32.5] },
  { match: ["café", "cafe"], name: "Café", icon: "☕", prices: [21.49, 23.9, 24.5, 26.9] },
  { match: ["azeite"], name: "Azeite", icon: "🫒", prices: [32.9, 35.49, 36.9, 39.9] },
  { match: ["óleo", "oleo"], name: "Óleo", icon: "🫗", prices: [7.49, 7.99, 8.29, 8.79] },
  { match: ["banana"], name: "Banana", icon: "🍌", prices: [4.99, 5.49, 5.79, 6.29] },
  { match: ["feijão", "feijao"], name: "Feijão", icon: "🫘", prices: [7.9, 8.49, 8.99, 9.49] },
  { match: ["açúcar", "acucar"], name: "Açúcar", icon: "🍚", prices: [4.29, 4.69, 4.99, 5.29] }
];

const form = document.querySelector("#search-form");
const input = document.querySelector("#product-search");
const errorMessage = document.querySelector("#search-error");
const resultsSection = document.querySelector("#comparacao");
const resultsTitle = document.querySelector("#searched-product");
const productName = document.querySelector("#best-product-name");
const productIcon = document.querySelector("#best-visual");
const bestStoreName = document.querySelector("#best-store-name");
const bestPriceValue = document.querySelector("#best-price-value");
const bestSaving = document.querySelector("#best-saving");
const bestStoreLogo = document.querySelector("#best-store-logo");
const previewProductName = document.querySelector("#preview-product-name");
const previewProductIcon = document.querySelector("#preview-product-icon");
const previewPriceValue = document.querySelector("#preview-price-value");
const previewDiscount = document.querySelector("#preview-discount");
const previewStoreName = document.querySelector("#preview-store-name");
const previewStoreMark = document.querySelector("#preview-store-mark");
const previewChart = document.querySelector("#preview-chart");
const storeCount = document.querySelector("#store-count");
const offerGrid = document.querySelector("#offer-grid");
const toast = document.querySelector("#toast");
const themeToggle = document.querySelector("#theme-toggle");
const themeToggleLabel = document.querySelector("#theme-toggle-label");
const themeColorMeta = document.querySelector('meta[name="theme-color"]');
let toastTimer;

function applyTheme(theme, persist = false) {
  const activeTheme = theme === "light" ? "light" : "dark";
  const targetTheme = activeTheme === "dark" ? "light" : "dark";

  document.documentElement.dataset.theme = activeTheme;
  themeToggle.dataset.themeTarget = targetTheme;
  themeToggleLabel.textContent = `Tema ${targetTheme === "light" ? "claro" : "escuro"}`;
  themeToggle.setAttribute("aria-label", `Ativar tema ${targetTheme === "light" ? "claro" : "escuro"}`);
  themeToggle.title = `Ativar tema ${targetTheme === "light" ? "claro" : "escuro"}`;
  themeColorMeta.content = activeTheme === "dark" ? "#101712" : "#f6f8f5";

  if (persist) localStorage.setItem("fintrack-theme", activeTheme);
}

applyTheme(localStorage.getItem("fintrack-theme") || "dark");

themeToggle.addEventListener("click", () => {
  const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(nextTheme, true);
});

const formatPrice = (price) => new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL"
}).format(price);

function getProduct(query) {
  const normalizedQuery = query.trim().toLocaleLowerCase("pt-BR");
  const profile = productProfiles.find((item) =>
    item.match.some((word) => normalizedQuery.includes(word))
  );

  if (profile) return profile;

  return {
    name: query.trim(),
    icon: "🛍️",
    prices: [8.29, 9.19, 9.79, 10.49]
  };
}

function createOfferCard(store, price, index, product) {
  const card = document.createElement("article");
  card.className = `offer-card${index === 0 ? " is-best" : ""}`;
  card.style.setProperty("--store-color", store.color);

  const visual = document.createElement("div");
  visual.className = "product-visual";
  visual.setAttribute("aria-hidden", "true");
  visual.textContent = product.icon;

  const details = document.createElement("div");
  details.className = "offer-details";

  const storeIdentity = document.createElement("div");
  storeIdentity.className = "store-identity";

  const storeLogo = document.createElement("span");
  storeLogo.className = "store-logo";
  storeLogo.setAttribute("aria-hidden", "true");
  storeLogo.textContent = store.logo;
  storeLogo.style.setProperty("--logo-bg", store.logoBg);
  storeLogo.style.setProperty("--logo-ink", store.logoInk);

  const storeName = document.createElement("strong");
  storeName.className = "offer-store";
  storeName.textContent = store.name;
  storeIdentity.append(storeLogo, storeName);

  const name = document.createElement("span");
  name.className = "offer-product-name";
  name.textContent = product.name;

  const meta = document.createElement("div");
  meta.className = "offer-meta";
  meta.innerHTML = `<span>★ ${store.rating}</span><span>${store.delivery}</span><span class="offer-stock">${store.stock}</span>`;
  details.append(storeIdentity, name, meta);

  const priceBlock = document.createElement("div");
  priceBlock.className = "offer-price";
  const priceValue = document.createElement("strong");
  priceValue.textContent = formatPrice(price);
  const previousPrice = document.createElement("del");
  previousPrice.textContent = formatPrice(price * 1.08);
  priceBlock.append(priceValue, previousPrice);

  const button = document.createElement("button");
  button.type = "button";
  button.className = "offer-button";
  button.dataset.offerAction = "";
  button.innerHTML = 'Ver oferta <span aria-hidden="true">↗</span>';

  card.append(visual, details, priceBlock, button);
  return card;
}

function renderResults(query) {
  const product = getProduct(query);
  const offers = stores
    .map((store, index) => ({ store, price: product.prices[index] }))
    .sort((a, b) => a.price - b.price);
  const cheapest = offers[0];
  const saving = Math.round(((offers[offers.length - 1].price - cheapest.price) / offers[offers.length - 1].price) * 100);
  const cheapestPrice = cheapest.price;
  const highestPrice = offers[offers.length - 1].price;

  resultsTitle.textContent = product.name;
  productName.textContent = product.name;
  productIcon.textContent = product.icon;
  bestStoreName.textContent = cheapest.store.name;
  bestPriceValue.textContent = formatPrice(cheapest.price);
  bestSaving.textContent = `Você economiza até ${saving}%`;
  bestStoreLogo.textContent = cheapest.store.logo;
  bestStoreLogo.style.setProperty("--logo-bg", cheapest.store.logoBg);
  bestStoreLogo.style.setProperty("--logo-ink", cheapest.store.logoInk);
  previewProductName.textContent = product.name;
  previewProductIcon.textContent = product.icon;
  previewPriceValue.textContent = formatPrice(cheapest.price);
  previewDiscount.textContent = `-${saving}%`;
  previewStoreName.textContent = cheapest.store.name;
  previewStoreMark.textContent = cheapest.store.logo;
  previewStoreMark.style.setProperty("--logo-bg", cheapest.store.logoBg);
  previewStoreMark.style.setProperty("--logo-ink", cheapest.store.logoInk);
  previewChart.setAttribute(
    "aria-label",
    `Comparativo ilustrativo de ${product.name}: preços entre ${formatPrice(cheapestPrice)} e ${formatPrice(highestPrice)}`
  );
  [...previewChart.querySelectorAll(".preview-bar")].forEach((bar, index) => {
    const offer = offers[index];
    const isLowest = offer.price === cheapestPrice;
    const isHighest = offer.price === highestPrice;
    const priceRange = highestPrice - cheapestPrice;
    const ratio = priceRange === 0 ? 1 : (offer.price - cheapestPrice) / priceRange;
    const marker = isLowest && isHighest ? "menor e maior preço" : isLowest ? "menor preço" : isHighest ? "maior preço" : "";

    bar.classList.toggle("is-lowest", isLowest);
    bar.classList.toggle("is-highest", isHighest);
    bar.setAttribute(
      "aria-label",
      `${offer.store.name}: ${formatPrice(offer.price)}${marker ? `, ${marker}` : ""}`
    );
    bar.title = `${offer.store.name}: ${formatPrice(offer.price)}${marker ? ` — ${marker}` : ""}`;
    bar.querySelector(".preview-tooltip").textContent =
      `${offer.store.name}: ${formatPrice(offer.price)}${marker ? ` · ${marker}` : ""}`;
    bar.querySelector(".preview-bar-label").textContent = offer.store.shortName;
    bar.querySelector(".preview-bar-fill").style.setProperty("--bar-height", `${38 + ratio * 54}%`);
  });
  storeCount.textContent = `${offers.length} lojas comparadas`;
  offerGrid.replaceChildren(...offers.map((offer, index) =>
    createOfferCard(offer.store, offer.price, index, product)
  ));
  errorMessage.hidden = true;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 3200);
}

function search(query) {
  const cleanQuery = query.trim();
  if (!cleanQuery) {
    errorMessage.hidden = false;
    input.focus();
    return;
  }

  input.value = cleanQuery;
  renderResults(cleanQuery);

  if (window.matchMedia("(max-width: 680px)").matches) {
    resultsSection.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  search(input.value);
});

document.querySelectorAll(".suggestion-chip").forEach((chip) => {
  chip.addEventListener("click", () => search(chip.dataset.query));
});

document.addEventListener("click", (event) => {
  if (event.target.closest("[data-offer-action]")) {
    showToast("Os links das lojas serão conectados na próxima etapa.");
  }
});

renderResults(input.value);