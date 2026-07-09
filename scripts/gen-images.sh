#!/bin/bash
set -u
cd /home/z/my-project
OUT=public/products
mkdir -p "$OUT"
gen() {
  local name="$1"; local prompt="$2"; local size="${3:-1024x1024}"
  if [ -f "$OUT/$name.png" ]; then echo "skip $name"; return; fi
  echo ">>> generating $name"
  z-ai image -p "$prompt" -o "$OUT/$name.png" -s "$size" 2>&1 | tail -2 || echo "FAIL $name"
}
gen headphones "Professional product photography of luxury over-ear wireless headphones, matte obsidian black with brushed titanium accents, floating on a dark charcoal gradient backdrop, dramatic rim lighting, premium studio shot, ultra detailed, 8k, minimalist" 1024x1024
gen keyboard "Professional product photography of a luxury mechanical keyboard, aerospace-grade aluminum chassis in space gray, low profile keycaps, shot at three-quarter angle on a dark reflective surface, soft moody lighting, premium tech accessory, ultra detailed, 8k" 1024x1024
gen watch "Professional product photography of a luxury smartwatch, titanium case with sapphire glass, black leather strap, floating on dark gradient background, dramatic lighting, premium tech accessory, ultra detailed, 8k" 1024x1024
gen charger "Professional product photography of a luxury wireless charging pad, carbon fiber and matte black metal, slim disc shape, on dark reflective surface, soft lighting, premium tech accessory, ultra detailed, 8k" 1024x1024
gen phonecase "Professional product photography of a luxury smartphone case, black italian leather with subtle metal accent, floating on dark gradient background, dramatic studio lighting, premium tech accessory, ultra detailed, 8k" 1024x1024
gen ring "Professional product photography of a luxury smart ring, brushed titanium black metal, minimalist, floating on dark gradient background, macro shot, dramatic lighting, premium tech wearable, ultra detailed, 8k" 1024x1024
gen sleeve "Professional product photography of a luxury laptop sleeve, black leather with carbon fiber texture, on dark surface, soft lighting, premium tech accessory, ultra detailed, 8k" 1024x1024
gen mouse "Professional product photography of a luxury wireless mouse, matte black with brushed aluminum scroll wheel, three-quarter angle on dark reflective surface, moody lighting, premium tech accessory, ultra detailed, 8k" 1024x1024
gen earbuds "Professional product photography of luxury wireless earbuds in a matte black titanium charging case, floating on a dark gradient background, dramatic rim lighting, premium studio shot, ultra detailed, 8k" 1024x1024
gen powerbank "Professional product photography of a luxury power bank, slim brushed aluminum in obsidian black, on dark reflective surface, soft lighting, premium tech accessory, ultra detailed, 8k" 1024x1024
gen hero-atmos "Abstract luxury background, swirling fluid gradient waves in deep purple blue and magenta pink, dark navy base, smooth silk-like flowing shapes, subtle glow, premium elegant, ultra detailed, 8k, cinematic" 1440x720
echo "DONE generating images"
ls -la "$OUT"
