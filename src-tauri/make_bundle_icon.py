import os
from PIL import Image, ImageDraw, ImageFilter

def create_circular_logo(src_path, dest_path):
    print("Creating transparent circular logo...")
    img = Image.open(src_path).convert("RGBA")
    width, height = img.size
    
    # Platter circle mask
    mask = Image.new("L", (width, height), 0)
    draw = ImageDraw.Draw(mask)
    
    # Centered circle for the platter
    radius = 422
    left = (width / 2) - radius
    top = (height / 2) - radius
    right = (width / 2) + radius
    bottom = (height / 2) + radius
    
    draw.ellipse((left, top, right, bottom), fill=255)
    
    # Paste circular platter onto transparent canvas
    circular_img = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    circular_img.paste(img, (0, 0), mask=mask)
    
    # Crop to circular bounding box
    bbox = (left, top, right, bottom)
    cropped = circular_img.crop(bbox)
    cropped.save(dest_path)
    print("Circular logo saved successfully.")

def create_macos_squircle_icon(src_path, dest_path):
    print("Creating native macOS squircle icon...")
    img = Image.open(src_path).convert("RGBA")
    width, height = img.size  # 1024x1024
    
    # Scale the original image down to fit comfortably inside the squircle
    scaled_size = 840
    img_scaled = img.resize((scaled_size, scaled_size), Image.Resampling.LANCZOS)
    
    # Create a new background canvas filled with the radar background color (1, 9, 30)
    bg = Image.new("RGBA", (width, height), (1, 9, 30, 255))
    # Paste the scaled image centered
    offset = (width - scaled_size) // 2
    bg.paste(img_scaled, (offset, offset), mask=img_scaled)
    
    # macOS squircle dimensions for 1024x1024
    margin = 82
    radius = 196
    
    # Create mask for squircle
    mask = Image.new("L", (width, height), 0)
    draw = ImageDraw.Draw(mask)
    
    # Draw rounded rectangle for macOS squircle
    draw.rounded_rectangle(
        [margin, margin, width - margin, height - margin],
        radius=radius,
        fill=255
    )
    
    # Apply the squircle mask to the background image
    squircle_img = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    squircle_img.paste(bg, (0, 0), mask=mask)
    
    # Draw a beautiful glassmorphic bezel/border around the squircle
    draw_bezel = ImageDraw.Draw(squircle_img)
    # Inner border (semi-transparent white highlight)
    draw_bezel.rounded_rectangle(
        [margin, margin, width - margin, height - margin],
        radius=radius,
        outline=(255, 255, 255, 45),
        width=4
    )
    # Outer thin dark border for depth
    draw_bezel.rounded_rectangle(
        [margin - 1, margin - 1, width - margin + 1, height - margin + 1],
        radius=radius + 1,
        outline=(0, 0, 0, 80),
        width=2
    )
    
    squircle_img.save(dest_path)
    print("macOS squircle icon saved successfully.")

if __name__ == "__main__":
    src = "/Users/wwarby/.gemini/antigravity/brain/45f0c78a-8fb4-429b-b582-8d1cc9f06e21/media__1781340857701.jpg"
    logo_dest = "/Users/wwarby/GIT/spectra-space/src/assets/logo_circular.png"
    icon_dest = "/Users/wwarby/GIT/spectra-space/src-tauri/icons/icon.png"
    
    create_circular_logo(src, logo_dest)
    create_macos_squircle_icon(src, icon_dest)
