import { colorways } from './colorways.js'
import { catalogProducts, categories } from './catalog-data.js'
import { initCheckout, marketplaceLinks } from './checkout.js'

const byId = id => document.getElementById(id)
const money = new Intl.NumberFormat('ru-RU')
const formatPrice = price => money.format(price) + ' ₽'
const asset = item => './assets/' + item.id + '.webp'
const storageKey = 'volna-cart-v1'
const productsById = new Map(catalogProducts.map(item => [item.id, item]))
const searchDialog = byId('search-dialog')
const productDialog = byId('product-dialog')
const cartDialog = byId('cart-dialog')
const searchInput = byId('search-input')
const catalogFilters = byId('catalog-filters')
const catalogPage = Boolean(catalogFilters)
const params = new URLSearchParams(location.search)
let query = catalogPage ? (params.get('q') ?? '').trim().slice(0, 80) : ''
const requestedCategory = params.get('category')
let category = Object.hasOwn(categories, requestedCategory) ? requestedCategory : ''
let toastTimer
let cart = restoreCart()
const colorKey = 'volna-color'
let selected = colorways[0]
try { selected = colorways.find(item => item.id === localStorage.getItem(colorKey)) ?? selected } catch {}
let studioScene

const studioStage = byId('studio-stage')
const studioCanvas = byId('studio-canvas')
const revealObserver = 'IntersectionObserver' in window
  ? new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible')
        revealObserver.unobserve(entry.target)
      }
    }
  }, { threshold: .09 })
  : null

if (revealObserver) {
  document.querySelector('.storefront').classList.add('scroll-reveal')
  document.querySelectorAll('[data-reveal]').forEach(element => revealObserver.observe(element))
}

function restoreCart() {
  try {
    const rows = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    if (!Array.isArray(rows)) return []
    return rows.filter(row => {
      const item = productsById.get(row?.id)
      return item?.sizes.includes(row.size) && Number.isInteger(row.quantity) &&
        row.quantity >= 1 && row.quantity <= 99
    })
  } catch {
    return []
  }
}

function notify(message) {
  const toast = byId('toast')
  toast.textContent = message
  toast.classList.add('visible')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 2700)
}

function normalized(text) {
  return text.toLocaleLowerCase('ru').replaceAll('ё', 'е').trim()
}

function updateCatalogUrl() {
  const url = new URL(location.href)
  if (category) url.searchParams.set('category', category)
  else url.searchParams.delete('category')
  if (query) url.searchParams.set('q', query)
  else url.searchParams.delete('q')
  history.replaceState(history.state, '', url)
}

if (catalogFilters) {
  const options = [['', 'Все носки'], ...Object.entries(categories)]
  catalogFilters.innerHTML = options.map(([id, label]) =>
    `<button type="button" data-category="${id}" aria-pressed="${id === category}">${label}</button>`
  ).join('')
  catalogFilters.addEventListener('click', event => {
    const button = event.target.closest('[data-category]')
    if (!button || category === button.dataset.category) return
    category = button.dataset.category
    updateCatalogUrl()
    catalogFilters.querySelector('[aria-pressed="true"]').setAttribute('aria-pressed', 'false')
    button.setAttribute('aria-pressed', 'true')
    renderCatalog()
  })
}

let catalogRendered = false
function renderCatalog() {
  const products = byId('products')
  if (!products) return
  products.querySelectorAll('[data-reveal]').forEach(element => revealObserver?.unobserve(element))
  const terms = normalized(query).split(/\s+/).filter(Boolean)
  const matches = (catalogPage ? catalogProducts : colorways).filter(item => {
    if (category && catalogPage && category !== item.category) return false
    const searchable = normalized([item.name, categories[item.category], item.description, item.keywords].join(' '))
    return terms.every(term => searchable.includes(term))
  })
  const labelAnimation = catalogPage && !catalogRendered
    ? ' data-intro style="--enter-delay: 450ms"'
    : ''
  products.innerHTML = matches.map((item, index) => {
    const action = catalogPage
      ? `data-product="${item.id}" aria-label="Подробнее о модели ${item.name}"`
      : `data-colorway="${item.id}" aria-pressed="${item === selected}" aria-label="Выбрать цвет ${item.name}"`
    return `
    <article class="product" data-reveal style="--item-light:${item.light};--delay:${index % 4 * 55}ms">
      <button class="product-main" type="button" ${action}>
        <span class="product-visual"><img src="${asset(item)}" width="720" height="720" alt="" loading="lazy"></span>
        <span class="product-meta"${labelAnimation}><span class="product-name">${item.name}</span><span class="product-price">${formatPrice(item.price)}</span></span>
      </button>
      <button class="product-add"${labelAnimation} type="button" data-product="${item.id}" aria-label="Выбрать размер и добавить в корзину. ${item.name}">+</button>
    </article>`
  }).join('')
  if (catalogPage) {
    catalogRendered = true
    byId('no-products').hidden = matches.length > 0
    byId('catalog-query').hidden = !query
    byId('query-text').textContent = query ? 'Поиск по запросу «' + query + '»' : ''
    byId('catalog-count').textContent = 'Показано ' + matches.length + ' из ' + catalogProducts.length
  }
  products.querySelectorAll('[data-reveal]').forEach(element => revealObserver?.observe(element))
}

