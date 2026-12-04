# Ausgewaschene Jeans-Textur: Webstruktur aus gelephanttex2.png (wie tex2.sh), heller und leicht blaugrau,
# an den Stellen aus wash.pgm (Oberschenkel vorn, Knie, Po) deutlich heller; dazu unregelmäßige Fleckigkeit.
set -e
M=/nix/store/0qdxkid681vmg63xsyc6y1pnpffbrxg5-imagemagick-7.1.2-35/bin/magick
$M ../avatar-work/bluser/extensions/.user/user_default/mpfb/data/clothes/elvs_gored_elephant_pants/gelephanttex2.png \( ../avatar-work/bluser/extensions/.user/user_default/mpfb/data/clothes/elvs_gored_elephant_pants/gelephanttex2.png -crop 840x1400+0+0 +repage \) -geometry +1208+0 -composite -colorspace gray -auto-level -resize 1024x1024 gray.png
$M -size 64x64 xc: -seed 7 +noise Random -channel G -separate +channel -blur 0x1.2 -resize 1024x1024 -auto-level mottle.png
$M wash.pgm -resize 1024x1024 -blur 0x6 \( mottle.png -level 20%,100% \) -compose multiply -composite -level 0,60% mask.png
$M gray.png +level-colors '#3f5576,#b3c3d8' base.png
$M gray.png +level-colors '#8297b2,#e2e8f0' washed.png
$M base.png \( mottle.png -level 0,100% +level 92%,108% \) -compose multiply -composite base2.png
$M base2.png washed.png mask.png -compose over -composite -quality 88 jeans_washed.jpg
$M jeans_washed.jpg -resize 512x512 jw_small.png
