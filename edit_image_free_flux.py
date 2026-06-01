import os
import sys
import time
from PIL import Image, ImageDraw
from gradio_client import Client

# Absolute paths
BASE_DIR = "/Users/aydenguerra/CascadeProjects/windsurf-project/flixtor-clone"
IMAGE_PATH = os.path.join(BASE_DIR, "original.jpg")
MASK_PATH = os.path.join(BASE_DIR, "mask.png")
OUTPUT_PATH = os.path.join(BASE_DIR, "final_edited_photo.png")

def create_mask():
    print("Loading original image...")
    orig_img = Image.open(IMAGE_PATH)
    orig_w, orig_h = orig_img.size
    print(f"Original image size: {orig_w}x{orig_h}")
    
    # Create mask (fully transparent, white on areas to edit)
    mask_img = Image.new("RGBA", (orig_w, orig_h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(mask_img)
    
    # 1. Mouth Area (to cover her mouth/pout)
    mouth_x = 580
    mouth_y = 630
    mouth_r = 75
    draw.ellipse([mouth_x - mouth_r, mouth_y - mouth_r, mouth_x + mouth_r, mouth_y + mouth_r], fill=(255, 255, 255, 255))
    
    # 2. Hand Area (to cover peace sign and wrist)
    hand_centers = [
        (760, 680, 110),  # Hand palm
        (800, 600, 100),  # Fingers
        (780, 770, 95),   # Wrist/arm
    ]
    for hx, hy, hr in hand_centers:
        draw.ellipse([hx - hr, hy - hr, hx + hr, hy + hr], fill=(255, 255, 255, 255))
        
    mask_img.save(MASK_PATH, "PNG")
    print(f"Mask created successfully at: {MASK_PATH}")
    return orig_w, orig_h

def call_flux_inpainting_async():
    print("\nCalling free FLUX.1-dev Inpainting Space on Hugging Face... 🚀")
    print("Connecting and submitting job...")
    
    try:
        # Connect to a public active FLUX inpainting space
        client = Client("ameerazam08/FLUX.1-dev-Inpainting-Model-Beta-GPU")
        
        # Use our beautiful prompt
        prompt = (
            "A gorgeous woman laying on her stomach on a bed, biting her lip with her index finger touching her lips, "
            "soft moody warm bedroom lighting, intimate portrait, highly detailed, realistic skin texture"
        )
        negative_prompt = "deformed hands, bad hands, extra fingers, mutated hand, double hands, blurry, low resolution, ugly, distorted face"
        
        print("Submitting job as asynchronous task to track queue...")
        # We use client.submit instead of client.predict to track status
        job = client.submit(
            input_image_editor={
                "background": {
                    "path": IMAGE_PATH,
                    "meta": {"_type": "gradio.FileData"}
                },
                "layers": [
                    {
                        "path": MASK_PATH,
                        "meta": {"_type": "gradio.FileData"}
                    }
                ],
                "composite": {
                    "path": IMAGE_PATH,
                    "meta": {"_type": "gradio.FileData"}
                }
            },
            prompt=prompt,
            negative_prompt=negative_prompt,
            controlnet_conditioning_scale=0.9,
            guidance_scale=3.5,
            seed=42,
            num_inference_steps=24,
            true_guidance_scale=3.5,
            api_name="/process"
        )
        
        # Monitor queue and generation progress in real-time
        last_status = None
        while not job.done():
            status = job.status()
            status_str = f"Stage: {status.code} | Queue Position: {getattr(status, 'queue_position', 'N/A')} | Eta: {getattr(status, 'eta', 'N/A')}s"
            if status_str != last_status:
                print(status_str)
                last_status = status_str
            time.sleep(2)
            
        result = job.result()
        print(f"Job completed! Result type: {type(result)}")
        
        # Save output
        if isinstance(result, dict) and 'path' in result:
            result_path = result['path']
        elif isinstance(result, tuple) or isinstance(result, list):
            result_path = result[0]
        else:
            result_path = result
            
        print(f"Saving final result to: {OUTPUT_PATH}")
        img = Image.open(result_path)
        img.save(OUTPUT_PATH)
        print(f"\n✨ SUCCESS! ✨\nYour final edited photo is saved at: {OUTPUT_PATH}")
        
        # Clean up mask
        if os.path.exists(MASK_PATH):
            os.remove(MASK_PATH)
            
    except Exception as e:
        print(f"\n❌ Error during FLUX inpainting: {str(e)}")

if __name__ == "__main__":
    if not os.path.exists(IMAGE_PATH):
        print(f"Error: {IMAGE_PATH} not found!")
        sys.exit(1)
        
    create_mask()
    call_flux_inpainting_async()
