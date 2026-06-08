async function run() {
  const url = "https://www.roblox.com/games/114253008225009/Grow-A-Brainrot";
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
      }
    });
    console.log("Status:", res.status);
    const html = await res.text();
    // Look for data-universeid, data-creatorname, etc.
    const universeMatch = html.match(/data-universe-id="(\d+)"/i) || html.match(/universeId: (\d+)/i) || html.match(/data-universeid="(\d+)"/i);
    const creatorMatch = html.match(/data-creator-name="([^"]+)"/i) || html.match(/creatorName: "([^"]+)"/i);
    const creatorIdMatch = html.match(/data-creator-id="(\d+)"/i);
    
    console.log("Universe ID match:", universeMatch ? universeMatch[1] : "None");
    console.log("Creator Name match:", creatorMatch ? creatorMatch[1] : "None");
    console.log("Creator ID match:", creatorIdMatch ? creatorIdMatch[1] : "None");
    
    if (html.includes("data-universeid")) {
      console.log("Found data-universeid in HTML");
    }
  } catch (err) {
    console.error(err);
  }
}

run();
