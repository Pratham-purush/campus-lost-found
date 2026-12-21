import { requireSupabase } from "./supabase.js";

export const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

export const ALLOWED_IMAGE_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp"
];

const IMAGE_EXTENSIONS = {
    "image/jpeg": ["jpg", "jpeg"],
    "image/png": ["png"],
    "image/webp": ["webp"]
};

export function validateImageFile(file) {
    if (!(file instanceof File)) {
        throw new Error("INVALID_IMAGE_FILE");
    }

    if (file.size === 0) {
        throw new Error("EMPTY_IMAGE_FILE");
    }

    if (file.size > MAX_IMAGE_SIZE) {
        throw new Error("IMAGE_TOO_LARGE");
    }

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        throw new Error("INVALID_IMAGE_TYPE");
    }

    const extension = file.name
        .split(".")
        .pop()
        .toLowerCase();

    if (
        !IMAGE_EXTENSIONS[file.type]
            .includes(extension)
    ) {
        throw new Error("INVALID_IMAGE_TYPE");
    }

    return true;
}

export function getStorageError(error) {
    const messages = {
        INVALID_IMAGE_FILE:
            "Please choose a valid image.",

        EMPTY_IMAGE_FILE:
            "The selected image is empty.",

        IMAGE_TOO_LARGE:
            "The image must be 5 MB or smaller.",

        INVALID_IMAGE_TYPE:
            "Only JPG, JPEG, PNG and WebP images are supported.",

        IMAGE_DECODE_FAILED:
            "The selected file could not be opened as an image.",

        INVALID_IMAGE_DIMENSIONS:
            "The image dimensions are unsupported.",

        IMAGE_PROCESSING_FAILED:
            "The image could not be processed. Try another photograph.",

        IMAGE_UPLOAD_FAILED:
            "The image upload failed. Check your connection and try again."
    };

    return messages[error?.message] ?? null;
}

export function formatFileSize(bytes) {
    if (bytes < 1024) {
        return `${bytes} B`;
    }

    if (bytes < 1024 * 1024) {
        return `${(bytes / 1024).toFixed(1)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/* =========================================
   PREPARE AND COMPRESS ITEM IMAGE
========================================= */

export async function prepareItemImage(file) {
    validateImageFile(file);

    let bitmap;

    try {
        bitmap = await createImageBitmap(file);
    } catch {
        throw new Error("IMAGE_DECODE_FAILED");
    }

    try {
        const width = bitmap.width;

        const height = bitmap.height;

        if (
            width < 1 ||
            height < 1 ||
            width > 12000 ||
            height > 12000 ||
            width * height > 40000000
        ) {
            throw new Error(
                "INVALID_IMAGE_DIMENSIONS"
            );
        }

        const maximumDimension = 1600;

        const scale = Math.min(
            1,
            maximumDimension / Math.max(width, height)
        );

        const canvas = document.createElement(
            "canvas"
        );

        canvas.width = Math.max(
            1,
            Math.round(width * scale)
        );

        canvas.height = Math.max(
            1,
            Math.round(height * scale)
        );

        const context = canvas.getContext("2d");

        if (!context) {
            throw new Error(
                "IMAGE_PROCESSING_FAILED"
            );
        }

        context.fillStyle = "#ffffff";

        context.fillRect(
            0,
            0,
            canvas.width,
            canvas.height
        );

        context.drawImage(
            bitmap,
            0,
            0,
            canvas.width,
            canvas.height
        );

        const compressedImage =
            await new Promise(resolve => {
                canvas.toBlob(
                    resolve,
                    "image/webp",
                    0.85
                );
            });

        if (!compressedImage) {
            throw new Error(
                "IMAGE_PROCESSING_FAILED"
            );
        }

        if (compressedImage.size > MAX_IMAGE_SIZE) {
            throw new Error("IMAGE_TOO_LARGE");
        }

        const extension =
            compressedImage.type === "image/webp"
                ? "webp"
                : "png";

        return new File(
            [compressedImage],
            `item.${extension}`,
            {
                type: compressedImage.type
            }
        );

    } finally {
        bitmap.close();
    }
}

/* =========================================
   UPLOAD ITEM IMAGE
========================================= */

export async function uploadItemImage(file) {
    if (!file) {
        return null;
    }

    validateImageFile(file);

    const client = requireSupabase();

    const extension = file.name
        .split(".")
        .pop()
        .toLowerCase();

    const filename =
        `${crypto.randomUUID()}.${extension}`;

    const { data, error } = await client
        .storage
        .from("item-images")
        .upload(filename, file, {
            cacheControl: "3600",
            contentType: file.type,
            upsert: false
        });

    if (error || !data?.path) {
        throw new Error("IMAGE_UPLOAD_FAILED");
    }

    return data.path;
}

/* =========================================
   SIGNED IMAGE URL
========================================= */

export async function getItemImageUrl(
    imagePath,
    expiresIn = 900
) {
    const placeholder =
        "assets/images/placeholder.svg";

    if (!imagePath) {
        return placeholder;
    }

    const client = requireSupabase();

    const { data, error } = await client
        .storage
        .from("item-images")
        .createSignedUrl(
            imagePath,
            expiresIn
        );

    if (error || !data?.signedUrl) {
        return placeholder;
    }

    return data.signedUrl;
}