function setStorefrontTint(item) {
  const storefront = byId('storefront')
  storefront.style.setProperty('--light-color', item.light)
  storefront.style.setProperty('--yarn-accent', item.accent)
}

function selectColorway(item) {
  selected = item
  try { localStorage.setItem(colorKey, item.id) } catch {}
  setStorefrontTint(item)
  const heroArt = byId('hero-product-art')
  if (heroArt) {
    heroArt.src = asset(item)
    byId('hero-color').textContent = item.name
  }
  if (studioCanvas) {
    byId('studio-still').src = asset(item)
    byId('studio-name').textContent = item.name
    byId('studio-description').textContent = item.description
    studioCanvas.setAttribute('aria-label', '3D-модель носка. Цвет ' + item.name)
  }
  studioScene?.setPalette(item)
  document.querySelectorAll('[data-colorway]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.colorway === item.id))
  })
}

const swatches = colorways.map(item => `
  <button type="button" class="swatch" data-colorway="${item.id}" aria-pressed="false"
    aria-label="${item.name}" title="${item.name}" style="--swatch:${item.swatch}"></button>
`).join('')

for (const id of ['hero-colorways', 'studio-colorways']) {
  const group = byId(id)
  if (group) group.innerHTML = swatches
}

byId('storefront').addEventListener('click', event => {
  const button = event.target.closest('[data-colorway]')
  if (button) selectColorway(colorways.find(item => item.id === button.dataset.colorway))
})

function studioUnavailable() {
  studioScene?.dispose()
  studioScene = undefined
  studioStage.dataset.mode = 'still'
  byId('studio-help').textContent = 'В этом браузере доступен статичный вид.'
}

async function openStudio() {
  try {
    const { createSockScene } = await import('./sock-scene.js')
    studioScene = createSockScene(studioCanvas, { palette: selected })
    studioStage.dataset.mode = 'interactive'
  } catch {
    studioUnavailable()
  }
}

if (studioStage) {
  if ('IntersectionObserver' in window) {
    const studioObserver = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) {
        studioObserver.disconnect()
        openStudio()
      }
    }, { rootMargin: '180px' })
    studioObserver.observe(studioStage)
  } else {
    openStudio()
  }

  studioCanvas.addEventListener('webglcontextlost', studioUnavailable)
  byId('studio-left').addEventListener('click', () => studioScene?.rotate(-.45))
  byId('studio-right').addEventListener('click', () => studioScene?.rotate(.45))
  byId('studio-buy').addEventListener('click', () => showProduct(selected))
}

function showProduct(item) {
  byId('product-detail').innerHTML = `
    <div class="product-detail-layout">
      <img src="${asset(item)}" width="619" height="619" alt="${item.name}">
      <div class="product-detail-copy">
        <h2 id="product-title">${item.name}</h2>
        <p class="detail-description">${item.description}</p>
        <p class="detail-price">${formatPrice(item.price)}</p>
        <form id="size-form">
          <div role="group" aria-label="Размер обуви">
            <p>Размер обуви</p>
            <div class="sizes">
              ${item.sizes.map((size, index) => `<label><input name="size" type="radio" value="${size}" ${index === 0 ? 'checked' : ''}><span>${size}</span></label>`).join('')}
            </div>
          </div>
          <button type="submit" class="button button-primary full">В корзину</button>
        </form>
        <div class="product-marketplaces">
          <p class="form-note">Похожие модели на маркетплейсах</p>
          ${marketplaceLinks(item)}
        </div>
      </div>
    </div>`
  byId('size-form').addEventListener('submit', event => {
    event.preventDefault()
    const size = new FormData(event.currentTarget).get('size')
    const existing = cart.find(row => row.id === item.id && row.size === size)
    if (existing?.quantity === 99) {
      productDialog.close()
      notify('В корзине уже 99 штук этого размера')
      return
    }
    if (existing) existing.quantity += 1
    else cart.push({ id: item.id, size, quantity: 1 })
    saveCart()
    productDialog.close()
    notify(item.name + ' — в корзине')
  })
  productDialog.showModal()
}

function saveCart() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(cart))
  } catch {
    // The cart remains available until this page is closed.
  }
  renderCart()
}

function cartTotals() {
  return cart.reduce((totals, row) => {
    const item = productsById.get(row.id)
    totals.quantity += row.quantity
    totals.price += item.price * row.quantity
    return totals
  }, { quantity: 0, price: 0 })
}

