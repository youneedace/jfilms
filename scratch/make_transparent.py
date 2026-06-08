from PIL import Image
import sys
import os

def color_to_alpha(img_path, output_path):
    img = Image.open(img_path).convert("RGBA")
    datas = img.getdata()
    
    new_data = []
    for item in datas:
        r, g, b, a = item
        # Keep the original transparent background, just make the shapes white
        new_data.append((255, 255, 255, a))
            
    img.putdata(new_data)
    
    # Crop the image to remove excess empty space
    bbox = img.getbbox()
    if bbox:
        img = img.crop(bbox)
        
    img.save(output_path, "PNG")
    print(f"Successfully saved transparent white logo to {output_path}")

if __name__ == "__main__":
    input_file = "/Users/nic/.gemini/antigravity-ide/brain/6a81706f-360c-480c-8670-532b006d193e/media__1780589934343.png"
    output_file = "/Users/nic/Desktop/jfilms/public/logo.png"
    
    if not os.path.exists(input_file):
        print(f"Input file not found at {input_file}")
        sys.exit(1)
        
    color_to_alpha(input_file, output_file)
