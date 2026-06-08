import json

log_path = "/Users/nic/.gemini/antigravity-ide/brain/5c66ea87-c70a-40a4-b6c5-314525b3967d/.system_generated/logs/transcript.jsonl"

with open(log_path, 'r', encoding='utf-8') as f:
    for line in f:
        try:
            data = json.loads(line)
        except Exception:
            continue
        
        step_index = data.get("step_index")
        step_type = data.get("type")
        source = data.get("source")
        
        if step_type == "USER_INPUT" or source == "USER_EXPLICIT":
            content = data.get("content") or ""
            # Let's print step index and a short text
            text = content.strip().replace("\n", " ")[:150]
            print(f"Step {step_index} | USER: {text}")
