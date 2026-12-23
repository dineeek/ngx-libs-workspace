/** The same numbers in every run, so a failure can be repeated. */
export function createRandom(seed: number): () => number {
  let state = seed

  return () => {
    state = (state * 48_271) % 2_147_483_647
    return state / 2_147_483_647
  }
}
