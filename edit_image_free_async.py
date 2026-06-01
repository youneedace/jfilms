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

def call_qwen_inpainting_async():
    print("\nCalling free Qwen-Image-Edit-Inpaint Space on Hugging Face... 🚀")
    print("Connecting and submitting job...")
    
    try:
        # Connect to a public active Qwen inpainting space
        client = Client("linoyts/Qwen-Image-Edit-Inpaint")
        
        # Use our beautiful prompt
        prompt = (
            "A gorgeous woman laying on her stomach on a bed, biting her lip with her index finger touching her lips, "
            "soft moody warm bedroom lighting, intimate portrait, highly detailed, realistic skin texture"
        )
        negative_prompt = "deformed hands, bad hands, extra fingers, mutated hand, double hands, blurry, low resolution, ugly, distorted face"
        
        print("Submitting job as asynchronous task to track queue...")
        # We use client.submit instead of client.predict to track status
        job = client.submit(
            edit_images={
                "background": IMAGE_PATH,
                "layers": [MASK_PATH],
                "composite": IMAGE_PATH
            },
            prompt=prompt,
            negative_prompt=negative_prompt,
            seed=42,
            randomize_seed=True,
            strength=1.0,
            num_inference_steps=20,
            true_cfg_scale=3.5,
            rewrite_prompt=True,
            api_name="/infer"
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
        print(f"Job completed! Result data type: {type(result)}")
        
        # Parse output
        # According to API, it returns:
        # (result_slider_tuple, seed) where result_slider_tuple is a tuple of image dicts or paths
        result_slider = result[0]
        
        # In Gradio, ImageSlider result is often a tuple of two image paths or dicts (original, edited)
        if isinstance(result_slider, tuple) or isinstance(result_slider, list):
            # We want the edited image (usually the second element)
            edited_img_data = result_slider[1] if len(result_slider) > 1 else result_slider[0]
        else:
            edited_img_data = result_slider
            
        if isinstance(edited_img_data, dict) and 'path' in edited_img_data:
            result_path = edited_img_data['path']
        elif isinstance(edited_img_data, str):
            result_path = edited_img_data
        else:
            raise ValueError(f"Could not parse image from: {result_slider}")
            
        print(f"Saving final result to: {OUTPUT_PATH}")
        img = Image.open(result_path)
        img.save(OUTPUT_PATH)
        print(f"\n✨ SUCCESS! ✨\nYour final edited photo is saved at: {OUTPUT_PATH}")
        
        # Clean up mask
        if os.path.exists(MASK_PATH):
            os.remove(MASK_PATH)
            
    except Exception as e:
        print(f"\n❌ Error during Qwen inpainting: {str(e)}")

if __name__ == "__main__":
    if not os.path.exists(IMAGE_PATH):
        print(f"Error: {IMAGE_PATH} not found!")
        sys.exit(1)
        
    create_mask()
    call_qwen_inpainting_async()
