import { Product } from '../types';

export const HERO_IMAGE_URL = '/src/assets/images/hero_boutique_vietnam_1796746996064.jpg';

export const STARTER_PRODUCTS: Product[] = [
  {
    id: 'starter-linen-set',
    name: 'Tebigy zygyr köýnek we balak toplumy',
    titleTk: 'Tebigy zygyr köýnek we balak toplumy',
    titleRu: 'Льняной костюм: рубашка и брюки',
    descriptionTk:
      'Wýetnamyň ýokary hilli dem alýan zygyr matasyndan tikilen rahat toplum. Yssy howa üçin ajaýyp.',
    descriptionRu:
      'Дышащий костюм из натурального вьетнамского льна свободного кроя. Идеален для жаркого климата.',
    category: 'clothes',
    priceTmt: 1450,
    imageUrl: '/src/assets/images/product_linen_set_1796746997648.jpg',
    sizes: ['S', 'M', 'L', 'XL'],
    colors: [
      { nameTk: 'Süýt ak', nameRu: 'Молочный', hex: '#F3EFE6' },
      { nameTk: 'Çäge reňk', nameRu: 'Песочный', hex: '#CBBBA0' },
      { nameTk: 'Zeýtun', nameRu: 'Оливковый', hex: '#636B52' },
    ],
    inStock: true,
    featured: true,
    createdByUid: 'starter',
    isStarter: true,
  },
  {
    id: 'starter-trench-jacket',
    name: 'Gabardin gysga trenç penjek',
    titleTk: 'Gabardin gysga trenç penjek',
    titleRu: 'Укороченный тренч из габардина',
    descriptionTk:
      'Suw geçirmez pagta gabardinden tikilen klassiki gysga trenç. Ýaz we güýz pasly üçin amatly.',
    descriptionRu:
      'Классический укороченный тренч из плотного хлопкового габардина с поясом. Для весны и осени.',
    category: 'clothes',
    priceTmt: 1890,
    imageUrl: '/src/assets/images/product_trench_jacket_1796746997676.jpg',
    sizes: ['S', 'M', 'L'],
    colors: [
      { nameTk: 'Bež', nameRu: 'Бежевый', hex: '#C8B89E' },
      { nameTk: 'Gara', nameRu: 'Графит', hex: '#2B2B29' },
    ],
    inStock: true,
    featured: true,
    createdByUid: 'starter',
    isStarter: true,
  },
  {
    id: 'starter-quilted-tote',
    name: 'Zeýtun reňkli tikilen lýuks sumka',
    titleTk: 'Zeýtun reňkli tikilen lýuks sumka',
    titleRu: 'Стёганая люкс-сумка олива',
    descriptionTk:
      'Ýeňil we giň gündelik sumka, sazlanýan gaýyşly we altyn reňkli berk furnituraly.',
    descriptionRu:
      'Лёгкая вместительная люкс-сумка на каждый день с регулируемым ремнём и надёжной фурнитурой.',
    category: 'luxury',
    priceTmt: 890,
    imageUrl: '/src/assets/images/product_quilted_tote_1796746997664.jpg',
    sizes: ['One Size'],
    colors: [
      { nameTk: 'Zeýtun', nameRu: 'Оливковый', hex: '#717B62' },
      { nameTk: 'Gara', nameRu: 'Чёрный', hex: '#1F1E1C' },
      { nameTk: 'Krem', nameRu: 'Кремовый', hex: '#E8E2D6' },
    ],
    inStock: true,
    featured: true,
    createdByUid: 'starter',
    isStarter: true,
  },
  {
    id: 'starter-silk-midi-dress',
    name: 'Uzyn ýeňli atlas midi köýnek',
    titleTk: 'Uzyn ýeňli atlas midi köýnek',
    titleRu: 'Атласное платье миди с длинным рукавом',
    descriptionTk:
      'Ýumşak ýalpyldawuk atlas matadan tikilen sadaja we nepis midi köýnek, bil guşakly.',
    descriptionRu:
      'Элегантное закрытое платье миди из струящегося матового атласа с поясом на талии.',
    category: 'luxury',
    priceTmt: 1320,
    imageUrl: '/src/assets/images/product_silk_midi_dress_1796746997982.jpg',
    sizes: ['XS', 'S', 'M', 'L'],
    colors: [
      { nameTk: 'Şokolad', nameRu: 'Шоколадный', hex: '#4A372F' },
      { nameTk: 'Şampan', nameRu: 'Шампань', hex: '#DFD3C3' },
    ],
    inStock: true,
    featured: true,
    createdByUid: 'starter',
    isStarter: true,
  },
  {
    id: 'starter-suede-sneakers',
    name: 'Zamşa we kanwas krossowka',
    titleTk: 'Zamşa we kanwas krossowka',
    titleRu: 'Кеды из замши и канваса',
    descriptionTk:
      'Ýumşak içlikli we rezin dabanly ýeňil şäher krossowkasy. Gündelik geýmek üçin örän amatly.',
    descriptionRu:
      'Лёгкие городские кеды из натуральной замши и плотного канваса с комфортной стелькой.',
    category: 'shoes',
    priceTmt: 1150,
    imageUrl: '/src/assets/images/product_suede_sneakers_1796746998888.jpg',
    sizes: ['36', '37', '38', '39', '40'],
    colors: [
      { nameTk: 'Moka we Ak', nameRu: 'Мокко и белый', hex: '#B39B84' },
      { nameTk: 'Süýt ak', nameRu: 'Молочный', hex: '#F0ECE3' },
    ],
    inStock: true,
    featured: false,
    createdByUid: 'starter',
    isStarter: true,
  },
];
