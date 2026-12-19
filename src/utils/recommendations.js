import { normalizeText } from './format.js';

const STOP_WORDS = new Set([
  'a', 'al', 'algo', 'con', 'como', 'de', 'del', 'el', 'en', 'es', 'esta', 'este',
  'la', 'las', 'lo', 'los', 'mas', 'para', 'por', 'que', 'se', 'sin', 'su', 'sus',
  'un', 'una', 'uno', 'unos', 'unas', 'y', 'o', 'the', 'and', 'for', 'with',
]);

function tokens(value) {
  return new Set(
    normalizeText(value)
      .split(/[^a-z0-9]+/)
      .filter((word) => word.length > 2 && !STOP_WORDS.has(word) && !/^\d+$/.test(word))
  );
}

function overlapCount(left, right) {
  let count = 0;
  for (const token of left) {
    if (right.has(token)) count += 1;
  }
  return count;
}

function getSimilarityScore(product, candidate) {
  const sameCategory =
    product.categoria && candidate.categoria &&
    normalizeText(product.categoria) === normalizeText(candidate.categoria);

  const productNameTokens = tokens(product.nombre);
  const candidateNameTokens = tokens(candidate.nombre);
  const productDescriptionTokens = tokens(product.descripcion);
  const candidateDescriptionTokens = tokens(candidate.descripcion);
  const productCategoryTokens = tokens(product.categoria);
  const candidateCategoryTokens = tokens(candidate.categoria);

  const nameOverlap = overlapCount(productNameTokens, candidateNameTokens);
  const descriptionOverlap =
    overlapCount(productDescriptionTokens, candidateDescriptionTokens) +
    overlapCount(productNameTokens, candidateDescriptionTokens) +
    overlapCount(productDescriptionTokens, candidateNameTokens);
  const categoryOverlap = overlapCount(productCategoryTokens, candidateCategoryTokens);

  const price = Math.max(0, Number(product.precio) || 0);
  const candidatePrice = Math.max(0, Number(candidate.precio) || 0);
  const priceSimilarity =
    price === 0 && candidatePrice === 0
      ? 1
      : Math.max(0, 1 - Math.abs(price - candidatePrice) / Math.max(price, 1));

  return (
    (sameCategory ? 6 : 0) +
    nameOverlap * 2.5 +
    descriptionOverlap * 0.6 +
    categoryOverlap * 1.25 +
    priceSimilarity * 1.5 +
    (candidate.destacado ? 0.15 : 0)
  );
}

/** Rank other products by category, shared product terms, price proximity and featured status. */
export function getProductRecommendations(product, products, limit = 4) {
  if (!product || !Array.isArray(products) || limit <= 0) return [];

  return products
    .filter((candidate) => String(candidate.id) !== String(product.id) && candidate.activo !== false)
    .map((candidate) => ({
      candidate,
      score: getSimilarityScore(product, candidate),
    }))
    .sort((left, right) => {
      if (right.score !== left.score) return right.score - left.score;
      return String(left.candidate.nombre ?? '').localeCompare(
        String(right.candidate.nombre ?? ''),
        'es',
        { sensitivity: 'base' }
      );
    })
    .slice(0, limit)
    .map(({ candidate }) => candidate);
}
