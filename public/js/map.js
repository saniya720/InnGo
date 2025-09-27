const listingDataElement = document.getElementById('listing-json');
const listing = JSON.parse(listingDataElement.textContent || '{}');
const mapElement = document.getElementById('map');
const mapToken = mapElement?.dataset?.token || '';

mapboxgl.accessToken = mapToken;

const map = new mapboxgl.Map({
  container: "map",
  style: "mapbox://styles/mapbox/streets-v12",
  center: [listing.geometry?.coordinates?.[0] || 0, listing.geometry?.coordinates?.[1] || 0], // [lng, lat]
  zoom: 9,
});

new mapboxgl.Marker({ color: "red" })
  .setLngLat([listing.geometry?.coordinates?.[0] || 0, listing.geometry?.coordinates?.[1] || 0]) // [lng, lat]
  .setPopup(
    new mapboxgl.Popup({ offset: 25 }).setHTML(
      `<h4>${listing.title}</h4><p>Exact Location will be provided after booking</p>`
    )
  )
  .addTo(map);
