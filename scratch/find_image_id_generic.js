async function findImage(startId) {
  console.log("Searching for Image ID corresponding to Decal ID:", startId);
  
  for (let offset = 1; offset <= 200; offset++) {
    const checkId = startId - offset;
    const url = `https://economy.roblox.com/v2/assets/${checkId}/details`;
    try {
      const res = await fetch(url);
      if (res.status === 200) {
        const data = await res.json();
        if (data.AssetTypeId === 1 || data.AssetTypeId === 9) {
          console.log(`FOUND IMAGE ID! Offset: ${offset}, ID: ${checkId}, Name: "${data.Name}", TypeId: ${data.AssetTypeId}, Creator: ${data.Creator?.Name}`);
          process.exit(0);
        }
      }
    } catch (e) {
      // ignore
    }
  }
  console.log("Image ID not found in range.");
}
findImage(15664804909);
