async function run() {
  const placeId = "114253008225009";
  const url = `https://apis.roblox.com/universes/v1/places/${placeId}/universe`;
  try {
    console.log(`Fetching universe mapping for place ${placeId}: ${url}`);
    const res = await fetch(url);
    console.log(`Status: ${res.status}`);
    const data = await res.json();
    console.log("Response:", JSON.stringify(data, null, 2));
  } catch (err) {
    console.error(err);
  }
}

run();
