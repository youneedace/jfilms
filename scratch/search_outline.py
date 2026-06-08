import json

log_path = "/Users/nic/.gemini/antigravity-ide/brain/5c66ea87-c70a-40a4-b6c5-314525b3967d/.system_generated/logs/transcript.jsonl"

with open(log_path, 'r', encoding='utf-8') as f:
    for line in f:
        try:
            data = json.loads(line)
        except Exception:
            continue
        
        step_index = data.get("step_index")
        content = data.get("content") or ""
        tool_calls = data.get("tool_calls", [])
        
        # Check if user message or agent response mentions outline
        if "outline" in content.lower():
            print(f"Step {step_index} | Mentioned 'outline' in content:")
            print(f"  {content.strip()[:200]}...")
            
        for tc in tool_calls:
            args = tc.get("args", {})
            if isinstance(args, str):
                try:
                    args = json.loads(args)
                except Exception:
                    pass
            instr = args.get("Instruction") or ""
            desc = args.get("Description") or ""
            content_code = args.get("CodeContent") or args.get("ReplacementContent") or ""
            if "outline" in instr.lower() or "outline" in desc.lower() or "outline" in content_code.lower():
                print(f"Step {step_index} | Tool {tc.get('name')} | Instruction/Desc mentions 'outline'")
                print(f"  Instr: {instr}")
                print(f"  Desc: {desc}")
