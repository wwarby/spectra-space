import sys
from PIL import Image

def make_transparent(img_path, logo_path, icon_source_path):
    print("Opening image...")
    img = Image.open(img_path).convert("RGBA")
    data = img.load()
    width, height = img.size
    
    # Flood fill from the four corners to turn the background transparent
    visited = set()
    queue = [(0, 0), (width-1, 0), (0, height-1), (width-1, height-1)]
    for x, y in queue:
        visited.add((x, y))
        
    print("Performing flood fill...")
    while queue:
        cx, cy = queue.pop(0)
        r, g, b, a = data[cx, cy]
        # Key out dark background colors (RGB < 15)
        if r < 15 and g < 15 and b < 15:
            data[cx, cy] = (0, 0, 0, 0)
            for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                nx, ny = cx + dx, cy + dy
                if 0 <= nx < width and 0 <= ny < height:
                    if (nx, ny) not in visited:
                        r2, g2, b2, _ = data[nx, ny]
                        if r2 < 15 and g2 < 15 and b2 < 15:
                            visited.add((nx, ny))
                            queue.append((nx, ny))
                            
    print("Saving transparent images...")
    # Save a copy as the React frontend logo
    img.save(logo_path)
    # Save a copy as the base icon for Tauri generator
    img.save(icon_source_path)
    print("Successfully processed icon transparency.")

if __name__ == "__main__":
    make_transparent(
        "/Users/wwarby/.gemini/antigravity/brain/45f0c78a-8fb4-429b-b582-8d1cc9f06e21/spectraspace_clean_1781306049646.png",
        "/Users/wwarby/GIT/spectra-space/src/assets/logo.png",
        "/Users/wwarby/GIT/spectra-space/src-tauri/icons/icon.png"
    )
