// Calculate new average price when buying more shares
export const calculateNewAveragePrice = (existingQuantity, existingAvgPrice, newQuantity, newPrice) => {
  const totalCost = (existingQuantity * existingAvgPrice) + (newQuantity * newPrice)
  const totalQuantity = existingQuantity + newQuantity
  return totalCost / totalQuantity
}

// Calculate profit/loss for a holding
export const calculatePNL = (avgPrice, currentPrice, quantity) => {
  return (currentPrice - avgPrice) * quantity
}

// Calculate PNL percentage
export const calculatePNLPercent = (avgPrice, currentPrice) => {
  if (avgPrice === 0) return 0
  return ((currentPrice - avgPrice) / avgPrice) * 100
}

