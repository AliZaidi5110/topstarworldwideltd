import { put } from "@vercel/blob";
import { requireAdmin } from "@/server/admin";
import { assertOrigin, failure, HttpError, rateLimit } from "@/server/http";

export async function POST(request: Request) {
  try {
    assertOrigin(request);
    const user = await requireAdmin("products");
    await rateLimit(request, "product-images", 40, user.id);
    if (!process.env.BLOB_READ_WRITE_TOKEN) throw new HttpError(503, "Product image storage is not connected.");
    if (!request.headers.get("content-type")?.startsWith("multipart/form-data")) throw new HttpError(415, "Choose a picture to upload.");
    if (Number(request.headers.get("content-length")) > 4_100_000) throw new HttpError(413, "Pictures must be smaller than 4 MB.");
    const image = (await request.formData()).get("image");
    if (!(image instanceof File) || image.size < 12 || image.size > 4_000_000) throw new HttpError(400, "Choose a JPEG, PNG or WebP picture up to 4 MB.");
    const head = Buffer.from(await image.slice(0, 12).arrayBuffer());
    const extension = head.subarray(0, 3).toString("hex") === "ffd8ff" ? "jpg"
      : head.subarray(0, 8).toString("hex") === "89504e470d0a1a0a" ? "png"
      : head.toString("ascii", 0, 4) === "RIFF" && head.toString("ascii", 8, 12) === "WEBP" ? "webp" : null;
    if (!extension) throw new HttpError(415, "Choose a JPEG, PNG or WebP picture.");
    const blob = await put("product-images/picture." + extension, image, {
      access: "public",
      addRandomSuffix: true,
      contentType: extension === "jpg" ? "image/jpeg" : "image/" + extension,
    });
    return Response.json({ url: blob.url });
  } catch (error) {
    return failure(error);
  }
}
