const cors = require("cors");
const express = require("express");
const searchRoutes = require("./routes/SearchRoutes");

const app = express();

app.use(cors());
app.use(express.json());
app.use("/search", searchRoutes);

module.exports = app;
