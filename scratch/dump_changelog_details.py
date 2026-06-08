import json
import re

log_path = "/Users/nic/.gemini/antigravity-ide/brain/5c66ea87-c70a-40a4-b6c5-314525b3967d/.system_generated/logs/transcript.jsonl"
target_steps = [894]

with open(log_path, 'r', encoding='utf-8') as f:
    for line in f:
        try:
            data = json.loads(line)
        except Exception:
            continue
        step_index = data.get("step_index")
        if step_index in target_steps:
            print(f"=== STEP {step_index} ===")
            content = data.get("content") or ""
            diffs = re.findall(r"\[diff_block_start\](.*?)\[diff_block_end\]", content, re.DOTALL)
            for i, diff in enumerate(diffs):
                print(f"Diff block {i+1}:")
                print(diff.strip())
            
            tool_calls = data.get("tool_calls", [])
            for i, tc in enumerate(tool_calls):
                args = tc.get("args", {})
                if isinstance(args, str):
                    try:
                        args = json.loads(args)
                    except Exception:
                        pass
                if "ReplacementContent" in args:
                    print("ReplacementContent:")
                    print(args["ReplacementContent"])
            print("\n" + "="*80 + "\n")
