 import api from "./axios";

export interface Message {
  id: number;
  conversationId: number;
  organizationId: number | null;
  direction: "INCOMING" | "OUTGOING";

  messageType: string;
  messageText: string;

  senderAgentId: number | null;
  senderAgentName: string | null;

  whatsappMessageId: string | null;

  mediaId: string | null;
  mediaUrl: string | null;
  mediaMimeType: string | null;
  mediaFileName: string | null;
  mediaSize: number | null;
  mediaCaption: string | null;

  deliveryStatus: string | null;

  createdAt: string;
  updatedAt: string | null;
}

export const getMessagesByConversation = async (
  conversationId: number
): Promise<Message[]> => {
  const response = await api.get<Message[]>(
    `/messages/conversation/${conversationId}`
  );

  return response.data;
};

export const sendMessage = async (
  conversationId: number,
  messageText: string
): Promise<Message> => {
  const response = await api.post<Message>(
    `/messages/conversation/${conversationId}/send`,
    null,
    {
      params: {
        messageText,
        messageType: "TEXT",
      },
    }
  );

  return response.data;
};

export interface MediaUploadResponse {
  success: boolean;
  mediaId: string;
  fileName: string;
  mimeType: string;
  size: number;
}

/**
 * WhatsApp accepts only standard JPEG/PNG (RGB, 8-bit) images. Photos from cameras
 * or the web are often CMYK, 16-bit, HEIC/AVIF or WebP renamed to .jpg, and Meta
 * then fails the message with 131053 "Image is invalid". Re-draw every image as a
 * normal RGB JPEG (max 4096 px, white background) before upload. If the browser
 * cannot read the image, the original file is sent unchanged.
 */
const toWhatsAppJpeg = async (file: File): Promise<File> => {
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 4096 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
    if (!blob) return file;
    const name = file.name.replace(/\.[^.]+$/, "") + ".jpg";
    return new File([blob], name, { type: "image/jpeg" });
  } catch {
    return file;
  }
};

export const uploadWhatsAppMedia = async (
  file: File
): Promise<MediaUploadResponse> => {
  const formData = new FormData();

  formData.append("file", await toWhatsAppJpeg(file));

  const response = await api.post<MediaUploadResponse>(
    "/messages/media/upload",
    formData
  );

  return response.data;
};

export const sendMediaMessage = async (
  conversationId: number,
  mediaId: string,
  messageType: "IMAGE" | "DOCUMENT" | "VIDEO" | "AUDIO",
  fileName?: string,
  caption?: string
): Promise<Message> => {
  const response = await api.post<Message>(
    `/messages/conversation/${conversationId}/send-media`,
    null,
    {
      params: {
        mediaId,
        messageType,
        fileName,
        caption,
      },
    }
  );

  return response.data;
};