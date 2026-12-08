import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ImagePlus, Link2, Trash2, Video } from "lucide-react";
import {
    MAX_EXTRA_IMAGES,
    MAX_VIDEOS,
    MAX_VIDEO_BYTES,
    uploadMediaImage,
    uploadMediaVideo,
    type ProductMediaItem,
    type ProductMediaType,
} from "../api/productMediaApi";

type Props = {
    value: ProductMediaItem[];
    onChange: (items: ProductMediaItem[]) => void;
    disabled?: boolean;
};

/* Same conversion as ImageUpload: WhatsApp accepts JPG/PNG only. */
async function toJpeg(file: File): Promise<Blob> {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas not supported");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return new Promise((resolve, reject) =>
        canvas.toBlob(
            (blob) => (blob ? resolve(blob) : reject(new Error("Convert failed"))),
            "image/jpeg",
            0.85
        )
    );
}

function serverMessage(err: unknown, fallback: string): string {
    const data = (err as { response?: { data?: { message?: string } } })?.response?.data;
    return data?.message || fallback;
}

export default function MediaGalleryUpload({ value, onChange, disabled }: Props) {
    const imageInput = useRef<HTMLInputElement>(null);
    const videoInput = useRef<HTMLInputElement>(null);
    const [busy, setBusy] = useState<string | null>(null);
    const [error, setError] = useState("");
    const [linkUrl, setLinkUrl] = useState("");
    const [linkType, setLinkType] = useState<ProductMediaType>("IMAGE");

    const images = value.filter((m) => m.mediaType === "IMAGE").length;
    const videos = value.filter((m) => m.mediaType === "VIDEO").length;

    const add = (items: ProductMediaItem[]) => onChange([...value, ...items]);

    const handleImages = async (files: FileList | null) => {
        if (!files || files.length === 0) return;
        setError("");
        const room = MAX_EXTRA_IMAGES - images;
        if (room <= 0) {
            setError(`You can add up to ${MAX_EXTRA_IMAGES} extra photos.`);
            return;
        }
        const list = Array.from(files).slice(0, room);
        const added: ProductMediaItem[] = [];
        try {
            for (let i = 0; i < list.length; i++) {
                setBusy(`Uploading photo ${i + 1} of ${list.length}...`);
                const url = await uploadMediaImage(await toJpeg(list[i]));
                added.push({ mediaType: "IMAGE", url });
            }
            if (files.length > room) {
                setError(`Only ${room} more photo(s) fit; the rest were skipped.`);
            }
        } catch (e) {
            console.error(e);
            setError(serverMessage(e, "Photo upload failed. Try another image."));
        } finally {
            if (added.length) add(added);
            setBusy(null);
            if (imageInput.current) imageInput.current.value = "";
        }
    };

    const handleVideo = async (file: File | undefined) => {
        if (!file) return;
        setError("");
        if (videos >= MAX_VIDEOS) {
            setError(`You can add up to ${MAX_VIDEOS} videos.`);
            return;
        }
        if (!/\.(mp4|3gp)$/i.test(file.name)) {
            setError("WhatsApp accepts MP4 videos only.");
            return;
        }
        if (file.size > MAX_VIDEO_BYTES) {
            setError("Video must be 16 MB or smaller.");
            return;
        }
        try {
            setBusy("Uploading video...");
            const url = await uploadMediaVideo(file);
            add([{ mediaType: "VIDEO", url }]);
        } catch (e) {
            console.error(e);
            setError(serverMessage(e, "Video upload failed."));
        } finally {
            setBusy(null);
            if (videoInput.current) videoInput.current.value = "";
        }
    };

    const handleLink = () => {
        const url = linkUrl.trim();
        setError("");
        if (!/^https:\/\//i.test(url)) {
            setError("Paste a public https:// link.");
            return;
        }
        const path = url.toLowerCase().split(/[?#]/)[0];
        if (linkType === "IMAGE") {
            if (!/\.(jpe?g|png)$/.test(path)) {
                setError("Image links must end in .jpg, .jpeg or .png.");
                return;
            }
            if (images >= MAX_EXTRA_IMAGES) {
                setError(`You can add up to ${MAX_EXTRA_IMAGES} extra photos.`);
                return;
            }
        } else {
            if (!/\.(mp4|3gp)$/.test(path)) {
                setError("Video links must end in .mp4.");
                return;
            }
            if (videos >= MAX_VIDEOS) {
                setError(`You can add up to ${MAX_VIDEOS} videos.`);
                return;
            }
        }
        add([{ mediaType: linkType, url }]);
        setLinkUrl("");
    };

    const move = (index: number, dir: -1 | 1) => {
        const target = index + dir;
        if (target < 0 || target >= value.length) return;
        const next = [...value];
        [next[index], next[target]] = [next[target], next[index]];
        onChange(next);
    };

    const remove = (index: number) => onChange(value.filter((_, i) => i !== index));

    const locked = disabled || busy !== null;

    return (
        <div className="space-y-3">
            {value.length > 0 && (
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {value.map((item, index) => (
                        <div
                            key={`${item.url}-${index}`}
                            className="group relative overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)]"
                        >
                            {item.mediaType === "VIDEO" ? (
                                <video src={item.url} className="h-24 w-full object-cover" muted preload="metadata" />
                            ) : (
                                <img src={item.url} alt={`Media ${index + 1}`} className="h-24 w-full object-cover" />
                            )}
                            <span className="absolute left-1 top-1 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white">
                                {index + 2}
                                {item.mediaType === "VIDEO" ? " · Video" : ""}
                            </span>
                            <div className="flex items-center justify-between border-t border-[var(--color-border)] px-1 py-1">
                                <button type="button" disabled={locked || index === 0} onClick={() => move(index, -1)}
                                    className="rounded p-1 text-[var(--color-text-muted)] hover:bg-[var(--color-primary-soft)] disabled:opacity-30" title="Move left">
                                    <ArrowLeft size={14} />
                                </button>
                                <button type="button" disabled={locked} onClick={() => remove(index)}
                                    className="rounded p-1 text-[var(--color-danger)] hover:bg-red-50 disabled:opacity-30" title="Remove">
                                    <Trash2 size={14} />
                                </button>
                                <button type="button" disabled={locked || index === value.length - 1} onClick={() => move(index, 1)}
                                    className="rounded p-1 text-[var(--color-text-muted)] hover:bg-[var(--color-primary-soft)] disabled:opacity-30" title="Move right">
                                    <ArrowRight size={14} />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
                <button type="button" disabled={locked || images >= MAX_EXTRA_IMAGES} onClick={() => imageInput.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">
                    <ImagePlus size={14} /> Add photos
                </button>
                <button type="button" disabled={locked || videos >= MAX_VIDEOS} onClick={() => videoInput.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">
                    <Video size={14} /> Add video
                </button>
                <span className="text-[11px] text-[var(--color-text-muted)]">
                    {images}/{MAX_EXTRA_IMAGES} photos · {videos}/{MAX_VIDEOS} videos
                </span>
            </div>

            <div className="flex gap-2">
                <select value={linkType} disabled={locked} onChange={(e) => setLinkType(e.target.value as ProductMediaType)}
                    className="h-9 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-2 text-xs text-[var(--color-text)]">
                    <option value="IMAGE">Photo link</option>
                    <option value="VIDEO">Video link</option>
                </select>
                <div className="relative flex-1">
                    <Link2 size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
                    <input type="url" value={linkUrl} disabled={locked} onChange={(e) => setLinkUrl(e.target.value)}
                        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleLink(); } }}
                        placeholder="https://example.com/photo-2.jpg"
                        className="h-9 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] pl-8 pr-3 text-xs text-[var(--color-text)] outline-none focus:border-[var(--color-primary)]" />
                </div>
                <button type="button" disabled={locked || !linkUrl.trim()} onClick={handleLink}
                    className="rounded-lg border border-slate-300 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">
                    Add
                </button>
            </div>

            {busy && <p className="text-xs text-[var(--color-text-muted)]">{busy}</p>}
            {error && <p className="text-xs text-red-600">{error}</p>}

            <input ref={imageInput} type="file" accept="image/*" multiple className="hidden"
                onChange={(e) => handleImages(e.target.files)} />
            <input ref={videoInput} type="file" accept="video/mp4,video/3gpp" className="hidden"
                onChange={(e) => handleVideo(e.target.files?.[0])} />
        </div>
    );
}
