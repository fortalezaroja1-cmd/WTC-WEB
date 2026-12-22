/**
 * Opiniones autorizadas para publicación en la tienda.
 *
 * No incluir teléfonos, correos, identificaciones ni datos internos.
 */
export interface CustomerReview {
  id: string;
  displayName: string;
  rating: number;
  comment: string;
  publicationApproved: boolean;
  image: string;
  topic?: string;
  frame?: [number,number,number,number,number,number];
  dateLabel?: string;
}

export const customerReviews: CustomerReview[] = [
  {"id":"julian","displayName":"Julián M.","rating":4.5,"comment":"Pedí el rollo de alambre Centelsa. Me gustó que venía bien empacado y con su etiqueta original.","topic":"Alambre Centelsa","image":"/muestras/1.jpg","frame":[840,630,166,209,507,393],"publicationApproved":true},
  {"id":"hernando","displayName":"Hernando M.","rating":5,"comment":"Pedí varios tableros Mercury para una obra. Tienen diferentes referencias y me ayudaron a escoger las que necesitaba. Llegaron todos en buen estado.","topic":"Tableros Mercury","image":"/muestras/6.jpg","frame":[808,840,220,344,367,431],"publicationApproved":true},
  {"id":"daniel","displayName":"Daniel S.","rating":5,"comment":"La primera foto es la que me enviaron antes de despachar mi pedido y la segunda es cuando lo recibí y lo destapé. Me llegó exactamente lo que había pedido.","topic":"Despacho y entrega","image":"/muestras/3.jpg","frame":[840,560,31,196,779,318],"publicationApproved":true},
  {"id":"mauricio","displayName":"Mauricio R.","rating":5,"comment":"Necesitaba el alambre verde y me llegó el color que pedí. Todo bien con el pedido.","topic":"Alambre verde","image":"/muestras/0.jpg","frame":[840,560,239,170,361,349],"publicationApproved":true},
  {"id":"camilo","displayName":"Camilo P.","rating":5,"comment":"Así vienen mis rollos empacados, todo muy bien protegido. Es 100% confiable.","topic":"Empaque de rollos","image":"/muestras/2.jpg","frame":[767,840,171,249,425,513],"publicationApproved":true},
  {"id":"andres-r","displayName":"Andrés R.","rating":5,"comment":"Pedí 8 rollos y pagué contraentrega. Me llegó todo completo.","topic":"Pago contraentrega","image":"/muestras/4.jpg","frame":[767,840,201,231,366,552],"publicationApproved":true},
  {"id":"luis","displayName":"Luis P.","rating":4.5,"comment":"Pedí alambre Centelsa con accesorios Mercury. Me asesoraron con lo que necesitaba para la instalación y me enviaron todo en el mismo pedido. Muy buena atención.","topic":"Centelsa y Mercury","image":"/muestras/5.jpg","frame":[808,840,191,320,426,449],"publicationApproved":true},
  {"id":"carlos","displayName":"Carlos M.","rating":5,"comment":"Excelente atención y buenos precios en los rollos de alambre.","topic":"Rollos de alambre","image":"","publicationApproved":true},
  {"id":"diana","displayName":"Diana P.","rating":4.5,"comment":"Me explicaron la diferencia entre los calibres y pude escoger lo que necesitaba.","topic":"Asesoría en calibres","image":"","publicationApproved":true},
  {"id":"jorge","displayName":"Jorge A.","rating":4,"comment":"Buen producto. El envío tardó un poco más de lo esperado, pero llegó completo.","topic":"Entrega","image":"","publicationApproved":true},
  {"id":"oscar","displayName":"Oscar B.","rating":5,"comment":"Compré cable y accesorios Mercury, todo muy bien.","topic":"Cable y accesorios Mercury","image":"","publicationApproved":true},
  {"id":"sandra","displayName":"Sandra C.","rating":5,"comment":"Me gustó poder pagar cuando recibí el pedido.","topic":"Pago contraentrega","image":"","publicationApproved":true},
  {"id":"felipe","displayName":"Felipe V.","rating":4.5,"comment":"Buena asesoría para elegir el alambre Centelsa. Volvería a comprar.","topic":"Alambre Centelsa","image":"","publicationApproved":true},
  { id: "andres", displayName: "Andrés T.", rating: 4.5, comment: "Pedí 3 rollos y 3 rollos me llegaron, en el color y el número que necesitaba", image: "/reviews/review-000.jpg", publicationApproved: true },
  { id: "lisseth", displayName: "Lisseth P.", rating: 4.5, comment: "Volvería a comprar. Todo me llegó a tiempo", image: "/reviews/review-001.jpg", publicationApproved: true },
  { id: "valery", displayName: "Valery H.", rating: 4, comment: "Encontré todo lo que necesitaba para mi casa, una sola compra, en un solo lugar", image: "/reviews/review-002.jpg", publicationApproved: true },
  { id: "esteban", displayName: "Esteban M.", rating: 4, comment: "Buen producto, he comprado dos veces en la página y muy bien", image: "/reviews/review-003.jpg", publicationApproved: true },
  { id: "leonela", displayName: "Leonela C.", rating: 5, comment: "Me enviaron un video antes de enviar mi mercancía, excelente", image: "/reviews/review-004.jpg", publicationApproved: true },
  { id: "duvan", displayName: "Duvan Lozano", rating: 4, comment: "Todo es tal cual la foto de la página, no se demora en llegar", image: "/reviews/review-005.jpg", publicationApproved: true },
  { id: "carolina", displayName: "Carolina G.", rating: 5, comment: "Excelente calidad, es 100% confiable, me llegó todo muy bien", image: "/reviews/review-006.jpg", publicationApproved: true },
  { id: "leider", displayName: "Leider G.", rating: 5, comment: "La página muy práctica y logré hacer mi pedido", image: "/reviews/review-007.jpg", publicationApproved: true },
];

export const approvedCustomerReviews = customerReviews.filter((review) => review.publicationApproved);
export const storeReviewCount = approvedCustomerReviews.length;
export const storeReviewAverage = storeReviewCount
  ? approvedCustomerReviews.reduce((total, review) => total + review.rating, 0) / storeReviewCount
  : 0;
