export type Vec = number[];

export type Pca = { mean: Vec; pc1: Vec; pc2: Vec };

export const dot = (a: Vec, b: Vec) => a.reduce((s, x, i) => s + x * b[i], 0);

export const add = (a: Vec, b: Vec) => a.map((x, i) => x + b[i]);

export const scale = (a: Vec, k: number) => a.map((x) => x * k);

export function normalize(a: Vec) {
  const n = Math.sqrt(dot(a, a));
  return n === 0 ? a.slice() : scale(a, 1 / n);
}

/** Map coordinates of an embedding: ((v-mean)·pc1, (v-mean)·pc2). */
export function project(v: Vec, pca: Pca): [number, number] {
  const c = add(v, scale(pca.mean, -1));
  return [dot(c, pca.pc1), dot(c, pca.pc2)];
}
