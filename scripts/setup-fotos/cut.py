import sys, glob, os
from rembg import remove, new_session
from PIL import Image
s = new_session(sys.argv[3] if len(sys.argv)>3 else "isnet-general-use")
for f in sorted(glob.glob(sys.argv[1]+'/*.webp')):
    im = Image.open(f).convert('RGB')
    out = remove(im, session=s, post_process_mask=True)
    out.save(os.path.join(sys.argv[2], os.path.basename(f).replace('.webp','.png')))
    print(f)
