const Listing = require("../models/listing");
const mbxGeocoding = require("@mapbox/mapbox-sdk/services/geocoding");
const mapToken = process.env.MAP_TOKENS;
const geocodingClient = mbxGeocoding({ accessToken: mapToken });

module.exports.index = async (req, res) => {
  const allListings = await Listing.find({});
  res.render("listings/index.ejs", { allListings });
};

module.exports.renderNewForm = (req, res) => {
  res.render("listings/new.ejs");
};

module.exports.showListing = async (req, res) => {
  let { id } = req.params;
  const listing = await Listing.findById(id)
    .populate({ path: "reviews", populate: { path: "author" } })
    .populate("owner");

  if (!listing) {
    req.flash("error", "Listing you requested for does not exist!");
    return res.redirect("/listings");
  }

  res.render("listings/show.ejs", {
    listing,
    currentUser: req.user, // ✅ pass logged-in user
  });
};

module.exports.createListing = async (req, res) => {
  let response = await geocodingClient
    .forwardGeocode({
      query: req.body.listing.location,
      limit: 1,
    })
    .send();

  const newListing = new Listing(req.body.listing);
  newListing.owner = req.user._id;

  // ✅ only touch req.file if it exists
  if (req.file) {
    let url = req.file.path;
    let filename = req.file.filename;
    newListing.image = { url, filename };
  } else {
    newListing.image = {
      url: "https://res.cloudinary.com/demo/image/upload/v1699999999/default.jpg",
      filename: "default",
    };
  }

  // newListing.geometry = response.body.features[0].geometry;

  // ✅ geometry (always fallback if empty)
  if (response.body.features.length > 0) {
    const [lng, lat] = response.body.features[0].geometry.coordinates;
    newListing.geometry = { type: "Point", coordinates: [lng, lat] };
  } else {
    // fallback coords
    newListing.geometry = { type: "Point", coordinates: [72.87872, 19.077793] };
  }

  let savelisting = await newListing.save();
  req.flash("success", "New listing created successfully!");
  res.redirect("/listings");
};

module.exports.renderEditForm = async (req, res) => {
  let { id } = req.params;
  const listing = await Listing.findById(id);

  if (!listing) {
    req.flash("error", "Listing you requested for does not exist!");
    return res.redirect("/listings");
  }

  let originalImage = listing.image.url;
  originalImage = originalImage.replace("/upload", "/upload/w_250");

  res.render("listings/edit.ejs", { listing, originalImage });
};

// module.exports.updateListing = async (req, res) => {
//   let { id } = req.params;
//   let listing = await Listing.findByIdAndUpdate(id, { ...req.body.listing });

//   if (typeof req.file !== "undefined") {
//     let url = req.file.path;
//     let filename = req.file.filename;
//     listing.image = { url, filename };
//     await listing.save();
//   }
//   req.flash("success", "Listing updated successfully!");
//   res.redirect(`/listings/${id}`);
// };
module.exports.updateListing = async (req, res) => {
  let { id } = req.params;

  // First update basic fields
  let listing = await Listing.findByIdAndUpdate(id, { ...req.body.listing });

  // ✅ If user uploaded a new image
  if (req.file) {
    listing.image = { url: req.file.path, filename: req.file.filename };
  }

  // ✅ Update geometry if location changed
  if (req.body.listing.location) {
    let response = await geocodingClient
      .forwardGeocode({
        query: req.body.listing.location,
        limit: 1,
      })
      .send();

    if (response.body.features.length > 0) {
      const [lng, lat] = response.body.features[0].geometry.coordinates;
      listing.geometry = { type: "Point", coordinates: [lng, lat] };
    } else {
      listing.geometry = { type: "Point", coordinates: [72.87872, 19.077793] };
    }
  }

  await listing.save();
  req.flash("success", "Listing updated successfully!");
  res.redirect(`/listings/${id}`);
};

module.exports.deleteListing = async (req, res) => {
  let { id } = req.params;
  await Listing.findByIdAndDelete(id);
  req.flash("success", "Listing deleted successfully!");
  res.redirect("/listings");
};
