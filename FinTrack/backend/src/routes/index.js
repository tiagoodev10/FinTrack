
const express = require("express");
const productRoutes = require("./productRoutes");
const searchRoutes = require("./SearchRoutes");

const router = express.Router();

router.use("/products", productRoutes);
router.use("/search", searchRoutes);

module.exports = router;
