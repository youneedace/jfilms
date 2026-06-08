import json
import sys
import os

log_path = "/Users/nic/.gemini/antigravity-ide/brain/5c66ea87-c70a-40a4-b6c5-314525b3967d/.system_generated/logs/transcript.jsonl"
target_steps = [857, 885, 1089, 1277]

if len(sys.argv) > 1:
    target_steps = [int(x) for x in sys.argv[1:]]

os.makedirs("/Users/nic/Desktop/jfilms/scratch/extracted", exist_ok=True)

with open(log_path, 'r', encoding='utf-8') as f:
    for line in f:
        try:
            data = json.loads(line)
        except Exception:
            continue
        step_index = data.get("step_index")
        if step_index in target_steps:
            print(f"Extracting Step {step_index}...")
            tool_calls = data.get("tool_calls", [])
            for i, tc in enumerate(tool_calls):
                args = tc.get("args", {})
                if isinstance(args, str):
                    try:
                        args = json.loads(args)
                    except Exception:
                        pass
                
                target_file = args.get("TargetFile") or ""
                # Write to scratch/extracted/step_N_tool_I.json
                out_name = f"/Users/nic/Desktop/jfilms/scratch/extracted/step_{step_index}_{i}_{os.path.basename(target_file)}.json"
                with open(out_name, 'w', encoding='utf-8') as out_f:
                    json.dump(args, out_f, indent=2)
                print(f"  Wrote {out_name}")
print("Done extracting steps.")
