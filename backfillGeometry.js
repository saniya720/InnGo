require("dotenv").config();
const mongoose = require("mongoose");
const Listing = require("./models/listing"); // adjust path if needed
const mbxGeocoding = require("@mapbox/mapbox-sdk/services/geocoding");

// Mapbox token
const mapToken = process.env.MAP_TOKENS;
const geocodingClient = mbxGeocoding({ accessToken: mapToken });

// MongoDB URI
const dbUrl = process.env.ATLASDB_URL;

if (!dbUrl) {
  console.error("❌ Error: ATLASDB_URL not found in .env");
  process.exit(1);
}

async function main() {
  try {
    await mongoose.connect(dbUrl);
    console.log("✅ Connected to MongoDB");

    const listings = await Listing.find({
      $or: [
        { geometry: { $exists: false } },
        { "geometry.coordinates": { $size: 0 } },
      ],
    });

    for (let listing of listings) {
      if (!listing.location) continue;

      try {
        const response = await geocodingClient
          .forwardGeocode({
            query: listing.location,
            limit: 1,
          })
          .send();

        if (response.body.features.length > 0) {
          const [lng, lat] = response.body.features[0].geometry.coordinates;
          listing.geometry = { type: "Point", coordinates: [lng, lat] };
          await listing.save();
          console.log(`✅ Updated: ${listing.title}`);
        } else {
          console.log(
            `⚠️ No results for ${listing.title} (${listing.location})`
          );
        }
      } catch (err) {
        console.error(`❌ Error updating ${listing.title}:`, err.message);
      }
    }

    mongoose.connection.close();
    console.log("✅ MongoDB connection closed");
  } catch (err) {
    console.error("❌ MongoDB connection error:", err.message);
  }
}

main();
