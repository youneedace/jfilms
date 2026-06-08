from PIL import Image
import os

def clean_logo(img_path, output_path, low_thresh=45, high_thresh=95):
    img = Image.open(img_path).convert("RGBA")
    datas = img.getdata()
    
    new_data = []
    for item in datas:
        r, g, b, a = item
        # Calculate brightness (maximum channel)
        max_val = max(r, g, b)
        
        if max_val <= low_thresh:
            # Completely transparent
            new_data.append((0, 0, 0, 0))
        elif max_val >= high_thresh:
            # Fully opaque, keep original color
            new_data.append((r, g, b, 255))
        else:
            # Interpolated alpha
            alpha = int((max_val - low_thresh) / (high_thresh - low_thresh) * 255)
            # Keep original color but apply the new alpha
            new_data.append((r, g, b, alpha))
            
    img.putdata(new_data)
    
    # Crop the image to remove excess empty space
    bbox = img.getbbox()
    if bbox:
        img = img.crop(bbox)
        
    img.save(output_path, "PNG")
    print(f"Successfully saved clean logo to {output_path} with thresholds [{low_thresh}, {high_thresh}]")

if __name__ == "__main__":
    input_file = "/Users/nic/.gemini/antigravity-ide/brain/5c66ea87-c70a-40a4-b6c5-314525b3967d/jfilms_logo_1780845491961.png"
    output_file = "/Users/nic/Desktop/jfilms/public/logo.png"
    
    if os.path.exists(input_file):
        clean_logo(input_file, output_file)
    else:
        print(f"Input file not found at {input_file}")
