const similarModels = {
  chalk: 'белые носки в рубчик',
  'track-wine': 'белые спортивные носки с бордовыми полосками',
  'track-navy': 'белые спортивные носки с синими полосками',
  espresso: 'темно-коричневые носки классические',
  'liner-coal': 'черные следки',
  'liner-ivory': 'молочные следки',
  'pace-white': 'белые короткие носки для бега',
  'pace-coal': 'темные короткие носки для бега',
  'trail-oat': 'бежевые теплые носки для треккинга',
  'trail-olive': 'оливковые теплые носки для треккинга',
  'home-knit': 'теплые вязаные носки с косами',
  'navy-dot': 'темно-синие носки в горошек',
  moss: 'оливковые носки в рубчик',
  graphite: 'графитовые носки в рубчик',
  slate: 'сине-серые носки в рубчик',
  burgundy: 'бордовые носки в рубчик',
  checker: 'цветные носки в клетку',
  cosmos: 'носки с принтом космос',
  daisy: 'носки с ромашками',
  set: 'подарочный набор цветных носков'
}

export function marketplaceLinks(item, size = '') {
  const search = encodeURIComponent([similarModels[item.id] ?? 'носки', size].filter(Boolean).join(' '))
  return `
    <div class="marketplaces" role="group" aria-label="Поиск похожих моделей">
      <a class="button market-link" href="https://www.wildberries.ru/catalog/0/search.aspx?search=${search}" target="_blank" rel="noopener noreferrer" aria-label="Найти похожие модели на Wildberries, новая вкладка">Найти на Wildberries <span aria-hidden="true">↗</span></a>
      <a class="button market-link" href="https://www.ozon.ru/search/?text=${search}" target="_blank" rel="noopener noreferrer" aria-label="Найти похожие модели на Ozon, новая вкладка">Найти на Ozon <span aria-hidden="true">↗</span></a>
    </div>`
}

export function initCheckout({ readCart, removeOrderedRows, products, formatPrice, cartDialog }) {
  const dialog = document.createElement('dialog')
  dialog.className = 'modal checkout-modal'
  dialog.setAttribute('aria-labelledby', 'checkout-title')
  dialog.innerHTML = `
    <button type="button" class="close" data-close aria-label="Закрыть оформление">×</button>
    <div id="checkout-details">
      <h2 id="checkout-title" tabindex="-1">Заказ на сайте</h2>
      <ul id="checkout-items" class="checkout-items"></ul>
      <div class="cart-total"><span>Товары</span><strong id="checkout-total"></strong></div>
      <p class="form-note checkout-note">Владелец получает состав заявки и контакты. Наличие, оплату и доставку нужно согласовать отдельно.</p>
      <form id="checkout-form">
        <label for="order-name">Имя</label>
        <input id="order-name" name="name" autocomplete="given-name" required maxlength="80">
        <label for="order-email">Электронная почта</label>
        <input id="order-email" name="email" type="email" autocomplete="email" required maxlength="160">
        <label for="order-city">Город</label>
        <input id="order-city" name="city" autocomplete="address-level2" required maxlength="80">
        <p class="form-note" id="checkout-error" role="alert" hidden></p>
        <button class="button button-primary full" type="submit">Отправить заявку</button>
        <button class="button full" type="button" id="checkout-back">Вернуться в корзину</button>
      </form>
    </div>
    <div id="checkout-confirmation" hidden>
      <h2 id="checkout-confirmation-title" tabindex="-1">Заявка сохранена</h2>
      <p>Номер заявки</p>
      <p><code id="order-number"></code></p>
      <button class="button button-primary full" type="button" id="checkout-done">Готово</button>
    </div>`
  document.getElementById('storefront').append(dialog)
  const field = id => dialog.querySelector('#' + id)
  const form = field('checkout-form')
  const close = dialog.querySelector('[data-close]')
  const back = field('checkout-back')
  const submit = form.querySelector('[type=submit]')
  const error = field('checkout-error')
  const confirmation = field('checkout-confirmation')
  const details = field('checkout-details')
  let previousAttempt
  let sending = false
  let checkoutRows = []

  document.getElementById('checkout-open').addEventListener('click', () => {
    checkoutRows = readCart()
    if (!checkoutRows.length) return
    let total = 0
    const lines = checkoutRows.map(row => {
      const item = products.get(row.id)
      const subtotal = item.price * row.quantity
      total += subtotal
      return `<li><span>${item.name} · ${row.size} × ${row.quantity}</span><strong>${formatPrice(subtotal)}</strong></li>`
    })
    field('checkout-items').innerHTML = lines.join('')
    field('checkout-total').textContent = formatPrice(total)
    dialog.setAttribute('aria-labelledby', 'checkout-title')
    details.hidden = false
    confirmation.hidden = true
    error.hidden = true
    cartDialog.close()
    dialog.showModal()
    field('checkout-title').focus()
  })

  back.addEventListener('click', () => {
    dialog.close()
    cartDialog.showModal()
    document.getElementById('checkout-open').focus()
  })
  field('checkout-done').addEventListener('click', () => dialog.close())
  dialog.addEventListener('cancel', event => {
    if (sending) event.preventDefault()
  })

  form.addEventListener('submit', async event => {
    event.preventDefault()
    if (sending) return
    const rows = checkoutRows
    const data = Object.fromEntries(Array.from(new FormData(form), ([key, value]) => [key, value.trim()]))
    for (const key of Object.keys(data)) {
      if (!data[key]) {
        error.textContent = 'Заполните имя, почту и город.'
        error.hidden = false
        form.elements.namedItem(key).focus()
        return
      }
    }
    const body = JSON.stringify({ ...data, rows })
    if (previousAttempt?.body !== body) previousAttempt = { body, id: crypto.randomUUID() }
    sending = true
    error.hidden = true
    form.setAttribute('aria-busy', 'true')
    close.disabled = back.disabled = submit.disabled = true
    Array.from(form.querySelectorAll('input')).forEach(input => { input.readOnly = true })
    submit.textContent = 'Отправляем…'
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, rows, id: previousAttempt.id }),
        signal: AbortSignal.timeout(12000)
      })
      if (response.status === 409) previousAttempt = undefined
      if (!response.ok) {
        error.textContent = response.status === 400
          ? 'Проверьте данные и состав корзины.'
          : 'Не удалось сохранить заявку. Попробуйте ещё раз.'
        error.hidden = false
        return
      }
      const receipt = await response.json()
      if (receipt.id !== previousAttempt.id) throw new Error('Неверный номер заявки')
      removeOrderedRows(rows)
      form.reset()
      previousAttempt = undefined
      field('order-number').textContent = receipt.id
      dialog.setAttribute('aria-labelledby', 'checkout-confirmation-title')
      details.hidden = true
      confirmation.hidden = false
      field('checkout-confirmation-title').focus()
    } catch {
      error.textContent = 'Ответ от сайта не получен. Проверьте соединение и повторите отправку.'
      error.hidden = false
    } finally {
      sending = false
      form.removeAttribute('aria-busy')
      close.disabled = back.disabled = submit.disabled = false
      Array.from(form.querySelectorAll('input')).forEach(input => { input.readOnly = false })
      submit.textContent = 'Отправить заявку'
    }
  })
}
