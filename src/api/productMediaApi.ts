import api from "./axios";

export type ProductMediaType = "IMAGE" | "VIDEO";

export interface ProductMediaItem {
  id?: number | null;
  mediaType: ProductMediaType;
  url: string;
  sortOrder?: number | null;
}

export const MAX_EXTRA_IMAGES = 10;
export const MAX_VIDEOS = 2;
export const MAX_VIDEO_BYTES = 16 * 1024 * 1024;

/**
 * Extra photos / videos of a product, in display order.
 * (The main photo stays in product.imageUrl.)
 */
export const getProductMedia = async (
  productId: number
): Promise<ProductMediaItem[]> => {
  const response = await api.get<ProductMediaItem[]>(
    `/products/${productId}/media`
  );
  return response.data;
};

/**
 * Replace the whole list. The array order is the display order.
 */
export const saveProductMedia = async (
  productId: number,
  items: ProductMediaItem[]
): Promise<ProductMediaItem[]> => {
  const response = await api.put<ProductMediaItem[]>(
    `/products/${productId}/media`,
    items.map((item) => ({ mediaType: item.mediaType, url: item.url }))
  );
  return response.data;
};

/**
 * Upload an image file (already converted to JPEG) and get its public URL.
 */
export const uploadMediaImage = async (file: Blob): Promise<string> => {
  const form = new FormData();
  form.append("file", file, "image.jpg");
  const response = await api.post<{ url: string }>("/assets/image", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data.url;
};

/**
 * Upload an MP4 / 3GP video (max 16 MB) and get its public URL.
 */
export const uploadMediaVideo = async (file: File): Promise<string> => {
  const form = new FormData();
  form.append("file", file, file.name);
  const response = await api.post<{ url: string }>("/assets/video", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data.url;
};
