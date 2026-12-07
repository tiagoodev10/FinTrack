const express = require("express");
const FavoriteController = require("../controllers/favoriteController");
const authenticate = require("../middlewares/authMiddleware");

const router = express.Router();

router.use(authenticate);
router.get("/", FavoriteController.findAll);
router.post("/", FavoriteController.create);
router.delete("/:productId", FavoriteController.delete);

module.exports = router;