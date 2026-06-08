async function checkXml() {
  const assetId = 1698416198;
  const url = `https://assetdelivery.roblox.com/v1/asset?id=${assetId}`;
  try {
    const res = await fetch(url);
    console.log("Status:", res.status);
    const text = await res.text();
    console.log("XML Response:\n", text);
  } catch (err) {
    console.error("Failed:", err);
  }
}
checkXml();
