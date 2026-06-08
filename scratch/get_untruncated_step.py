import json

log_path = "/Users/nic/.gemini/antigravity-ide/brain/5c66ea87-c70a-40a4-b6c5-314525b3967d/.system_generated/logs/transcript.jsonl"

for step in [1889, 1901, 1948]:
    with open(log_path, 'r', encoding='utf-8') as f:
        for line in f:
            try:
                data = json.loads(line)
            except Exception:
                continue
            
            step_index = data.get("step_index")
            if step_index == step:
                print(f"=== STEP {step} CONTENT ===")
                print(data.get("content"))
                print("="*80)
