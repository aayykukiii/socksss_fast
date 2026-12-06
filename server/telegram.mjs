function telegramOrderMessage(order) {
  const total = new Intl.NumberFormat('ru-RU').format(order.subtotal)
  const lines = [
    'ВОЛНА · Новая заявка',
    'Номер: ' + order.id,
    'Имя: ' + order.name,
    'Почта: ' + order.email,
    'Город: ' + order.city,
    'Сумма: ' + total + ' ₽',
    '',
    ...order.items.map(item => item.name + ' · ' + item.size + ' × ' + item.quantity)
  ]
  const message = lines.join('\n')
  if (message.length <= 4096) return message
  return message.slice(0, 3900) + '\n… Полный состав сохранён в заявке.'
}

async function notifyTelegram(order, env) {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return
  let status = 'failed'
  try {
    const response = await fetch('https://api.telegram.org/bot' + env.TELEGRAM_BOT_TOKEN + '/sendMessage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: env.TELEGRAM_CHAT_ID,
        text: telegramOrderMessage(order),
        link_preview_options: { is_disabled: true },
        protect_content: true
      }),
      signal: AbortSignal.timeout(6000)
    })
    if (response.ok && (await response.json()).ok) status = 'sent'
  } catch {
    // The saved order remains available if Telegram is unreachable.
  }
  await env.DB.prepare('UPDATE orders SET telegram_status = ? WHERE id = ?').bind(status, order.id).run()
}
