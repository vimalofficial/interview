import express from "express";
import bodyParser from "body-parser";
import path from "path";
import { fileURLToPath } from "url";
import { MongoClient } from "mongodb";
import dotenv from "dotenv";
import { ObjectId } from "mongodb";

dotenv.config();

const app = express();
const PORT = 3000;

// MongoDB config
const mongodb_url = process.env.MONGODB_URL;
const dbName = process.env.DB_NAME;

// Path handling
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// EJS setup
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

// GET route
app.get("/form", (req, res) => {
  res.render("form");
});

// GET login page
app.get("/", (req, res) => {
    res.render("login", { error: null });
});

// POST login
app.post("/login", async (req, res) => {
    const { mobile } = req.body;
    const client = new MongoClient(mongodb_url);

    try {
        await client.connect();
        const db = client.db(dbName);
        const collection = db.collection("users");

        const user = await collection.findOne({ mobile: mobile });

        if (user) {
            console.log(`✅ Login success for ${mobile}`);
            res.redirect("/viewdata");
        } else {
            console.log(`❌ User not found for ${mobile}`);
            res.render("login", { error: "User not exist" });
        }
    } 
    catch (err) {
        console.error("❌ Error in login:", err);
        res.status(500).send("Internal Server Error");
    } 
    finally {
        await client.close();
    }
});


// POST route to save data
app.post("/submit", async (req, res) => {
  console.log("triggered success");

  const { mobile } = req.body;

  console.log(mobile, "this is server data");

  const client = new MongoClient(mongodb_url);

  try {
    await client.connect();
    console.log("✅ Connected to MongoDB");

    const db = client.db(dbName);
    const collection = db.collection("users");

    const result = await collection.insertOne({
      mobile: mobile,
    });

    console.log("📦 Data inserted:", result.insertedId);

    res.send(`<h2>Data Saved Successfully</h2>
                  <p>Mobile: ${mobile}</p>`);
  } catch (err) {
    console.error("❌ Error inserting data:", err);
    res.status(500).send("Internal Server Error");
  } finally {
    await client.close();
    console.log("🔒 MongoDB connection closed");
  }
});

// GET route to display all data in EJS
app.get("/viewdata", async (req, res) => {
  const client = new MongoClient(mongodb_url);

  try {
    await client.connect();
    console.log("✅ Connected to MongoDB");

    const db = client.db(dbName);
    const collection = db.collection("users");

    const allData = await collection.find({}).toArray();

    console.log("📦 All Data:", allData);

    // Render display.ejs and pass data
    res.render("display", { users: allData });
  } catch (err) {
    console.error("❌ Error fetching data:", err);
    res.status(500).send("Internal Server Error");
  } finally {
    await client.close();
    console.log("🔒 MongoDB connection closed");
  }
});

app.post("/update", async (req, res) => {
    const { id, mobile } = req.body;
    const client = new MongoClient(mongodb_url);

    try {
        await client.connect();
        console.log("✅ Connected to MongoDB");

        const db = client.db(dbName);
        const collection = db.collection("users");

        await collection.updateOne(
            { _id: new ObjectId(id) },
            { $set: { mobile: mobile } }
        );

        console.log(`📦 Updated user ${id}`);
        res.redirect("/viewdata");
    } 
    catch (err) {
        console.error("❌ Error updating data:", err);
        res.status(500).send("Internal Server Error");
    } 
    finally {
        await client.close();
        console.log("🔒 MongoDB connection closed");
    }
});


app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
