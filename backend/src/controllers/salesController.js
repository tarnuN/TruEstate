import Sale from "../models/salesModel.js";

export const getSales = async (req, res) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = 20;
    const skip = (page - 1) * limit;

    const rows = await Sale.find().skip(skip).limit(limit);

    res.json({
      success: true,
      data: rows,
      totalPages: 6
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};
