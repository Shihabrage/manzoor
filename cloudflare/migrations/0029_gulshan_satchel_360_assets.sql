-- Populate verified multi-angle 360° turntable photography and all 7 perspectives
-- (Front, 3/4 View, Right, Back, Left, Top, Bottom) for Gulshan Ivory Top-Handle Satchel.
UPDATE products
SET
  frames_360_json = '["/360/gulshan-ivory-top-handle-satchel/frame-01.webp","/images/products/bag-ivory-satchel.webp","/360/gulshan-ivory-top-handle-satchel/frame-03.webp","/360/gulshan-ivory-top-handle-satchel/frame-04.webp","/360/gulshan-ivory-top-handle-satchel/frame-05.webp","/360/gulshan-ivory-top-handle-satchel/frame-06.webp","/360/gulshan-ivory-top-handle-satchel/frame-07.webp","/360/gulshan-ivory-top-handle-satchel/frame-08.webp"]',
  perspective_images_json = '{"front":"/360/gulshan-ivory-top-handle-satchel/frame-01.webp","three_quarter":"/images/products/bag-ivory-satchel.webp","right":"/360/gulshan-ivory-top-handle-satchel/frame-03.webp","back":"/360/gulshan-ivory-top-handle-satchel/frame-05.webp","left":"/360/gulshan-ivory-top-handle-satchel/frame-07.webp","top":"/360/gulshan-ivory-top-handle-satchel/top.webp","bottom":"/360/gulshan-ivory-top-handle-satchel/bottom.webp"}',
  gallery_json = '["/images/products/bag-ivory-satchel.webp","/360/gulshan-ivory-top-handle-satchel/frame-01.webp","/360/gulshan-ivory-top-handle-satchel/frame-03.webp","/360/gulshan-ivory-top-handle-satchel/frame-05.webp","/360/gulshan-ivory-top-handle-satchel/frame-07.webp","/360/gulshan-ivory-top-handle-satchel/top.webp","/360/gulshan-ivory-top-handle-satchel/bottom.webp"]',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'gulshan-ivory-top-handle-satchel';
