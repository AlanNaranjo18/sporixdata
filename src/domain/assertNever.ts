export function assertNever(value: never): never {
  throw new Error(`Valor no esperado: ${JSON.stringify(value)}`);
}
