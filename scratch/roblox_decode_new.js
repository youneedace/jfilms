const key = "ZKMlEJYlVE2inRQj9hR17yjxibGMYFIDsFAEuzAV2fOY+khvZXlKaGJHY2lPaUpTVXpJMU5pSXNJbXRwWkNJNkluTnBaeTB5TURJeExUQTNMVEV6VkRFNE9qVXhPalE1V2lJc0luUjVjQ0k2SWtwWFZDSjkuZXlKaGRXUWlPaUpTYjJKc2IzaEpiblJsY201aGJDSXNJbWx6Y3lJNklrTnNiM1ZrUVhWMGFHVnVkR2xqWVhScGIyNVRaWEoyYVdObElpd2lZbUZ6WlVGd2FVdGxlU0k2SWxwTFRXeEZTbGxzVmtVeWFXNVNVV281YUZJeE4zbHFlR2xpUjAxWlJrbEVjMFpCUlhWNlFWWXlaazlaSzJ0b2RpSXNJbTkzYm1FeVNXUWlPaUl4TURjNE9ETTJOVFUxTlNJc0ltVjRjQ0k2TVRjNE1EZzNNelkzTlN3aWFXRjBJam94Tnpnd09EY3dNRGMxTENKdVltWWlPakUzT0RBNE56QXdOelY5LkhGOEc4WXBGR0lfMXktVlhicTVVeXJndnh3V2JlemhYc3NuMUo4dEJIdDRFOWtjbUhrS21FY1N0dXV0MENXNi0wREdrdmhURHo2SzBmQ05NM3FzQlo3TUx4eVUtMzVsQlAtcElienpPLXVrV1Zjam9VRXVGRF9wMXY3T0M2azBMelJUaGJJOXVWVFlXdDRwM0RhbDU0dzhpdnFvbnRzSm16UXhLR3pxUmVxXzl5a3RWajlsNF8wenY3bEVtTU5iUUg4Wm1qbnBfck1Ra2UzejAwUFF3Zmszd3FWVm9JcXBMWms4THZLMG9vcFI0ZWxyMWkwLUw4V1NjYVJuWlYyczJVMjRoU2t3ZTJJTFFlYTVVUUI3cFk3UnlpdWhPbzdCYVJTTnJ4N2lVZ05QNlRlZFZ5U3VfYmhZMzFKU3NWaHF2cm5LNG94RzNWemswY0hrdDJDRU05UQ==";

try {
  const parts = key.split('.');
  console.log("Number of parts:", parts.length);
  parts.forEach((part, index) => {
    try {
      // Let's clean the base64 string a bit, as Roblox keys sometimes contain custom formats
      // But let's first decode raw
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
