const key = "ZKMlEJYlVE2inRQj9hR179ZIaCBE6DKQMBnrv7LNZfN04NJSZXlKaGJHY2lPaUpTVXpJMU5pSXNJbXRwWkNJNkluTnBaeTB5TURJeExUQTNMVEV6VkRFNE9qVXhPalE1V2lJc0luUjVjQ0k2SWtwWFZDSjkuZXlKaGRXUWlPaUpTYjJKc2IzaEpiblJsY201aGJDSXNJbWx6Y3lJNklrTnNiM1ZrUVhWMGFHVnVkR2xqWVhScGIyNVRaWEoyYVdObElpd2lZbUZ6WlVGd2FVdGxlU0k2SWxwTFRXeEZTbGxzVmtVeWFXNVNVV281YUZJeE56bGFTV0ZEUWtVMlJFdFJUVUp1Y25ZM1RFNWFaazR3TkU1S1V5SXNJbTkzYm1WeVNXUWlPaUl4TURjNE9ETTJOVFUxTlNJc0ltVjRjQ0k2TVRjNE1EZzNNekk0T0N3aWFXRjBJam94Tnpnd09EWTVOamc0TENKdVltWWlPakUzT0RBNE5qazJPRGg5LlNBaTU1NGdJcmIybGI1UkNtdXdDeFdlcno0dFhjV3o4SU80b1NSMDF5bGRBOEZtQk15ZjMzaTZud0k2TDJQcGgyX3B4RjkwdDhNSEh6cTVjTlAtb0ZTLVdXYnBzVjdCWHRjY0M1ZkY2UlJLcmJGWW13ZTdGTWVORDRyeWhNMjF5WkZ5MjZ4S19MWWM3VHQ3QmFrYlV2d3RGU0tkNnAtMEUwYVBrQ1ZKbTE5N0dCN3l4U1hheTVJREhRSHNfcmlJSjBJSk9mWHJGOWhYZVdFYkhtUVBRWUx5SzNJbmJhT21lN0V3cDQ1UVc4VGl5ekI4anMwOUptdnlvVEk2RTg3UGVZZmJEU3ZNNC1BZ1lPaVBFekFTNEVhVGJhanBJa2txdHdZX2tMWmRBS00wY0RlbTNfaGpqTEtpMU1mcVE3WUdtSVNUUDFSYTU0Z19ZTldOQVVYTWJUUQ==";

try {
  // A Roblox Open Cloud API Key JWT has a format, let's split by '.'
  const parts = key.split('.');
  console.log("Number of parts:", parts.length);
  parts.forEach((part, index) => {
    try {
      const decoded = Buffer.from(part, 'base64').toString('utf8');
      console.log(`Part ${index} decoded (utf8):`, decoded);
      try {
        console.log(`Part ${index} JSON:`, JSON.parse(decoded));
      } catch (e) {}
    } catch (e) {
      console.log(`Part ${index} failed to decode:`, e.message);
    }
  });
} catch (err) {
  console.error(err);
}
