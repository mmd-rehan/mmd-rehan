export type Station = 'grill' | 'fryer' | 'cold' | 'drinks'
export const STATIONS: Record<Station, string> = { grill: 'Grill', fryer: 'Fryer', cold: 'Cold section', drinks: 'Drinks' }

export interface Dish {
  name: string
  price: number
  /** each part goes to one station; cost is in AED, seconds is how long it takes in the demo */
  parts: { item: string; station: Station; cost: number; seconds: number }[]
}

export const MENU: Dish[] = [
  { name: 'Burger meal', price: 42, parts: [
    { item: 'Beef patty and bun', station: 'grill', cost: 8.4, seconds: 6 },
    { item: 'Fries', station: 'fryer', cost: 1.9, seconds: 4 },
    { item: 'Cola', station: 'drinks', cost: 1.5, seconds: 2 }] },
  { name: 'Mixed grill', price: 68, parts: [
    { item: 'Kebab, tikka, lamb chop', station: 'grill', cost: 21.5, seconds: 8 },
    { item: 'Hummus and salad', station: 'cold', cost: 4.2, seconds: 3 }] },
  { name: 'Falafel plate', price: 28, parts: [
    { item: 'Falafel, six pieces', station: 'fryer', cost: 2.6, seconds: 5 },
    { item: 'Tahini and pickles', station: 'cold', cost: 1.7, seconds: 2 }] },
  { name: 'Mint lemonade', price: 18, parts: [{ item: 'Mint lemonade', station: 'drinks', cost: 2.8, seconds: 3 }] },
]

export const CHANNELS = ['Table 4', 'Careem', 'Table 11', 'Talabat', 'Own rider'] as const

export const dishCost = (d: Dish) => Math.round(d.parts.reduce((s, p) => s + p.cost, 0) * 100) / 100
export const costLine = (d: Dish) =>
  `${d.name} sells for AED ${d.price} and costs AED ${dishCost(d).toFixed(2)} to make. That leaves ${Math.round((1 - dishCost(d) / d.price) * 100)}%.`

export interface Ticket { order: number; item: string; station: Station; seconds: number }
export const split = (order: number, d: Dish): Ticket[] => d.parts.map(p => ({ order, item: p.item, station: p.station, seconds: p.seconds }))
