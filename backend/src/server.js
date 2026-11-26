// require("dotenv").config();
// const app = require("./app");
// const connectDB = require("./config/db");
// const registerListeners = require("./events/listeners");

// const PORT = process.env.PORT || 5000;

// registerListeners();

// connectDB().then(() => {
//   app.listen(PORT, () => {
//     console.log(`Server running on port ${PORT}`);
//   });
// });


require("dotenv").config();

const app = require("./app");
const connectDB = require("./config/db");
const registerListeners = require("./events/listeners");

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    registerListeners();

    await connectDB();

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
