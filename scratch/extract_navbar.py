import json

log_path = "/Users/nic/.gemini/antigravity-ide/brain/5c66ea87-c70a-40a4-b6c5-314525b3967d/.system_generated/logs/transcript.jsonl"

with open(log_path, 'r', encoding='utf-8') as f:
    for line in f:
        try:
            data = json.loads(line)
        except Exception:
            continue
        step_index = data.get("step_index")
        if step_index == 2827:
            tool_calls = data.get("tool_calls", [])
            for tc in tool_calls:
                args = tc.get("args", {})
                if isinstance(args, str):
                    try:
                        args = json.loads(args)
                    except Exception:
                        pass
                code = args.get("CodeContent")
                if code:
                    with open("/Users/nic/Desktop/jfilms/scratch/navbar_step_2827.jsx", "w", encoding="utf-8") as out_f:
                        out_f.write(code)
                    print("Successfully wrote /Users/nic/Desktop/jfilms/scratch/navbar_step_2827.jsx")
                    break
