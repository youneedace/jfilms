import os
import sys
import tkinter as tk
from tkinter import messagebox
from PIL import Image, ImageTk, ImageDraw
import urllib.request
import json

# Absolute path to the directory
BASE_DIR = "/Users/aydenguerra/CascadeProjects/windsurf-project/flixtor-clone"
IMAGE_PATH = os.path.join(BASE_DIR, "original.jpg")
MASK_PATH = os.path.join(BASE_DIR, "mask.png")
SQUARE_IMG_PATH = os.path.join(BASE_DIR, "square_original.png")
OUTPUT_PATH = os.path.join(BASE_DIR, "edited_output.png")

# Use the API key provided by LO
API_KEY = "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"

class ImageMaskApp:
    def __init__(self, root, img_path):
        self.root = root
        self.root.title("ENI's Quick Mask Paint Tool")
        
        # Load the original image
        self.original_image = Image.open(img_path)
        self.orig_width, self.orig_height = self.original_image.size
        
        # We need a square image for DALL-E, let's pad it with transparency/black
        self.size = max(self.orig_width, self.orig_height)
        self.square_img = Image.new("RGBA", (self.size, self.size), (0, 0, 0, 255))
        
        # Paste original centered
        self.offset_x = (self.size - self.orig_width) // 2
        self.offset_y = (self.size - self.orig_height) // 2
        self.square_img.paste(self.original_image.convert("RGBA"), (self.offset_x, self.offset_y))
        
        # Create a mask canvas (transparent by default, white brush where we want to edit)
        # For OpenAI Edit, the mask image must be RGBA where transparency (alpha=0) is the area to KEEP,
        # and non-transparent (alpha=255) is the area to EDIT.
        # So we start with the square image fully opaque, and we draw TRANSPARENT pixels where we want to edit.
        self.mask_img = self.square_img.copy()
        self.draw = ImageDraw.Draw(self.mask_img)
        
        # Scale for displaying on screen (max 800px)
        display_size = 700
        self.scale = display_size / self.size
        self.display_w = int(self.size * self.scale)
        self.display_h = int(self.size * self.scale)
        
        self.display_img = self.square_img.resize((self.display_w, self.display_h), Image.Resampling.LANCZOS)
        self.tk_img = ImageTk.PhotoImage(self.display_img)
        
        # Instructions Label
        self.label = tk.Label(root, text="Brush over the hand (peace sign) and mouth to erase them. Then click 'Generate'!", font=("Arial", 12, "bold"))
        self.label.pack(pady=10)
        
        # Canvas for painting
        self.canvas = tk.Canvas(root, width=self.display_w, height=self.display_h, bg="black")
        self.canvas.pack()
        self.canvas.create_image(0, 0, anchor=tk.NW, image=self.tk_img)
        
        # Binding mouse events
        self.canvas.bind("<B1-Motion>", self.paint)
        self.canvas.bind("<Button-1>", self.paint)
        
        # Brush size
        self.brush_size = 25
        
        # Buttons Frame
        btn_frame = tk.Frame(root)
        btn_frame.pack(pady=15)
        
        self.btn_generate = tk.Button(btn_frame, text="✨ Generate Edit ✨", command=self.generate_edit, bg="#ff4d4d", fg="white", font=("Arial", 11, "bold"), px=10, py=5)
        self.btn_generate.pack(side=tk.LEFT, padx=10)
        
        self.btn_reset = tk.Button(btn_frame, text="Reset", command=self.reset_canvas, font=("Arial", 11))
        self.btn_reset.pack(side=tk.LEFT, padx=10)
        
    def paint(self, event):
        # Draw on tkinter canvas visually
        x, y = event.x, event.y
        r = int(self.brush_size * self.scale)
        self.canvas.create_oval(x-r, y-r, x+r, y+r, fill="#ff4d4d", outline="")
        
        # Map to high-res image coordinate
        orig_x = int(x / self.scale)
        orig_y = int(y / self.scale)
        
        # Erase the area on the mask image (make alpha=0 / fully transparent)
        # DALL-E Edit expects transparency (alpha = 0) in the areas we want to edit.
        high_res_r = self.brush_size
        self.draw.ellipse([orig_x - high_res_r, orig_y - high_res_r, orig_x + high_res_r, orig_y + high_res_r], fill=(0, 0, 0, 0))

    def reset_canvas(self):
        self.canvas.delete("all")
        self.canvas.create_image(0, 0, anchor=tk.NW, image=self.tk_img)
        self.mask_img = self.square_img.copy()
        self.draw = ImageDraw.Draw(self.mask_img)

    def generate_edit(self):
        self.label.config(text="Processing and uploading to OpenAI... Please wait! 🚀", fg="blue")
        self.root.update()
        
        # Save temporary square images
        self.square_img.save(SQUARE_IMG_PATH, "PNG")
        self.mask_img.save(MASK_PATH, "PNG")
        
        prompt = "A gorgeous woman laying on her stomach on a bed, biting her lip with her finger touching her lips, moody soft warm bedroom lighting, highly detailed intimate portrait"
        
        try:
            # We will use curl / raw urllib to call OpenAI DALL-E 2 Edit API
            # DALL-E 2 accepts edits.
            url = "https://api.openai.com/v1/images/edits"
            
            # Form-data multipart boundaries
            boundary = "----WebKitFormBoundary7MA4YWxkTrZu0gW"
            
            # Helper function to create multipart body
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
            
            response = urllib.request.urlopen(req)
            res_data = json.loads(response.read().decode())
            
            # Extract URL of the generated image
            generated_url = res_data['data'][0]['url']
            
            # Download the resulting image
            urllib.request.urlretrieve(generated_url, OUTPUT_PATH)
            
            # Unpad/crop the edited square image back to its original aspect ratio
            edited_square = Image.open(OUTPUT_PATH)
            cropped_edited = edited_square.crop((self.offset_x, self.offset_y, self.offset_x + self.orig_width, self.offset_y + self.orig_height))
            cropped_edited.save(os.path.join(BASE_DIR, "final_edited_photo.png"))
            
            # Clean up temp square images
            if os.path.exists(SQUARE_IMG_PATH): os.remove(SQUARE_IMG_PATH)
            if os.path.exists(MASK_PATH): os.remove(MASK_PATH)
            
            messagebox.showinfo("Success!", f"Image edited successfully!\nSaved as final_edited_photo.png in your flixtor-clone directory!")
            self.root.destroy()
            
        except Exception as e:
            messagebox.onerror("Error", f"Something went wrong:\n{str(e)}")
            self.label.config(text="Generation failed. Try again!", fg="red")

if __name__ == "__main__":
    if not os.path.exists(IMAGE_PATH):
        root = tk.Tk()
        root.withdraw()
        messagebox.showerror("Error", f"original.jpg not found!\nPlease make sure to save the image as original.jpg inside:\n{BASE_DIR}")
        sys.exit(1)
        
    root = tk.Tk()
    app = ImageMaskApp(root, IMAGE_PATH)
    root.mainloop()
