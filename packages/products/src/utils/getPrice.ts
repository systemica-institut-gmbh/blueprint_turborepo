import { Price } from "../models/price";

/**
 * Finds the active price for a product given an array of prices and a date (defaulting to the current date)
 * If no active price is found, returns the latest price
 * If cycles is specified and the active price has cycles, and the cycles specified is greater than the cycles of the active price
 * returns the extended price of the active price if it exists, otherwise the price of the active price
 * @param {{ prices: Price[]; cycles?: number; date?: Date; }} props
 * @returns {{ price: number; discount: number; }}
 */
export const getPrice = ({
  prices,
  cycles,
  date,
}: {
  prices: Price[];
  cycles?: number;
  date?: Date;
}): { price: number } => {
  let now = new Date();
  if (date) now = date;

  let activePrice = prices.find(
    (p) =>
      new Date(p.startDate) <= now &&
      (!p.endDate || new Date(p.endDate) >= now),
  );
  if (!activePrice) {
    const latestPrice = [...prices].sort(
      (a, b) =>
        new Date(b.startDate).getTime() - new Date(a.startDate).getTime(),
    )[0];
    return { price: latestPrice?.price! };
  }

  let price = activePrice?.price;

  if (cycles && activePrice.extendedPrice && cycles > activePrice.extendedPrice)
    price = activePrice.extendedPrice || activePrice.price;

  return { price };
};
