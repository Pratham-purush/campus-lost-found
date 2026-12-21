import {
    mkdir,
    readdir,
    rm,
    cp,
    writeFile
} from "node:fs/promises";

import { existsSync } from "node:fs";

import { join } from "node:path";

const rootDirectory = process.cwd();

const outputDirectory = join(rootDirectory, "dist");

const envPath = join(rootDirectory, ".env");

if (existsSync(envPath)) {
    process.loadEnvFile(envPath);
}

const config = {
    supabaseUrl:
        process.env.SUPABASE_URL?.trim() || "",

    supabaseKey:
        process.env.SUPABASE_PUBLISHABLE_KEY?.trim() || "",

    supportEmail:
        process.env.CAMPUS_SUPPORT_EMAIL?.trim() || ""
};

if (config.supabaseUrl) {
    const url = new URL(config.supabaseUrl);

    const localHostnames = ["localhost", "127.0.0.1"];

    if (
        url.protocol !== "https:" &&
        !localHostnames.includes(url.hostname)
    ) {
        throw new Error(
            "The Supabase URL must use HTTPS."
        );
    }
}

if (config.supabaseKey.startsWith("sb_secret_")) {
    throw new Error(
        "A secret Supabase key cannot be used in the frontend."
    );
}

if (config.supabaseKey.split(".").length === 3) {
    try {
        const payload = JSON.parse(
            Buffer.from(
                config.supabaseKey.split(".")[1],
                "base64url"
            ).toString("utf8")
        );

        if (payload.role !== "anon") {
            throw new Error(
                "Only a Supabase anon key is allowed."
            );
        }
    } catch {
        throw new Error(
            "Invalid or privileged Supabase JWT key."
        );
    }
}

if (
    config.supabaseKey &&
    !config.supabaseKey.startsWith("sb_publishable_") &&
    config.supabaseKey.split(".").length !== 3
) {
    throw new Error(
        "Use a Supabase publishable or legacy anon key."
    );
}

if (
    config.supportEmail &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(config.supportEmail)
) {
    throw new Error(
        "CAMPUS_SUPPORT_EMAIL is invalid."
    );
}

if (
    process.env.VERCEL_ENV === "production" &&
    (!config.supabaseUrl || !config.supabaseKey)
) {
    throw new Error(
        "Supabase configuration is required for production."
    );
}

await rm(outputDirectory, {
    recursive: true,
    force: true
});

await mkdir(outputDirectory, {
    recursive: true
});

const files = await readdir(rootDirectory, {
    withFileTypes: true
});

for (const file of files) {
    if (file.isFile() && file.name.endsWith(".html")) {
        await cp(
            join(rootDirectory, file.name),
            join(outputDirectory, file.name)
        );
    }
}

await cp(
    join(rootDirectory, "assets"),
    join(outputDirectory, "assets"),
    {
        recursive: true
    }
);

const configContent = `
export const CONFIG = Object.freeze(
    ${JSON.stringify(config, null, 4)}
);
`;

await writeFile(
    join(
        outputDirectory,
        "assets",
        "js",
        "config.js"
    ),
    configContent,
    "utf8"
);

if (!config.supabaseUrl || !config.supabaseKey) {
    console.warn(
        "Supabase is not configured. Database features are unavailable."
    );
}

console.log("Static website built successfully.");
console.log("Output directory: dist/");