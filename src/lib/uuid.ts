/** Identificador único (crypto.randomUUID está disponible en todos los navegadores actuales). */
export const uuid = (): string => crypto.randomUUID();
