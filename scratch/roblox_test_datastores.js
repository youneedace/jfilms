const universeId = "10289169762";
const apiKey = "ZKMlEJYlVE2inRQj9hR179ZIaCBE6DKQMBnrv7LNZfN04NJSZXlKaGJHY2lPaUpTVXpJMU5pSXNJbXRwWkNJNkluTnBaeTB5TURJeExUQTNMVEV6VkRFNE9qVXhPalE1V2lJc0luUjVjQ0k2SWtwWFZDSjkuZXlKaGRXUWlPaUpTYjJKc2IzaEpiblJsY201aGJDSXNJbWx6Y3lJNklrTnNiM1ZrUVhWMGFHVnVkR2xqWVhScGIyNVRaWEoyYVdObElpd2lZbUZ6WlVGd2FVdGxlU0k2SWxwTFRXeEZTbGxzVmtVeWFXNVNVV281YUZJeE56bGFTV0ZEUWtVMlJFdFJUVUp1Y25ZM1RFNWFaazR3TkU1S1V5SXNJbTkzYm1FeVNXUWlPaUl4TURjNE9ETTJOVFUxTlNJc0ltVjRjQ0k2TVRjNE1EZzNNekk0T0N3aWFXRjBJam94Tnpnd09EWTVOamc0TENKdVltWWlPakUzT0RBNE5qazJPRGg5LlNBaTU1NGdJcmIybGI1UkNtdXdDeFdlcno0dFhjV3o4SU80b1NSM015ZjMzaTZud0k2TDJQcGgyX3B4RjkwdDhNSEh6cTVjTlAtb0ZTLVdXYnBzVjdCWHRjY0M1ZkY2UlJLcmJGWW13ZTdGTWVORDRyeWhNMjF5WkZ5MjZ4S19MWWM3VHQ3QmFrYlV2d3RGU0tkNnAtMEUwYVBrQ1ZKbTE5N0dCN3l4U1hheTVJREhRSHNfcmlJSjBJSk9mWHJGOWhYZVdFYkhtUVBRWUx5SzNJbmJhT21lN0V3cDQ1UVc4VGl5ekI4anMwOUptdnlvVEk2RTg3UGVZZmJEU3ZNNC1BZ1lPaVBFekFTNEVhVGJhanBJa2txdHdZX2tMWmRBS00wY0RlbTNfaGpqTEtpMU1mcVE3WUdtSVNUUDFSYTU0Z19ZTldOQVVYTWJUUQ=="; 
// Note: We used the exact key from the user

async function testDatastores() {
  console.log("Testing Data Stores API...");
  const url = `https://apis.roblox.com/cloud/v2/universes/${universeId}/data-stores`;
  try {
    const res = await fetch(url, {
      headers: {
        "x-api-key": apiKey
      }
    });
    console.log(`Datastores Status: ${res.status}`);
    const data = await res.json();
    console.log("Datastores Response:", JSON.stringify(data, null, 2));
  } catch (err) {
    console.error("Datastores test failed:", err);
  }
}

testDatastores();
