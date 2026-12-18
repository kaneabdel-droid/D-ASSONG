export function formatNombreEspace(valeur: number): string {
  const arrondi = Math.round(Number(valeur) || 0)
  const signe = arrondi < 0 ? '-' : ''
  const abs = Math.abs(arrondi).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
  return `${signe}${abs}`
}

export function formatMontantEspace(valeur: number, devise = 'FCFA'): string {
  return `${formatNombreEspace(valeur)} ${devise}`
}

