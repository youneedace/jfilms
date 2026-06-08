import json
import re
import os

log_path = "/Users/nic/.gemini/antigravity-ide/brain/5c66ea87-c70a-40a4-b6c5-314525b3967d/.system_generated/logs/transcript.jsonl"
out_dir = "/Users/nic/Desktop/jfilms/scratch/extracted_diffs_late"
os.makedirs(out_dir, exist_ok=True)

with open(log_path, 'r', encoding='utf-8') as f:
    for line in f:
        try:
            data = json.loads(line)
        except Exception:
            continue
        
        step_index = data.get("step_index")
        if not step_index or step_index < 2815:
            continue
            
        step_type = data.get("type")
        content = data.get("content") or ""
        
        tool_calls = data.get("tool_calls", [])
        for i, tc in enumerate(tool_calls):
            args = tc.get("args", {})
            if isinstance(args, str):
                try:
                    args = json.loads(args)
                except Exception:
                    pass
            target_file = args.get("TargetFile") or ""
            if target_file:
                print(f"Step {step_index} | Tool: {tc.get('name')} | File: {target_file}")
                
        if step_type == "CODE_ACTION" and "diff_block_start" in content:
            file_match = re.search(r"to:\s*([^\s\n]+)", content)
            file_path = file_match.group(1) if file_match else "unknown"
            file_path = file_path.rstrip('.')
            file_base = os.path.basename(file_path)
            
            diffs = re.findall(r"\[diff_block_start\](.*?)\[diff_block_end\]", content, re.DOTALL)
            for i, diff in enumerate(diffs):
                out_file = os.path.join(out_dir, f"step_{step_index}_{i}_{file_base}.diff")
                with open(out_file, 'w', encoding='utf-8') as out_f:
                    out_f.write(diff.strip())
                print(f"  Saved diff to {out_file}")
