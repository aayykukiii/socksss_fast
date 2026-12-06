import { colorways } from './colorways.js'

export const categories = {
  basic: 'Базовые',
  sport: 'Спортивные',
  short: 'Следки',
  warm: 'Тёплые',
  prints: 'С принтом',
  sets: 'Наборы'
}

const sizes = colorways[0].sizes

const newProducts = [
  {
    id: 'chalk', name: 'Мел', category: 'basic', price: 590, sizes,
    description: 'Белые носки средней высоты в спортивный рубчик.',
    keywords: 'белый однотонные повседневные высокие', light: '#aca795', accent: '#d8d3c5'
  },
  {
    id: 'track-wine', name: 'Трек · Бордо', category: 'sport', price: 690, sizes,
    description: 'Молочная основа в рубчик и две бордовые полосы на манжете.',
    keywords: 'полосатые белый красный винный ретро теннисные', light: '#9f5863', accent: '#e0b4b9'
  },
  {
    id: 'track-navy', name: 'Трек · Синий', category: 'sport', price: 690, sizes,
    description: 'Белые спортивные носки с двумя тёмно-синими полосами на манжете.',
    keywords: 'полосатые белый синий ретро теннисные', light: '#626e90', accent: '#bcc7e1'
  },
  {
    id: 'espresso', name: 'Эспрессо', category: 'basic', price: 650, sizes,
    description: 'Тёмно-коричневые носки в мелкий рубчик под классическую обувь.',
    keywords: 'коричневые темные шоколад костюм офис классика', light: '#7c5f50', accent: '#d0b5a4'
  },
  {
    id: 'liner-coal', name: 'Следки · Уголь', category: 'short', price: 390, sizes,
    description: 'Угольные следки с глубоким вырезом под лоферы и кеды.',
    keywords: 'черные графит невидимки подследники низкие лето', light: '#696a6d', accent: '#c9cbce'
  },
  {
    id: 'liner-ivory', name: 'Следки · Айвори', category: 'short', price: 390, sizes,
    description: 'Молочные следки с глубоким вырезом и мягким краем.',
    keywords: 'бежевые кремовые белые невидимки подследники низкие лето', light: '#a49376', accent: '#ddd0b7'
  },
  {
    id: 'pace-white', name: 'Темп · Белый', category: 'sport', price: 690, sizes,
    description: 'Короткие беговые носки с контрастными пяткой и мыском.',
    keywords: 'бег спортивные белые короткие фитнес кроссовки', light: '#848a89', accent: '#c9d4d2'
  },
  {
    id: 'pace-coal', name: 'Темп · Уголь', category: 'sport', price: 690, sizes,
    description: 'Короткие угольные носки для бега с синими деталями.',
    keywords: 'бег спортивные серые черные синий короткие фитнес кроссовки', light: '#617a96', accent: '#b1c5dd'
  },
  {
    id: 'trail-oat', name: 'Тропа · Овёс', category: 'warm', price: 890, sizes,
    description: 'Плотная меланжевая вязка, контрастные пятка и мысок. Модель для прогулок.',
    keywords: 'треккинг шерсть меланж бежевый туризм поход зима', light: '#93785e', accent: '#dcc4a9'
  },
  {
    id: 'trail-olive', name: 'Тропа · Хвоя', category: 'warm', price: 890, sizes,
    description: 'Плотные носки оливкового оттенка с тёмной пяткой и мыском.',
    keywords: 'треккинг шерсть меланж оливковый зеленые хаки туризм поход зима', light: '#788157', accent: '#c7d0a9'
  },
  {
    id: 'home-knit', name: 'Косы', category: 'warm', price: 790, sizes,
    description: 'Домашние носки с объёмным вязаным узором.',
    keywords: 'шерсть бежевый тауп вязаные уют домашние зимние зима', light: '#927d69', accent: '#d8c6b4'
  },
  {
    id: 'navy-dot', name: 'Горох', category: 'prints', price: 650, sizes,
    description: 'Тёмно-синий трикотаж в мелкий светлый горох.',
    keywords: 'точки крапинка узор классические синий', light: '#5a648a', accent: '#b6c2df'
  }
]

const illustratedProducts = [
  {
    id: 'checker', name: 'Шах и мат', category: 'prints', price: 590,
    sizes: ['35–38', '39–42', '43–46'],
    description: 'Кораллово-сиреневая клетка, контрастная пятка и широкая резинка.',
    keywords: 'клетка коралловый розовый сиреневый',
    light: '#a25f7b', accent: '#e9b5d2'
  },
  {
    id: 'cosmos', name: 'Космический рейс', category: 'prints', price: 590,
    sizes: ['35–38', '39–42', '43–46'],
    description: 'Планеты, полумесяцы и маленькие звёзды на тёмно-фиолетовом трикотаже.',
    keywords: 'космос планеты звезды луна фиолетовый',
    light: '#6e668f', accent: '#c2b8e6'
  },
  {
    id: 'daisy', name: 'Ромашки', category: 'prints', price: 550,
    sizes: ['35–38', '39–42'],
    description: 'Мелкие сливочные ромашки на оранжевом фоне, светлый мысок и манжета.',
    keywords: 'цветы ромашка оранжевый',
    light: '#ac653d', accent: '#e6bc9f'
  },
  {
    id: 'set', name: 'Набор «На волне»', category: 'sets', price: 1490,
    sizes: ['35–38', '39–42'],
    description: 'Три пары в сиреневой коробке. Внутри — оранжевая, фиолетовая и полосатая пары.',
    keywords: 'подарок коробка набор три пары',
    light: '#8b719b', accent: '#d8c3e4'
  }
]

export const catalogProducts = [
  ...newProducts,
  ...colorways.map(item => ({ ...item, category: 'basic' })),
  ...illustratedProducts
]
