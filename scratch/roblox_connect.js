const universeId = "10289169762";
const apiKey = "ZKMlEJYlVE2inRQj9hR179ZIaCBE6DKQMBnrv7LNZfN04NJSZXlKaGJHY2lPaUpTVXpJMU5pSXNJbXRwWkNJNkluTnBaeTB5TURJeExUQTNMVEV6VkRFNE9qVXhPalE1V2lJc0luUjVjQ0k2SWtwWFZDSjkuZXlKaGRXUWlPaUpTYjJKc2IzaEpiblJsY201aGJDSXNJbWx6Y3lJNklrTnNiM1ZrUVhWMGFHVnVkR2xqWVhScGIyNVRaWEoyYVdObElpd2lZbUZ6WlVGd2FVdGxlU0k2SWxwTFRXeEZTbGxzVmtVeWFXNVNVV281YUZJeE56bGFTV0ZEUWtVMlJFdFJUVUp1Y25ZM1RFNWFaazR3TkU1S1V5SXNJbTkzYm1FeVNXUWlPaUl4TURjNE9ETTJOVFUxTlNJc0ltVjRjQ0k2TVRjNE1EZzNNekk0T0N3aWFXRjBJam94Tnpnd09EWTVOamc0TENKdVltWWlPakUzT0RBNE5qazJPRGg5LlNBaTU1NGdJcmIybGI1UkNtdXdDeFdlcno0dFhjV3o4SU80b1NSMDF5bGRBOEZtQk15ZjMzaTZud0k2TDJQcGgyX3B4RjkwdDhNSEh6cTVjTlAtb0ZTLVdXYnBzVjdCWHRjY0M1ZkY2UlJLcmJGWW13ZTdGTWVORDRyeWhNMjF5WkZ5MjZ4S19MWWM3VHQ3QmFrYlV2d3RGU0tkNnAtMEUwYVBrQ1ZKbTE5N0dCN3l4U1hheTVJREhRSHNfcmlJSjBJSk9mWHJGOWhYZVdFYkhtUVBRWUx5SzNJbmJhT21lN0V3cDQ1UVc4VGl5ekI4anMwOUptdnlvVEk2RTg3UGVZZmJEU3ZNNC1BZ1lPaVBFekFTNEVhVGJhanBJa2txdHdZX2tMWmRBS00wY0RlbTNfaGpqTEtpMU1mcVE3WUdtSVNUUDFSYTU0Z19ZTldOQVVYTWJUUQ==";

async function run() {
  try {
    console.log("Fetching universe details for universeId:", universeId);
    const url = `https://games.roblox.com/v1/games?universeIds=${universeId}`;
    const res = await fetch(url);
    const data = await res.json();
    console.log("Universe details:", JSON.stringify(data, null, 2));

    if (data.data && data.data.length > 0) {
      const rootPlaceId = data.data[0].rootPlaceId;
      console.log("Found primary Place ID:", rootPlaceId);
      
      console.log("\nAttempting to connect to instances API with Open Cloud...");
      // Let's test the v2 listChildren API for root
      const instancesUrl = `https://apis.roblox.com/cloud/v2/universes/${universeId}/places/${rootPlaceId}/instances/root:listChildren`;
      const instancesRes = await fetch(instancesUrl, {
        headers: {
          "x-api-key": apiKey
        }
      });
      console.log("Response status:", instancesRes.status);
      const instancesData = await instancesRes.json();
      console.log("Instances data:", JSON.stringify(instancesData, null, 2));
    } else {
      console.log("Could not find universe metadata");
    }
  } catch (err) {
    console.error("Error connecting:", err);
  }
}

run();
