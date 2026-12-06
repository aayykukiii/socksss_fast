function json(data, status) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } })
}

function validateOrder(body) {
  if (!body || !Array.isArray(body.rows) || body.rows.length < 1 || body.rows.length > 60) return
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const email = typeof body.email === 'string' ? body.email.trim() : ''
  const city = typeof body.city === 'string' ? body.city.trim() : ''
  if (!name || name.length > 80 || !city || city.length > 80 ||
      email.length > 160 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return
  if (typeof body.id !== 'string' ||
      !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(body.id)) return
  const items = []
  const variants = new Set()
  let subtotal = 0
  for (const row of body.rows) {
    const product = products.get(row?.id)
    if (!product?.sizes.includes(row.size) || !Number.isInteger(row.quantity) ||
        row.quantity < 1 || row.quantity > 99) return
    const variant = product.id + '/' + row.size
    if (variants.has(variant)) return
    variants.add(variant)
    items.push({
      id: product.id, name: product.name, size: row.size,
      quantity: row.quantity, price: product.price
    })
    subtotal += row.quantity * product.price
  }
  return { id: body.id, name, email, city, items, subtotal }
}

async function placeOrder(request, env, context) {
  if (request.method !== 'POST') {
    return new Response(null, { status: 405, headers: { Allow: 'POST' } })
  }
  const contentType = request.headers.get('content-type')?.split(';')[0].trim()
  if (contentType !== 'application/json' || request.headers.get('sec-fetch-site') === 'cross-site') {
    return json({ error: 'invalid' }, 400)
  }
  let order
  try {
    const payload = await request.text()
    if (payload.length <= 16000) order = validateOrder(JSON.parse(payload))
  } catch {
    return json({ error: 'invalid' }, 400)
  }
  if (!order) return json({ error: 'invalid' }, 400)
  const items = JSON.stringify(order.items)
  const db = env.DB
  let created
  try {
    const result = await db.prepare(
      'INSERT INTO orders (id, customer_name, email, city, items_json, subtotal_rub) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING'
    ).bind(order.id, order.name, order.email, order.city, items, order.subtotal).run()
    created = result.meta.changes > 0
    if (!created) {
      const match = await db.prepare(
        'SELECT 1 AS found FROM orders WHERE id = ? AND customer_name = ? AND email = ? AND city = ? AND items_json = ? AND subtotal_rub = ?'
      ).bind(order.id, order.name, order.email, order.city, items, order.subtotal).first()
      if (!match) return json({ error: 'conflict' }, 409)
    }
  } catch {
    return json({ error: 'unavailable' }, 503)
  }
  if (created) {
    const notification = notifyTelegram(order, env).catch(() => {
      console.error('Could not update Telegram status for order', order.id)
    })
    if (context) context.waitUntil(notification)
    else await notification
  }
  return json({ id: order.id }, 201)
}

export default {
  fetch(request, env, context) {
    const path = new URL(request.url).pathname
    if (path === '/api/orders') return placeOrder(request, env, context)
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405 })
    const asset = files.get(path === '/' ? '/index.html' : path) ?? files.get(path + '.html')
    if (!asset) return new Response('Страница не найдена', { status: 404 })
    const [type, content] = asset
    return new Response(request.method === 'HEAD' ? null : Uint8Array.from(atob(content), char => char.charCodeAt(0)), {
      headers: {
        'Content-Type': type,
        'Cache-Control': path.startsWith('/assets/') || path.startsWith('/vendor/') ? 'private, max-age=300' : 'no-cache'
      }
    })
  }
}
