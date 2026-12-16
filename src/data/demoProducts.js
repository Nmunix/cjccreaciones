/**
 * Datos de ejemplo mostrados únicamente cuando aún no se han configurado
 * VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY en el archivo .env.
 *
 * Una vez conectado Supabase, estos datos no se utilizan y puedes
 * eliminar este archivo y la carpeta public/demo/ si lo deseas.
 */
export const DEMO_CATEGORIES = [
  { id: 'cat-1', nombre: 'Accesorios' },
  { id: 'cat-2', nombre: 'Hogar' },
  { id: 'cat-3', nombre: 'Papelería' },
  { id: 'cat-4', nombre: 'Regalos' },
];

export const DEMO_PRODUCTS = [
  {
    id: 'demo-1',
    nombre: 'Taza de Cerámica Mate',
    precio: 750,
    categoria: 'Hogar',
    imagen_url: '/demo/taza-ceramica.jpg',
    destacado: true,
    descripcion:
      'Taza artesanal elaborada en gres cerámico con acabado blanco moteado y borde natural. Capacidad aproximada de 320 ml.\n\nApta para café, té e infusiones. Ideal para uso diario por su textura suave y buena retención térmica.',
  },
  {
    id: 'demo-2',
    nombre: 'Vela Aromática de Soja',
    precio: 950,
    categoria: 'Regalos',
    imagen_url: '/demo/vela-soja.jpg',
    destacado: true,
    descripcion:
      'Vela vertida a mano con cera vegetal de soja en envase de vidrio ámbar esmerilado y tapa metálica negra mate.\n\nAroma cálido y equilibrado con notas suaves de madera y vainilla. Duración aproximada de 40 horas.',
  },
  {
    id: 'demo-3',
    nombre: 'Libreta de Lino A5',
    precio: 850,
    categoria: 'Papelería',
    imagen_url: '/demo/libreta-lino.jpg',
    destacado: false,
    descripcion:
      'Cuaderno de tapa dura forrado en lino tejido color arena con cinta marcadora y 160 páginas de papel crema de 100 g.\n\nEncuadernación cosida que permite abrirla completamente plana para escribir o bocetar con comodidad.',
  },
  {
    id: 'demo-4',
    nombre: 'Tote Bag de Algodón Orgánico',
    precio: 1200,
    categoria: 'Accesorios',
    imagen_url: '/demo/tote-algodon.jpg',
    destacado: true,
    descripcion:
      'Bolso estructurado confeccionado en lona gruesa de algodón natural sin teñir, con costuras reforzadas y asas planas cómodas.\n\nEspacioso y resistente para llevar portátil, libros y artículos esenciales del día a día.',
  },
  {
    id: 'demo-5',
    nombre: 'Jarrón Escultural Arena',
    precio: 1450,
    categoria: 'Hogar',
    imagen_url: '/demo/jarron-arena.jpg',
    destacado: false,
    descripcion:
      'Pieza decorativa en cerámica mate de silueta orgánica y tono arena cálido.\n\nPensado para destacar tanto con flores secas y ramas minimalistas como solo sobre repisas, mesas auxiliares o escritorios.',
  },
  {
    id: 'demo-6',
    nombre: 'Termo Térmico Negro Mate',
    precio: 1350,
    categoria: 'Accesorios',
    imagen_url: '/demo/termo-mate.jpg',
    destacado: false,
    descripcion:
      'Botella cilíndrica de acero inoxidable con doble pared aislante y recubrimiento exterior negro mate suave al tacto.\n\nCapacidad de 500 ml. Mantiene bebidas frías o calientes durante horas con cierre hermético antiderrame.',
  },
  {
    id: 'demo-7',
    nombre: 'Set de Bandeja y Bolígrafo',
    precio: 1100,
    categoria: 'Papelería',
    imagen_url: '/demo/set-escritorio.jpg',
    destacado: false,
    descripcion:
      'Conjunto minimalista para escritorio compuesto por una bandeja ovalada de cerámica moteada y un bolígrafo metálico negro mate.\n\nPerfecto para mantener organizados tus objetos pequeños con una estética limpia y atemporal.',
  },
  {
    id: 'demo-8',
    nombre: 'Caja de Regalo Presentación',
    precio: 600,
    categoria: 'Regalos',
    imagen_url: '/demo/caja-regalo.jpg',
    destacado: false,
    descripcion:
      'Caja rígida de cartón texturizado color marfil terminada con cinta de algodón negro carbón.\n\nIdeal para complementar tus pedidos y presentar cualquiera de nuestras piezas lista para entregar.',
  },
];
