async function findImagePolled() {
  const startId = 1698416198;
  console.log("Searching sequentially with 500ms delay to avoid rate limit...");
  
  for (let offset = 1; offset <= 500; offset++) {
    const checkId = startId - offset;
    const url = `https://economy.roblox.com/v2/assets/${checkId}/details`;
    try {
      const res = await fetch(url);
      if (res.status === 200) {
        const data = await res.json();
        const isTarget = data.Creator && (data.Creator.Id === 312873534 || (data.Name && (data.Name.toLowerCase().includes("glass") || data.Name.toLowerCase().includes("break"))));
        if ((data.AssetTypeId === 1 || data.AssetTypeId === 9) && isTarget) {
          console.log(`FOUND IMAGE ID! Offset: ${offset}, ID: ${checkId}, Name: "${data.Name}", TypeId: ${data.AssetTypeId}, Creator: ${data.Creator?.Name}`);
          process.exit(0);
        } else {
          // just log progress every 50
          if (offset % 50 === 0) {
            console.log(`Progress: Checked ${offset} offsets...`);
          }
        }
      } else if (res.status === 429) {
        console.log(`Rate limited at ${checkId}! Waiting 5 seconds...`);
        await new Promise(r => setTimeout(r, 5000));
        offset--; // Retry this offset
      }
    } catch (e) {
      console.log(`Error checking ${checkId}:`, e.message);
    }
    await new Promise(r => setTimeout(r, 300)); // 300ms delay
  }
  console.log("Completed search without finding Image ID.");
}
findImagePolled();
