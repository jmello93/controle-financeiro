// O Express 5 tipa os parâmetros de rota como string | string[].
// Como nossas rotas têm um único :id, este helper devolve a string.
export function routeId(req: { params: { id?: string | string[] } }): string {
  const id = req.params.id;
  return Array.isArray(id) ? id[0] : (id ?? '');
}
