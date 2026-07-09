#!/bin/bash
cd /home/z/my-project
OUT=public/products
mkdir -p "$OUT"
gen() {
  local name="$1"; local prompt="$2"; local size="${3:-1024x1024}"
  if [ -f "$OUT/$name.png" ] && [ -s "$OUT/$name.png" ]; then echo "skip $name (exists)"; return; fi
  echo ">>> generating $name ($(date +%H:%M:%S))"
  timeout 110 z-ai image -p "$prompt" -o "$OUT/$name.png" -s "$size" >/dev/null 2>&1
  local rc=$?
  if [ $rc -eq 0 ] && [ -s "$OUT/$name.png" ]; then echo "  OK $name ($(du -h "$OUT/$name.png" | cut -f1))"; else echo "  FAIL $name (rc=$rc)"; rm -f "$OUT/$name.png"; fi
}
gen keyboard "Professional product photography of a luxury mechanical keyboard, aerospace-grade aluminum chassis in space gray, low profile keycaps, three-quarter angle on dark reflective surface, soft moody lighting, premium tech accessory, ultra detailed, 8k" 1024x1024
gen watch "Professional product photography of a luxury smartwatch, titanium case with sapphire glass, black leather strap, floating on dark gradient background, dramatic lighting, premium tech accessory, ultra detailed, 8k" 1024x1024
gen charger "Professional product photography of a luxury wireless charging pad, carbon fiber and matte black metal, slim disc on dark reflective surface, soft lighting, premium tech accessory, ultra detailed, 8k" 1024x1024
gen phonecase "Professional product photography of a luxury smartphone case, black italian leather with subtle metal accent, floating on dark gradient background, dramatic studio lighting, premium tech accessory, ultra detailed, 8k" 1024x1024
gen ring "Professional product photography of a luxury smart ring, brushed titanium black metal, minimalist, floating on dark gradient background, macro shot, dramatic lighting, premium tech wearable, ultra detailed, 8k" 1024x1024
gen sleeve "Professional product photography of a luxury laptop sleeve, black leather with carbon fiber texture, on dark surface, soft lighting, premium tech accessory, ultra detailed, 8k" 1024x1024
gen mouse "Professional product photography of a luxury wireless mouse, matte black with brushed aluminum scroll wheel, three-quarter angle on dark reflective surface, moody lighting, premium tech accessory, ultra detailed, 8k" 1024x1024
gen earbuds "Professional product photography of luxury wireless earbuds in a matte black titanium charging case, floating on dark gradient background, dramatic rim lighting, premium studio shot, ultra detailed, 8k" 1024x1024
gen powerbank "Professional product photography of a luxury power bank, slim brushed aluminum in obsidian black, on dark reflective surface, soft lighting, premium tech accessory, ultra detailed, 8k" 1024x1024
echo "=== ALL PRODUCT IMAGES DONE ==="
ls -la "$OUT"
