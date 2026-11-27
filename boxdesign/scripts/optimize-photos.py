"""Prepare responsive WebP copies; preserve transparency and leave source PNGs intact."""
from pathlib import Path
from PIL import Image
import argparse
parser=argparse.ArgumentParser()
parser.add_argument('source',type=Path,help='Directory containing the supplied original PNGs')
args=parser.parse_args()
output=Path(__file__).resolve().parents[1]/'assets'/'photos'
files={'09_11_27':'taburet-fata','09_11_35':'taburet-perspectiva','09_11_43':'scaun-imprimat','09_11_50':'masa-structura','09_12_07':'pupitru','09_12_19':'receptie-structura','09_13_16':'receptie-fata'}
for stamp,name in files.items():
 original=Image.open(next(args.source.glob(f'*{stamp} PM.png'))).convert('RGBA')
 for width,suffix in [(192,'-thumb'),(480,'-480'),(800,'-800'),(1280,'')]:
  copy=original.copy()
  copy.thumbnail((width,9999),Image.Resampling.LANCZOS)
  copy.save(output/f'{name}{suffix}.webp','WEBP',quality=84,method=6,alpha_quality=100)
print('Prepared 28 responsive WebP files; source PNGs unchanged.')
