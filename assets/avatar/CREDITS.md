# Avatar credits (`woman.glb`)

`woman.glb` is a character made with MPFB 2.0.18 (MakeHuman plugin for Blender) in Blender 5.2.3.
Every asset in it is CC0 or CC-BY. The CC-BY assets **require attribution**, for example in the
game's credits screen:

> Character assets: "Daisy Hair", "Gored Elephant Pants" by Elvaerwyn; "Tennis Shoes" by punkduck
> (all CC-BY, MakeHuman Community asset repository). Other character assets are CC0 (MakeHuman / MPFB).

(The asset packs say only "CC-BY" and give no version number.)

| Part in the glb | Asset | Author | License | Source |
|---|---|---|---|---|
| Body mesh, shape targets (female, young adult), skeleton `game_engine` + skin weights | MakeHuman base mesh / targets / rig in MPFB 2.0.18 | MakeHuman Community (Joel Palmius et al.) | CC0 1.0 (MPFB `LICENSE.ASSETS.md`; the MPFB code is GPLv3, which does not cover its output) | https://extensions.blender.org/add-ons/mpfb/ , https://github.com/makehumancommunity/mpfb2 |
| `Skin` texture | `toigo_light_skin_with_natural_makeup` (skins01 pack). Edited: brightness -8 %, saturation +15 %, alpha removed | MargaretToigo | CC0 | http://www.makehumancommunity.org/node/1125 (pack: https://static.makehumancommunity.org/assets/assetpacks/skins01.html) |
| `Eyes` mesh + texture | `low-poly` eyes, `brown` eye material (makehuman_system_assets). Edited: darker and less red | MakeHuman (makehuman_system) | CC0 | https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html |
| `Eyebrows` | `eyebrow010` (makehuman_system_assets). Alpha from the texture, recolored to light brown | MakeHuman (makehuman_system) | CC0 | same as above |
| `Eyelashes` | `eyelashes02` (makehuman_system_assets) | MakeHuman (makehuman_system) | CC0 | same as above |
| `Hair` | `elvs_daisy_hair` (hair02 pack). Texture converted to grayscale and recolored blonde; hair skin weights remade (head / spine_03) | Elvaerwyn | **CC-BY** | http://www.makehumancommunity.org/node/1859 (pack: https://static.makehumancommunity.org/assets/assetpacks/hair02.html) |
| `Tshirt` | `joepal_crude_t-shirt_female` (shirts01 pack). Edited: sleeves cut shorter at a slant (shorter under the arm); the skin uncovered on the upper arm is filled in from the unmasked MakeHuman body | Joel Palmius | CC0 | http://www.makehumancommunity.org/node/894 (pack: https://static.makehumancommunity.org/assets/assetpacks/shirts01.html) |
| `Jeans` | `elvs_gored_elephant_pants` (pants02 pack). Texture recolored to light, slightly blue-gray washed denim with lighter faded areas on the front thighs, knees and seat (plaid insert removed); waist above the shirt hem removed | Elvaerwyn | **CC-BY** | http://www.makehumancommunity.org/node/2577 (pack: https://static.makehumancommunity.org/assets/assetpacks/pants02.html) |
| `Shoes` | `punkduck_tennis_shoes` (shoes02 pack) | punkduck | **CC-BY** | http://www.makehumancommunity.org/node/748 (pack: https://static.makehumancommunity.org/assets/assetpacks/shoes02.html) |

Downloads used:
- https://files2.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip
- https://files2.makehumancommunity.org/asset_packs/skins01/skins01_cc0.zip
- https://files2.makehumancommunity.org/asset_packs/hair02/hair02_ccby.zip
- https://files2.makehumancommunity.org/asset_packs/shirts01/shirts01_cc0.zip
- https://files2.makehumancommunity.org/asset_packs/pants02/pants02_ccby.zip
- https://files2.makehumancommunity.org/asset_packs/shoes02/shoes02_ccby.zip

The edits listed above (recolors, mesh trims, re-weighting, material setup) are by the project
and are released under the same terms as the assets they modify.

Build steps for later edits (scripts in `build-scripts/`): `sleeve.py` cuts the sleeves and adds the arm skin, using a
body made by `bodybuild.py` (same phenotype, height 0.57, no clothing masks). The washed jeans texture comes from `washmask.py` (UV mask of the faded areas) + `mkjeans.sh`,
and `setjeans.py` puts it into the blend file. Run `export.py` afterwards.

`preview.png` and `preview_face.png` are Cycles renders of `woman.glb` after re-importing it into Blender (made before the sleeve and jeans edits).
