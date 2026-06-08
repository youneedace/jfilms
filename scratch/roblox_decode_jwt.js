const key = "ZKMlEJYlVE2inRQj9hR17yjxibGMYFIDsFAEuzAV2fOY+khvZXlKaGJHY2lPaUpTVXpJMU5pSXNJbXRwWkNJNkluTnBaeTB5TURJeExUQTNMVEV6VkRFNE9qVXhPalE1V2lJc0luUjVjQ0k2SWtwWFZDSjkuZXlKaGRXUWlPaUpTYjJKc2IzaEpiblJsY201aGJDSXNJbWx6Y3lJNklrTnNiM1ZrUVhWMGFHVnVkR2xqWVhScGIyNVRaWEoyYVdObElpd2lZbUZ6WlVGd2FVdGxlU0k2SWxwTFRXeEZTbGxzVmtVeWFXNVNVV281YUZJeE4zbHFlR2xpUjAxWlJrbEVjMFpCUlhWNlFWWXlaazlaSzJ0b2RpSXNJbTkzYm1FeVNXUWlPaUl4TURjNE9ETTJOVFUxTlNJc0ltVjRjQ0k2TVRjNE1EZzNNelkzTlN3aWFXRjBJam94Tnpnd09EY3dNRGMxTENKdVltWWlPakUzT0RBNE56QXdOelY5LkhGOEc4WXBGR0lfMXktVlhicTVVeXJndnh3V2JlemhYc3NuMUo4dEJIdDRFOWtjbUhrS21FY1N0dXV0MENXNi0wREdrdmhURHo2SzBmQ05NM3FzQlo3TUx4eVUtMzVsQlAtcElienpPLXVrV1Zjam9VRXVGRF9wMXY3T0M2azBMelJUaGJJOXVWVFlXdDRwM0RhbDU0dzhpdnFvbnRzSm16UXhLR3pxUmVxXzl5a3RWajlsNF8wenY3bEVtTU5iUUg4Wm1qbnBfck1Ra2UzejAwUFF3Zmszd3FWVm9JcXBMWms4THZLMG9vcFI0ZWxyMWkwLUw4V1NjYVJuWlYyczJVMjRoU2t3ZTJJTFFlYTVVUUI3cFk3UnlpdWhPbzdCYVJTTnJ4N2lVZ05QNlRlZFZ5U3VfYmhZMzFKU3NWaHF2cm5LNG94RzNWemswY0hrdDJDRU05UQ==";

// Find the index of the first occurrence of "ey" (which is JWT header base64 encoded)
const decodedRaw = Buffer.from(key, 'base64');
const rawStr = decodedRaw.toString('utf8');
const jwtStartIndex = rawStr.indexOf("eyJhbGciOiJSUzI1NiIs");

if (jwtStartIndex !== -1) {
  const jwtStr = rawStr.substring(jwtStartIndex);
  console.log("Extracted JWT string:\n", jwtStr);
  const jwtParts = jwtStr.split('.');
  console.log("\nJWT parts length:", jwtParts.length);
  if (jwtParts.length >= 2) {
    const header = JSON.parse(Buffer.from(jwtParts[0], 'base64').toString('utf8'));
    const payload = JSON.parse(Buffer.from(jwtParts[1], 'base64').toString('utf8'));
    console.log("\nJWT Header:\n", JSON.stringify(header, null, 2));
    console.log("\nJWT Payload:\n", JSON.stringify(payload, null, 2));
  }
} else {
  console.log("Could not find JWT start in decoded string");
}
