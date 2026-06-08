import json

log_path = "/Users/nic/.gemini/antigravity-ide/brain/5c66ea87-c70a-40a4-b6c5-314525b3967d/.system_generated/logs/transcript.jsonl"

files_of_interest = ["TopBar.jsx", "Home.jsx", "App.jsx", "Navbar.jsx", "index.css"]

with open(log_path, 'r', encoding='utf-8') as f:
    for line_num, line in enumerate(f, 1):
        try:
            data = json.loads(line)
        except Exception as e:
            continue
        
        step_index = data.get("step_index")
        # Only look around the update log revamp phase (steps 700 to 2200)
        if not step_index or step_index < 700 or step_index > 2200:
            continue
            
        tool_calls = data.get("tool_calls", [])
        for tc in tool_calls:
            args = tc.get("args", {})
            # Some args are JSON-encoded strings, or dicts
            if isinstance(args, str):
                try:
                    args = json.loads(args)
                except Exception:
                    pass
            
            target_file = args.get("TargetFile") or ""
            if any(f in target_file for f in files_of_interest):
                print(f"Step {step_index} | Tool: {tc.get('name')} | File: {target_file}")
                # Print a preview or metadata of what was done
                desc = args.get("Description") or args.get("Instruction")
                if desc:
                    print(f"  Desc: {desc}")
