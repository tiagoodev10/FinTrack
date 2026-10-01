
const express = require("express");
const authRoutes = require("./AuthRoutes");
const userRoutes = require("./userRoutes");
const productRoutes = require("./productRoutes");
const searchRoutes = require("./SearchRoutes");
const favoriteRoutes = require("./favoriteRoutes");

const router = express.Router();

router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/products", productRoutes);
router.use("/search", searchRoutes);
router.use("/favorites", favoriteRoutes);

module.exports = router;
