async function checkStatuses() {
  const startId = 1698416198;
  for (let offset = 1; offset <= 20; offset++) {
    const checkId = startId - offset;
    const url = `https://economy.roblox.com/v2/assets/${checkId}/details`;
    try {
      const res = await fetch(url);
      console.log(`ID: ${checkId} | Status: ${res.status}`);
      if (res.status === 200) {
        const data = await res.json();
        console.log(`  -> TypeId: ${data.AssetTypeId} | Name: "${data.Name}" | Creator: ${data.Creator?.Name}`);
      } else {
        const text = await res.text();
        console.log(`  -> Response: ${text.substring(0, 100)}`);
      }
    } catch (e) {
      console.log(`Error checking ${checkId}:`, e.message);
    }
  }
}
checkStatuses();
