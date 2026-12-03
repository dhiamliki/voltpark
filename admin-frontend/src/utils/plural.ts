/**
 * Accord en nombre : au pluriel a partir de 2 (en francais, 0 et 1 sont au singulier).
 * Chaque mot prend un "s" : pluralize(2, 'borne libre') = "bornes libres".
 */
export const pluralize = (count: number, words: string) =>
  count >= 2 ? words.split(' ').map((word) => `${word}s`).join(' ') : words

/** Nombre suivi du nom accorde : counted(1, 'borne libre') = "1 borne libre". */
export const counted = (count: number, words: string) => `${count} ${pluralize(count, words)}`
