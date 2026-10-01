const express = require("express");
const FavoriteController = require("../controllers/favoriteController");

const router = express.Router();

router.get("/", FavoriteController.findAll);
router.post("/", FavoriteController.create);
router.delete("/:productId", FavoriteController.delete);

module.exports = router;