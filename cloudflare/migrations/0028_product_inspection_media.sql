-- Add optional 360° photography frame sequences, dedicated multi-angle perspective images,
-- and real WebGL/Three.js GLB/GLTF 3D model URLs for every product.
ALTER TABLE products ADD COLUMN frames_360_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE products ADD COLUMN perspective_images_json TEXT NOT NULL DEFAULT '{}';
ALTER TABLE products ADD COLUMN model_3d_url TEXT NOT NULL DEFAULT '';
