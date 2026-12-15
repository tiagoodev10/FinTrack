
const express = require("express");
const productRoutes = require("./productRoutes");
const searchRoutes = require("./SearchRoutes");
const authRoutes = require("./authRoutes");

const router = express.Router();

router.use("/products", productRoutes);
router.use("/search", searchRoutes);
router.use("/auth", authRoutes);

module.exports = router;
