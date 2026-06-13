from PIL import Image, ImageDraw

def mask_circle(img_path, output_path, radius):
    print(f"Loading original image: {img_path}")
    img = Image.open(img_path).convert("RGBA")
    width, height = img.size
    
    # Create circular mask
    mask = Image.new("L", (width, height), 0)
    draw = ImageDraw.Draw(mask)
    
    # Centered circle bounds
    left = (width / 2) - radius
    top = (height / 2) - radius
    right = (width / 2) + radius
    bottom = (height / 2) + radius
    
    draw.ellipse((left, top, right, bottom), fill=255)
    
    # Create target canvas and paste masked image
    result = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    result.paste(img, (0, 0), mask=mask)
    
    # Crop to the bounding box of the circle to remove empty margins
    bbox = (left, top, right, bottom)
    cropped = result.crop(bbox)
    
    print(f"Saving masked circular image to {output_path}")
    cropped.save(output_path)
    print("Done.")

if __name__ == "__main__":
    mask_circle(
        "/Users/wwarby/.gemini/antigravity/brain/45f0c78a-8fb4-429b-b582-8d1cc9f06e21/spectraspace_logo_1781306037126.png",
        "/Users/wwarby/GIT/spectra-space/src/assets/logo_circular.png",
        345
    )
