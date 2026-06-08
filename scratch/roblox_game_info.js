async function run() {
  const universeId = "10289169762";
  const placeId = "114253008225009";
  
  // Try several public endpoints to get details about this game
  const urls = [
    `https://games.roblox.com/v1/games?universeIds=${universeId}`,
    `https://games.roblox.com/v1/games/multiget-place-details?placeIds=${placeId}`,
    `https://economy.roblox.com/v2/developer-products/${universeId}/info`,
    `https://apis.roblox.com/universes/v1/${universeId}`
  ];

  for (const url of urls) {
    try {
      console.log(`Fetching: ${url}`);
      const res = await fetch(url);
      console.log(`Status: ${res.status}`);
      const text = await res.text();
      try {
        console.log("JSON Response:", JSON.stringify(JSON.parse(text), null, 2));
      } catch (e) {
        console.log("Text Response:", text.substring(0, 300));
      }
    } catch (err) {
      console.error(`Failed: ${url}`, err.message);
    }
    console.log("-".repeat(40));
  }
}

run();
