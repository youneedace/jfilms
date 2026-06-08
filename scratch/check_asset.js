async function check() {
  const assetId = 48803787;
  const url = `https://economy.roblox.com/v2/assets/${assetId}/details`;
  try {
    const res = await fetch(url);
    console.log("Status:", res.status);
    const data = await res.json();
    console.log("Data:", JSON.stringify(data, null, 2));
  } catch (err) {
    console.error("Failed:", err);
  }
}
check();
