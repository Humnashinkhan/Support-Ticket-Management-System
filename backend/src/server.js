require("dotenv").config();
const app = require("./app");
const connectDB = require("./config/db");
const registerListeners = require("./events/listeners");

const PORT = process.env.PORT || 5000;

registerListeners();

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
});