function renderCart() {
  const { quantity, price } = cartTotals()
  const open = byId('cart-open')
  open.setAttribute('aria-label', 'Корзина. Товаров: ' + quantity)
  byId('cart-count').textContent = quantity
  byId('cart-footer').hidden = cart.length === 0
  byId('cart-total').textContent = formatPrice(price)
  byId('cart-items').innerHTML = cart.length ? cart.map((row, index) => {
    const item = productsById.get(row.id)
    return `
      <article class="cart-row">
        <img src="${asset(item)}" alt="" width="64" height="64">
        <div><h3>${item.name}</h3><p>${row.size} · ${formatPrice(item.price * row.quantity)}</p></div>
        <div class="qty">
          <button type="button" data-line="${index}" data-delta="-1" aria-label="${row.quantity === 1 ? 'Удалить' : 'Уменьшить количество'}: ${item.name}, ${row.size}">−</button>
          <span>${row.quantity}</span>
          <button type="button" data-line="${index}" data-delta="1" aria-label="Увеличить количество: ${item.name}, ${row.size}" ${row.quantity === 99 ? 'disabled' : ''}>+</button>
        </div>
        <div class="cart-marketplaces">${marketplaceLinks(item, row.size)}</div>
      </article>`
  }).join('') : '<p class="empty">Корзина пуста.</p>'
}

function downloadText(filename, content) {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

initCheckout({
  readCart: () => cart.map(row => ({ ...row })),
  removeOrderedRows(rows) {
    const ordered = new Map(rows.map(row => [row.id + '/' + row.size, row.quantity]))
    cart = cart.map(row => ({
      ...row,
      quantity: row.quantity - (ordered.get(row.id + '/' + row.size) ?? 0)
    })).filter(row => row.quantity > 0)
    saveCart()
  },
  products: productsById,
  formatPrice,
  cartDialog
})

for (const dialog of document.querySelectorAll('dialog')) {
  const close = dialog.querySelector('[data-close]')
  close.addEventListener('click', () => dialog.close())
  dialog.addEventListener('click', event => {
    if (event.target !== dialog || close.disabled) return
    const rect = dialog.getBoundingClientRect()
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close()
  })
}

byId('products')?.addEventListener('click', event => {
  const button = event.target.closest('[data-product]')
  if (!button) return
  const item = productsById.get(button.dataset.product)
  if (item) {
    const colorway = colorways.find(color => color.id === item.id)
    if (colorway) selectColorway(colorway)
    else setStorefrontTint(item)
    showProduct(item)
  }
})

byId('search-open').addEventListener('click', () => {
  searchInput.value = query
  searchDialog.showModal()
  searchInput.focus()
})

byId('search-form').addEventListener('submit', event => {
  event.preventDefault()
  const destination = new URL('./catalog.html', location.href)
  const search = searchInput.value.trim()
  if (search) destination.searchParams.set('q', search)
  location.assign(destination.href)
})

byId('clear-search')?.addEventListener('click', () => {
  query = ''
  updateCatalogUrl()
  renderCatalog()
  catalogFilters.querySelector('[aria-pressed="true"]').focus()
})

byId('cart-open').addEventListener('click', () => cartDialog.showModal())
byId('cart-items').addEventListener('click', event => {
  const button = event.target.closest('[data-line]')
  if (!button) return
  const index = Number(button.dataset.line)
  const row = cart[index]
  const delta = Number(button.dataset.delta)
  if (!row) return
  row.quantity = Math.min(99, row.quantity + delta)
  const removed = row.quantity === 0
  if (removed) cart.splice(index, 1)
  saveCart()
  const nextIndex = Math.min(index, cart.length - 1)
  const controls = byId('cart-items').querySelectorAll('[data-line="' + nextIndex + '"]')
  const next = !removed && delta > 0 && !controls[1]?.disabled ? controls[1] : controls[0]
  const focusTarget = next ?? cartDialog.querySelector('[data-close]')
  focusTarget.focus()
})

byId('cart-download').addEventListener('click', () => {
  const lines = cart.map(row => {
    const item = productsById.get(row.id)
    return item.name + ' · ' + row.size + ' · ' + row.quantity + ' шт. · ' + formatPrice(item.price * row.quantity)
  })
  downloadText('volna-pokupki.txt', [
    'ВОЛНА — список покупок', '', ...lines, '', 'Итого: ' + formatPrice(cartTotals().price)
  ].join('\n'))
})

byId('brief-form')?.addEventListener('submit', event => {
  event.preventDefault()
  const form = new FormData(event.currentTarget)
  downloadText('volna-brief.txt', [
    'ВОЛНА — бриф на принт', '', 'Проект: ' + form.get('project'),
    'Количество пар: ' + form.get('quantity'), '', 'Идея принта', form.get('idea')
  ].join('\n'))
  notify('Бриф скачивается')
})

renderCatalog()
selectColorway(selected)
renderCart()

window.addEventListener('storage', event => {
  if (event.key !== storageKey && event.key !== null) return
  cart = restoreCart()
  renderCart()
})

window.addEventListener('pageshow', event => {
  if (!event.persisted) return
  cart = restoreCart()
  renderCart()
  try {
    const color = colorways.find(item => item.id === localStorage.getItem(colorKey))
    if (color) selectColorway(color)
  } catch {}
})
