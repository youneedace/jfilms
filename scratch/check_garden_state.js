import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const universeId = "10289169762";
const placeId = "114253008225009";
const apiKey = fs.readFileSync(path.join(__dirname, '..', 'roblox-key.txt'), 'utf8').trim();

async function req(url, method = 'GET', body = null) {
  const opts = { method, headers: { "x-api-key": apiKey } };
  if (body) { opts.headers["Content-Type"] = "application/json"; opts.body = JSON.stringify(body); }
  const r = await fetch(url, opts);
  if (!r.ok) throw new Error(`HTTP ${r.status}: ${await r.text()}`);
  return r.json();
}

async function poll(opPath) {
  while (true) {
    const d = await req(`https://apis.roblox.com/cloud/v2/${opPath}`);
    if (d.done) { if (d.error) throw new Error(JSON.stringify(d.error)); return d.response; }
    await new Promise(r => setTimeout(r, 1000));
  }
}

async function listChildren(id) {
  const op = await req(`https://apis.roblox.com/cloud/v2/universes/${universeId}/places/${placeId}/instances/${id}:listChildren`);
  return poll(op.path);
}

async function getInstance(id) {
  const op = await req(`https://apis.roblox.com/cloud/v2/universes/${universeId}/places/${placeId}/instances/${id}`);
  return poll(op.path);
}

async function run() {
  try {
    const workspaceId = "70a9e515-8ec2-4271-0a37-823600000002";
    console.log("=== Checking workspace for GardenArea and SoilPlots ===");
    const wsChildren = await listChildren(workspaceId);
    const instances = wsChildren.instances || [];
    
    console.log(`\nWorkspace has ${instances.length} top-level children:`);
    for (const inst of instances) {
      const name = inst.engineInstance?.name || inst.name || '?';
      const cls = inst.engineInstance?.details?.className || '?';
      console.log(`  [${cls}] ${name}  id=${inst.engineInstance?.id || inst.id}`);
      
      // Check for GardenArea folder
      if (name === 'GardenArea') {
        const gardenId = inst.engineInstance?.id || inst.id;
        console.log(`\n  >>> Found GardenArea! Listing its children...`);
        try {
          const gardenChildren = await listChildren(gardenId);
          const plots = gardenChildren.instances || [];
          console.log(`  GardenArea has ${plots.length} children:`);
          for (const p of plots.slice(0, 5)) {
            const pname = p.engineInstance?.name || p.name || '?';
            const pcls = p.engineInstance?.details?.className || '?';
            const pid = p.engineInstance?.id || p.id;
            console.log(`    [${pcls}] ${pname}  id=${pid}`);
            // Check for EggPlacePrompt inside each plot
            if (pname.startsWith('SoilPlot')) {
              try {
                const plotChildren = await listChildren(pid);
                for (const pc of (plotChildren.instances || [])) {
                  const pcname = pc.engineInstance?.name || pc.name || '?';
                  const pccls = pc.engineInstance?.details?.className || '?';
                  console.log(`      [${pccls}] ${pcname}`);
                }
              } catch(e) { console.log(`      (error listing children: ${e.message})`); }
            }
          }
        } catch(e) { console.log(`  Error listing GardenArea children: ${e.message}`); }
      }
      
      // Also check EggCarryController
      if (name === 'StarterPlayer') {
        const spId = inst.engineInstance?.id || inst.id;
        try {
          const spChildren = await listChildren(spId);
          for (const spc of (spChildren.instances || [])) {
            const spcname = spc.engineInstance?.name || spc.name || '?';
            console.log(`  StarterPlayer child: ${spcname}`);
          }
        } catch(e) {}
      }
    }
  } catch(err) {
    console.error("Error:", err.message);
  }
}
run();
