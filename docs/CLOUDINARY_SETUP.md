# Cloudinary Setup · OBSIDIAN

Cloudinary hosts product and user-uploaded images. The service exposes upload,
signed-URL, and delete helpers. When Cloudinary is not configured, the service
returns a local placeholder URL (`/uploads/<hash>.png`) so the app continues to
function in dev.

## 1. Create a Cloudinary account

1. Sign up at <https://cloudinary.com/users/register/free>.
2. From the dashboard, copy:
   - **Cloud name** (`CLOUDINARY_CLOUD_NAME`)
   - **API Key** (`CLOUDINARY_API_KEY`)
   - **API Secret** (`CLOUDINARY_API_SECRET`)

## 2. Environment variables

In `.env` (copy from `.env.example`):

```bash
CLOUDINARY_CLOUD_NAME="your_cloud_name"
CLOUDINARY_API_KEY="your_api_key"
CLOUDINARY_API_SECRET="your_api_secret"
CLOUDINARY_UPLOAD_FOLDER="obsidian"
```

All three of `CLOUD_NAME` / `API_KEY` / `API_SECRET` must be real (not
`placeholder_*` defaults) for `isCloudinaryConfigured()` to return `true`.

## 3. Upload flow

```ts
import { uploadImage } from "@/lib/services/cloudinary";

// fileBuffer: a Node Buffer (e.g. from formData.get('file').arrayBuffer())
const result = await uploadImage(fileBuffer, {
  folder: "obsidian/products", // optional — defaults to CLOUDINARY_UPLOAD_FOLDER
  publicId: "obsidian-headphones-titanium", // optional — set for stable URLs
});
// result = { url, secureUrl, publicId, placeholder? }
```

- `url` is the HTTP URL; `secureUrl` is the HTTPS URL — always prefer
  `secureUrl` in production.
- If `publicId` is omitted, Cloudinary generates a unique one.
- `placeholder: true` is set when Cloudinary is unconfigured — useful for
  flagging dev data.

### Admin product image upload

Subagent D's admin product form should accept a file upload, convert to a
Buffer, call `uploadImage()`, and store `result.secureUrl` in the
`ProductImage.url` (or `Product.imageUrl`) field. A working pattern:

```ts
const fd = await req.formData();
const file = fd.get("image") as File;
const buf = Buffer.from(await file.arrayBuffer());
const { secureUrl, publicId } = await uploadImage(buf, {
  folder: "obsidian/products",
});
await db.productImage.create({
  data: { productId, url: secureUrl, altText: file.name },
});
```

## 4. Signed URLs (private assets)

For protected assets stored with `type: "private"` or `access_mode: "authenticated"`:

```ts
import { signedUrl } from "@/lib/services/cloudinary";

const url = signedUrl("obsidian/products/sku-123", { expiresIn: 3600 });
// URL is valid for 1 hour
```

## 5. Delete

```ts
import { deleteImage } from "@/lib/services/cloudinary";

await deleteImage("obsidian/products/sku-123");
```

Useful when replacing product images — call before re-uploading with the same
`publicId`.

## 6. Upload presets (recommended)

In the Cloudinary dashboard → **Settings → Upload → Upload presets**, create a
preset named `obsidian_products` with:

- **Unsigned**: Yes (for client-side uploads) or No (server-only).
- **Folder**: `obsidian/products`.
- **Unique filename**: Yes.
- **Resource type**: Image.
- **Allowed formats**: jpg, png, webp, avif.
- **Transformation**: `q_auto,f_auto,w_1600,h_1600,c_limit` for automatic
  optimisation.

## 7. Going live

- Keep the API Secret server-side only — never expose it to the client.
- For client-side direct uploads, use an unsigned upload preset and a
  signature endpoint — Subagent D can add this if needed.
- Enable backup and versioning in **Settings → Backup** for production safety.
