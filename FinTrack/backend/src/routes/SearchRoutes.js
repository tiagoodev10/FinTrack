const express = require("express");
const SearchController = require("../controllers/searchController");

const router = express.Router();

router.get("/", SearchController.search);
router.get("/history", SearchController.history);
router.delete("/history", SearchController.clearHistory);

module.exports = router;
