async function findImage() {
  const startId = 1698416198;
  console.log("Searching for Image ID corresponding to Decal ID:", startId);
  
  for (let offset = 1; offset <= 300; offset++) {
    const checkId = startId - offset;
    const url = `https://economy.roblox.com/v2/assets/${checkId}/details`;
    try {
      const res = await fetch(url);
      if (res.status === 200) {
        const data = await res.json();
        // Check if type is Image (1 or 9) and name matches or is close
        if (data.AssetTypeId === 1 || data.AssetTypeId === 9) {
          if (data.Name && (data.Name.toLowerCase().includes("glass") || data.Name.toLowerCase().includes("break") || data.Name.toLowerCase().includes("crack") || data.Creator.Id === 312873534)) {
            console.log(`FOUND IMAGE ID! Offset: ${offset}, ID: ${checkId}, Name: "${data.Name}", TypeId: ${data.AssetTypeId}, Creator: ${data.Creator?.Name}`);
            process.exit(0);
          }
        }
      }
    } catch (e) {
      // ignore
    }
  }
  console.log("Image ID not found in range.");
}
findImage();
