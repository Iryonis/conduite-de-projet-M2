import "dotenv/config";
import connectDb from "./src/config/db.js";
import app from "./src/app.js";

const host = process.env.HOST || "127.0.0.1";
const port = process.env.PORT || 5000;

// Connect to DB then start server
connectDb();

app.listen(port, host, () => {
  console.log(`Server is running on http://${host}:${port}`);
});
