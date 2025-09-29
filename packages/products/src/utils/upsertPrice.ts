import { type ClientSession, Types } from "mongoose";

import { Price } from "../models/price";
import { Product, ProductTypeEnum } from "../models/product";
import { Tier } from "../models/tier";

export const upsertPrice = async ({
  type,
  product,
  tier,
  prices,
  session,
}: {
  type: ProductTypeEnum;
  product?: Product & { prices: Price[] };
  tier?: Tier & { prices: Price[] };
  prices: Price[];
  session: ClientSession;
}) => {
  if (type === ProductTypeEnum.ADHOC) {
    const existingPrices = product?.prices || [];

    // If new prices array is shorter, delete the extra prices
    if (prices.length <= existingPrices.length) {
      const updatedPrices = prices.map((price, index) => {
        return {
          ...price,
          _id: existingPrices[index]?._id,
        };
      });

      for (const price of updatedPrices) {
        await Price.findOneAndUpdate({ _id: price._id }, price, {
          session,
        });
      }

      const extraPricesLength = existingPrices.length - prices.length;
      if (extraPricesLength > 0) {
        await Price.deleteMany(
          {
            _id: {
              $in: existingPrices
                .slice(prices.length)
                .map((price) => price._id),
            },
          },
          { session },
        );
      }
    } else {
      let i = 0;
      // Update or create prices
      for (const price of existingPrices) {
        await Price.findOneAndUpdate(
          {
            _id: price._id,
          },
          prices[i],
          {
            session,
            new: true,
          },
        );
        i++;
      }

      const newPrices = prices.slice(i).map((price) => {
        return { ...price, product: product?._id };
      });

      await Price.create(newPrices, { session, ordered: true });
    }
  } else {
    const existingPrices = tier?.prices || [];

    if (prices.length <= existingPrices.length) {
      const updatedPrices = prices.map((price, index) => {
        return {
          ...price,
          _id: existingPrices[index]?._id,
        };
      });

      for (const price of updatedPrices) {
        await Price.findOneAndUpdate({ _id: price._id }, price, {
          session,
        });
      }

      const extraPricesLength = existingPrices.length - prices.length;

      if (extraPricesLength > 0) {
        await Price.deleteMany({
          _id: {
            $in: existingPrices.slice(prices.length).map((price) => price._id),
          },
        });
      }
    } else {
      let i = 0;
      for (const price of prices) {
        await Price.findOneAndUpdate(
          {
            _id: existingPrices?.[i]?._id || new Types.ObjectId(),
            tier: tier?._id,
          },
          price,
          { session, upsert: true, new: true },
        );
        i++;
      }
    }
  }
};
