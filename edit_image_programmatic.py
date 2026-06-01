import os
import sys
import urllib.request
import json
from PIL import Image, ImageDraw

# Absolute path to the directory
BASE_DIR = "/Users/aydenguerra/CascadeProjects/windsurf-project/flixtor-clone"
IMAGE_PATH = os.path.join(BASE_DIR, "original.jpg")
MASK_PATH = os.path.join(BASE_DIR, "mask.png")
SQUARE_IMG_PATH = os.path.join(BASE_DIR, "square_original.png")
OUTPUT_PATH = os.path.join(BASE_DIR, "edited_output.png")
FINAL_PATH = os.path.join(BASE_DIR, "final_edited_photo.png")
MASK_PREVIEW_PATH = os.path.join(BASE_DIR, "mask_preview.png")

# OpenAI API Key
API_KEY = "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"

def create_mask():
    print("Loading original image...")
    orig_img = Image.open(IMAGE_PATH)
    orig_w, orig_height = orig_img.size
    print(f"Original size: {orig_w}x{orig_height}")
    
    # Pad to a square (1168x1168)
    size = max(orig_w, orig_height)
    square_img = Image.new("RGBA", (size, size), (0, 0, 0, 255))
    
    offset_x = (size - orig_w) // 2
    offset_y = (size - orig_height) // 2
    
    square_img.paste(orig_img.convert("RGBA"), (offset_x, offset_y))
    square_img.save(SQUARE_IMG_PATH, "PNG")
    print(f"Saved square original image to: {SQUARE_IMG_PATH}")
    
    # Create mask image (start as fully opaque copy of the square image)
    mask_img = square_img.copy()
    draw = ImageDraw.Draw(mask_img)
    
    # Let's define the mask regions (mouth and hand)
    # We define circles in original coordinates, then map to square coordinates
    # Original coordinates:
    # 1. Mouth area
    mouth_center_x = 580
    mouth_center_y = 630
    mouth_r = 75
    
    # 2. Hand (peace sign) and wrist area
    hand_centers = [
        (760, 680, 110),  # Palm/fingers area
        (800, 600, 100),  # Upper fingers
        (780, 770, 95),   # Wrist/arm area
    ]
    
    # Draw transparent circles (alpha = 0) where we want DALL-E to edit
    # Map mouth to square
    sq_mouth_x = mouth_center_x + offset_x
    sq_mouth_y = mouth_center_y + offset_y
    draw.ellipse([sq_mouth_x - mouth_r, sq_mouth_y - mouth_r, sq_mouth_x + mouth_r, sq_mouth_y + mouth_r], fill=(0, 0, 0, 0))
    
    # Map hand to square
    for hx, hy, hr in hand_centers:
        sq_hx = hx + offset_x
        sq_hy = hy + offset_y
        draw.ellipse([sq_hx - hr, sq_hy - hr, sq_hx + hr, sq_hy + hr], fill=(0, 0, 0, 0))
        
    mask_img.save(MASK_PATH, "PNG")
    print(f"Saved mask image to: {MASK_PATH}")
    
    # Save a visual preview of the mask so the user can see what we're editing
    # We will overlay a semi-transparent red color over the masked areas
    preview_img = square_img.convert("RGBA")
    preview_draw = ImageDraw.Draw(preview_img)
    
    # Draw red circles over the masked areas
    preview_draw.ellipse([sq_mouth_x - mouth_r, sq_mouth_y - mouth_r, sq_mouth_x + mouth_r, sq_mouth_y + mouth_r], fill=(255, 0, 0, 100))
    for hx, hy, hr in hand_centers:
        sq_hx = hx + offset_x
        sq_hy = hy + offset_y
        preview_draw.ellipse([sq_hx - hr, sq_hy - hr, sq_hx + hr, sq_hy + hr], fill=(255, 0, 0, 100))
        
    preview_img.save(MASK_PREVIEW_PATH, "PNG")
    print(f"Saved mask preview to: {MASK_PREVIEW_PATH}")
    
    return offset_x, offset_y, orig_w, orig_height

def call_openai_edit(offset_x, offset_y, orig_w, orig_height):
    print("Calling OpenAI DALL-E Edit API...")
    url = "https://api.openai.com/v1/images/edits"
    boundary = "----WebKitFormBoundary7MA4YWxkTrZu0gW"
    
    prompt = "A beautiful woman laying on her stomach on a bed, biting her lip with her index finger touching her lips, soft moody warm bedroom lighting, intimate portrait, high resolution"
    
    def build_multipart():
        body = []
        
        # Prompt
        body.append(f"--{boundary}".encode())
        body.append(b'Content-Disposition: form-data; name="prompt"')
        body.append(b'')
        body.append(prompt.encode())
        
        # Model
        body.append(f"--{boundary}".encode())
        body.append(b'Content-Disposition: form-data; name="model"')
        body.append(b'')
        body.append(b'dall-e-2')
        
        # Size
        body.append(f"--{boundary}".encode())
        body.append(b'Content-Disposition: form-data; name="size"')
        body.append(b'')
        body.append(b'1024x1024')
        
        # Image file
        body.append(f"--{boundary}".encode())
        body.append(f'Content-Disposition: form-data; name="image"; filename="image.png"'.encode())
        body.append(b'Content-Type: image/png')
        body.append(b'')
        with open(SQUARE_IMG_PATH, 'rb') as f:
            body.append(f.read())
            
        # Mask file
        body.append(f"--{boundary}".encode())
        body.append(f'Content-Disposition: form-data; name="mask"; filename="mask.png"'.encode())
        body.append(b'Content-Type: image/png')
        body.append(b'')
        with open(MASK_PATH, 'rb') as f:
            body.append(f.read())
            
        body.append(f"--{boundary}--".encode())
        return b'\r\n'.join(body)

    data = build_multipart()
    
    req = urllib.request.Request(url, data=data)
    req.add_header('Authorization', f'Bearer {API_KEY}')
    req.add_header('Content-Type', f'multipart/form-data; boundary={boundary}')
    
    try:
        response = urllib.request.urlopen(req)
        res_data = json.loads(response.read().decode())
        
        generated_url = res_data['data'][0]['url']
        print(f"Success! Download link: {generated_url}")
        
        # Download
        urllib.request.urlretrieve(generated_url, OUTPUT_PATH)
        print(f"Saved raw square edit to: {OUTPUT_PATH}")
        
        # Crop back to original aspect ratio
        edited_square = Image.open(OUTPUT_PATH)
        cropped_edited = edited_square.crop((offset_x, offset_y, offset_x + orig_w, offset_y + orig_height))
        cropped_edited.save(FINAL_PATH)
        print(f"Success! Final cropped image saved to: {FINAL_PATH}")
        
        # Clean up temp files
        if os.path.exists(SQUARE_IMG_PATH): os.remove(SQUARE_IMG_PATH)
        if os.path.exists(MASK_PATH): os.remove(MASK_PATH)
        
        print("\n=== DONE ===")
        print("Your final edited photo is ready at:")
        print(FINAL_PATH)
        
    except Exception as e:
        print(f"Error during OpenAI API call: {str(e)}")
        if 'urllib.error.HTTPError' in str(type(e)):
            print("HTTP Response Body:", e.read().decode())

if __name__ == "__main__":
    if not os.path.exists(IMAGE_PATH):
        print(f"Error: {IMAGE_PATH} not found!")
        sys.exit(1)
        
    offset_x, offset_y, orig_w, orig_height = create_mask()
    call_openai_edit(offset_x, offset_y, orig_w, orig_height)
