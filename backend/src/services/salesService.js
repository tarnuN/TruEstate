import Sale from "../models/salesModel.js";

export const getSales = async (query) => {
  const {
    search,
    regions,
    genders,
    categories,
    tags,
    paymentMethods,
    ageMin,
    ageMax,
    dateFrom,
    dateTo,
    sortBy = "date",
    order = "desc",
    page = 1
  } = query;

  const filter = {};

  // Search
  if (search) {
    filter.$or = [
      { customer_name: { $regex: search, $options: "i" } },
      { phone_number: { $regex: search, $options: "i" } }
    ];
  }

  // Filters
  if (regions) filter.customer_region = { $in: regions };
  if (genders) filter.gender = { $in: genders };
  if (categories) filter.product_category = { $in: categories };
  if (paymentMethods) filter.payment_method = { $in: paymentMethods };

  if (tags) filter.tags = { $regex: tags.join("|"), $options: "i" };

  // Age range
  if (ageMin || ageMax) filter.age = {};
  if (ageMin) filter.age.$gte = Number(ageMin);
  if (ageMax) filter.age.$lte = Number(ageMax);

  // Date range
  if (dateFrom || dateTo) filter.date = {};
  if (dateFrom) filter.date.$gte = new Date(dateFrom);
  if (dateTo) filter.date.$lte = new Date(dateTo);

  // Sorting
  const sortOptions = {
    date: "date",
    quantity: "quantity",
    name: "customer_name",
  };

  const sort = {};
  sort[sortOptions[sortBy] || "date"] = order === "asc" ? 1 : -1;

  // Pagination
  const limit = 10;
  const skip = (page - 1) * limit;

  return await Sale.find(filter).sort(sort).skip(skip).limit(limit);
};
