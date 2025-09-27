const mongoose = require("mongoose");
const { data } = require("./data.js");
const Listing = require("../models/listing.js");

const MONGO_URL = "mongodb://127.0.0.1:27017/wanderlust";

async function initDB() {
  try {
    await mongoose.connect(MONGO_URL);
    await Listing.deleteMany({});

    const initData = data.map((obj) => ({
      ...obj,
      owner: "68b2a2d70fa8e1f442531f97",
      image: {
        url: obj.image.url,
        filename: obj.image.filename || "seedfile",
      },
    }));

    // initData.data = initData.data.map((obj) => ({
    //   ...obj,
    //   owner: "68b2a2d70fa8e1f442531f97",
    // }));

    await Listing.insertMany(initData);
    console.log("Database initialized with sample listings");
  } catch (err) {
    console.error("Error initializing database:", err);
  } finally {
    mongoose.disconnect();
  }
}

initDB();
