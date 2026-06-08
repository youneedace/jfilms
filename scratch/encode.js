const shift = 3;

function encode(str) {
  return str.split('').map(c => String.fromCharCode(c.charCodeAt(0) + shift)).join('');
}

function decode(str) {
  return str.split('').map(c => String.fromCharCode(c.charCodeAt(0) - shift)).join('');
}

const endpoints = [
  // Watch.jsx
  "/api/source/",
  "/api/resolve-stream?url=",
  "/api/subtitles/",
  "/api/comments/",
  "/api/recommendations/",
  "/api/download/",
  "jflix_local_history",
  "/api/proxy-hls?url=",

  // AdminPanel.jsx / App.jsx
  "/api/admin/stats",
  "/api/admin/system-settings",
  "/api/admin/users",
  "/api/admin/visitors",
  "/api/admin/activity",
  "/api/admin/flixtor-cookies",
  "/api/admin/cookie-refresher/status",
  "/api/admin/run-cookie-refresher",
  "/api/admin/db-vacuum",
  "/api/admin/db-prune-history",
  "/api/admin/db-clear-visitors",
  "/api/status",
  "/api/heartbeat",
  "/api/auth/me",
  "/api/home"
];

console.log("const endpoints = {");
for (const ep of endpoints) {
  const enc = encode(ep);
  console.log(`  "${ep}": "${enc.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}", // decodes to: ${decode(enc) === ep ? 'OK' : 'ERROR'}`);
}
console.log("};");
