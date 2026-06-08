import json

log_path = "/Users/nic/.gemini/antigravity-ide/brain/5c66ea87-c70a-40a4-b6c5-314525b3967d/.system_generated/logs/transcript.jsonl"

with open(log_path, 'r', encoding='utf-8') as f:
    for line in f:
        try:
            data = json.loads(line)
        except Exception:
            continue
        
        step_index = data.get("step_index")
        if not step_index or step_index < 2770 or step_index > 2868:
            continue
            
        step_type = data.get("type")
        source = data.get("source")
        content = data.get("content") or ""
        tool_calls = data.get("tool_calls", [])
        
        if step_type == "USER_INPUT" or source == "USER_EXPLICIT":
            print(f"Step {step_index} | USER: {content.strip()}")
        else:
            print(f"Step {step_index} | TYPE: {step_type}")
            for tc in tool_calls:
                args = tc.get("args", {})
                if isinstance(args, str):
                    try:
                        args = json.loads(args)
                    except Exception:
                        pass
                print(f"  Tool: {tc.get('name')}")
                if "TargetFile" in args:
                    print(f"    TargetFile: {args['TargetFile']}")
                if "Instruction" in args:
                    print(f"    Instruction: {args['Instruction']}")
                if "Description" in args:
                    print(f"    Description: {args['Description']}")
                if "CommandLine" in args:
                    print(f"    CommandLine: {args['CommandLine']}")
        print("-" * 40)
